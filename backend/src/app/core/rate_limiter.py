"""
Sliding Window Log rate limiter backed by Redis.

How it works
------------
Every allowed request is stored as a member of a sorted set (score = timestamp
in ms). On each check we:
  1. drop entries older than the window,
  2. count what remains,
  3. admit the request (and record it) only if count < limit.

All of this runs inside ONE Lua script, so it is atomic across any number of
app instances/processes. Timestamps come from the Redis server clock (TIME),
so clock skew between app servers cannot corrupt the window.

Requires: redis>=4.2  (pip install "redis>=4.2")
Redis:    5.0+ (script effects replication; works on Redis Cluster/Sentinel).

Trade-offs
----------
Exact (no boundary bursts like fixed windows), but memory is O(limit) per key.
For very high limits (100k+/window) prefer a sliding-window *counter* instead.
"""

from __future__ import annotations

import logging
import uuid
from dataclasses import dataclass
from typing import Optional, Union

import redis
import redis.asyncio as aredis

from app.utils.redis import NoOpCache

logger = logging.getLogger(__name__)

# KEYS[1] = hash key (fields: tokens, ts)
# ARGV[1] = capacity, ARGV[2] = refill rate (tokens per ms),
# ARGV[3] = cost, ARGV[4] = key TTL (ms)
# Returns {allowed(0/1), remaining, retry_after_ms, reset_after_ms}
_TOKEN_BUCKET_LUA = """
local key      = KEYS[1]
local capacity = tonumber(ARGV[1])
local rate     = tonumber(ARGV[2])
local cost     = tonumber(ARGV[3])
local ttl      = tonumber(ARGV[4])

local t = redis.call('TIME')
local now = t[1] * 1000 + math.floor(t[2] / 1000)

local data   = redis.call('HMGET', key, 'tokens', 'ts')
local tokens = tonumber(data[1])
local ts     = tonumber(data[2])

if tokens == nil or ts == nil then
    tokens = capacity          -- new bucket starts full
    ts = now
end

-- refill based on elapsed time (max() guards against the clock going backwards)
local elapsed = math.max(0, now - ts)
tokens = math.min(capacity, tokens + elapsed * rate)

local allowed = 0
local retry_after = 0
if tokens >= cost then
    tokens = tokens - cost
    allowed = 1
else
    retry_after = math.ceil((cost - tokens) / rate)
end

redis.call('HSET', key, 'tokens', tostring(tokens), 'ts', now)
redis.call('PEXPIRE', key, ttl)

local reset_after = math.ceil((capacity - tokens) / rate)  -- time until full

return {allowed, math.floor(tokens), retry_after, reset_after}
"""

@dataclass(frozen=True)
class RateLimitResult:
    allowed: bool
    limit: int
    remaining: int
    retry_after_ms: int  # 0 when allowed
    reset_after_ms: int  # ms until the oldest tracked request leaves the window

    @property
    def retry_after_seconds(self) -> int:
        return -(-self.retry_after_ms // 1000)  # ceil

    def headers(self) -> dict[str, str]:
        """Standard-ish headers to attach to HTTP responses."""
        h = {
            "X-RateLimit-Limit": str(self.limit),
            "X-RateLimit-Remaining": str(max(self.remaining, 0)),
            "X-RateLimit-Reset": str(-(-self.reset_after_ms // 1000)),
        }
        if not self.allowed:
            h["Retry-After"] = str(self.retry_after_seconds)
        return h


class RateLimitExceeded(Exception):
    def __init__(self, result: RateLimitResult):
        super().__init__(f"Rate limit exceeded; retry in {result.retry_after_seconds}s")
        self.result = result


class _BaseLimiter:
    def __init__(
        self,
        limit: int,
        window_seconds: float,
        *,
        key_prefix: str = "rl:swl",
        fail_open: bool = True,
    ) -> None:
        """
        :param limit:          max requests allowed per window
        :param window_seconds: window length in seconds (may be fractional)
        :param key_prefix:     namespace for keys. Redis Cluster: the identifier
                               is wrapped in {} so each key hashes to one slot.
        :param fail_open:      if Redis is unreachable, allow (True) or deny (False).
        """
        if limit <= 0:
            raise ValueError("limit must be > 0")
        if window_seconds <= 0:
            raise ValueError("window_seconds must be > 0")
        self.limit = int(limit)
        self.window_ms = int(window_seconds * 1000)
        self.key_prefix = key_prefix
        self.fail_open = fail_open

    def _key(self, identifier: str) -> str:
        return f"{self.key_prefix}:{{{identifier}}}"

    def _parse(self, raw) -> RateLimitResult:
        allowed, remaining, retry_after, reset_after = (int(x) for x in raw)
        return RateLimitResult(
            allowed=bool(allowed),
            limit=self.limit,
            remaining=remaining,
            retry_after_ms=retry_after,
            reset_after_ms=reset_after,
        )

    def _on_error(self, identifier: str, exc: Exception) -> RateLimitResult:
        logger.error(
            "Rate limiter Redis error for %s (fail_open=%s): %s",
            identifier, self.fail_open, exc,
        )
        return RateLimitResult(
            allowed=self.fail_open,
            limit=self.limit,
            remaining=self.limit if self.fail_open else 0,
            retry_after_ms=0 if self.fail_open else self.window_ms,
            reset_after_ms=0,
        )

class AsyncSlidingWindowLogRateLimiter(_BaseLimiter):
    """Asyncio limiter (redis.asyncio.Redis) for FastAPI/aiohttp/etc."""

    def __init__(self, client: aredis.Redis, *args, **kwargs) -> None:
        super().__init__(*args, **kwargs)
        self._client = client
        self._script = client.register_script(_LUA_SCRIPT)

    async def check(self, identifier: str) -> RateLimitResult:
        try:
            raw = await self._script(
                keys=[self._key(identifier)],
                args=[self.window_ms, self.limit, uuid.uuid4().hex],
            )
            return self._parse(raw)
        except redis.RedisError as exc:
            return self._on_error(identifier, exc)

    async def enforce(self, identifier: str) -> RateLimitResult:
        result = await self.check(identifier)
        if not result.allowed:
            raise RateLimitExceeded(result)
        return result

    async def reset(self, identifier: str) -> None:
        await self._client.delete(self._key(identifier))


class _TokenBucketMixin:
    """
    Token bucket semantics, mapped onto the shared constructor args:
      limit          -> bucket capacity (max burst size)
      window_seconds -> time to refill an EMPTY bucket completely
                        (refill rate = limit / window_seconds tokens/sec)
    """

    def _init_bucket(self) -> None:
        self.refill_per_ms = self.limit / self.window_ms
        # After this long with no traffic the bucket is full again, so the
        # key can expire without changing behaviour.
        self.ttl_ms = int(self.window_ms) + 1000

    def _args(self, cost: int) -> list:
        if cost <= 0:
            raise ValueError("cost must be > 0")
        if cost > self.limit:
            raise ValueError("cost cannot exceed bucket capacity (limit)")
        return [self.limit, repr(self.refill_per_ms), cost, self.ttl_ms]


class AsyncTokenBucketRateLimiter(_TokenBucketMixin, _BaseLimiter):
    """Asyncio token bucket (redis.asyncio.Redis)."""

    def __init__(self, client, *args, **kwargs) -> None:
        kwargs.setdefault("key_prefix", "rl:tb")
        super().__init__(*args, **kwargs)
        self._init_bucket()
        self._client = client
        self._script = client.register_script(_TOKEN_BUCKET_LUA)
        self._script_client = None

    # async def _resolve(self):
    #     client = await self._client_provider()
    #     if isinstance(client, NoOpCache):
    #         return None, None                      # Redis disabled in config
    #     # (re)register only if the client object changed (e.g. after restart)
    #     if self._script is None or self._script_client is not client:
    #         self._script = client.register_script(_TOKEN_BUCKET_LUA)
    #         self._script_client = client
    #     return client, self._script

    # def _disabled_result(self) -> RateLimitResult:
    #     # Redis turned off on purpose -> rate limiting is a no-op, not an error
    #     return RateLimitResult(True, self.limit, self.limit, 0, 0)
    
    async def check(self, identifier: str, cost: int = 1) -> RateLimitResult:
        args = self._args(cost)
        try:
            raw = await self._script(keys=[self._key(identifier)], args=args)
            return self._parse(raw)
        except redis.RedisError as exc:
            return self._on_error(identifier, exc)

    async def enforce(self, identifier: str, cost: int = 1) -> RateLimitResult:
        result = await self.check(identifier, cost)
        if not result.allowed:
            raise RateLimitExceeded(result)
        return result

    async def reset(self, identifier: str) -> None:
        await self._client.delete(self._key(identifier))



# ---------------------------------------------------------------------------
# Usage examples
# ---------------------------------------------------------------------------
#
# Sync:
#   pool = redis.ConnectionPool.from_url(
#       "redis://localhost:6379/0", socket_timeout=0.1, socket_connect_timeout=0.1,
#       health_check_interval=30,
#   )
#   limiter = SlidingWindowLogRateLimiter(redis.Redis(connection_pool=pool),
#                                         limit=100, window_seconds=60)
#   result = limiter.check(f"user:{user_id}")
#   if not result.allowed: ...
#
# FastAPI:
#   from fastapi import FastAPI, Request, HTTPException, Depends
#
#   app = FastAPI()
#   limiter = AsyncSlidingWindowLogRateLimiter(
#       aredis.from_url("redis://localhost:6379/0", socket_timeout=0.1),
#       limit=100, window_seconds=60,
#   )
#
#   async def rate_limit(request: Request):
#       ident = request.headers.get("X-API-Key") or request.client.host
#       result = await limiter.check(f"ip:{ident}")
#       request.state.rate_limit = result
#       if not result.allowed:
#           raise HTTPException(429, "Too Many Requests", headers=result.headers())
#
#   @app.get("/items", dependencies=[Depends(rate_limit)])
#   async def items(): ...