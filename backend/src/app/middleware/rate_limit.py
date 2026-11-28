import math

from fastapi import Request
from fastapi.responses import JSONResponse


# @app.middleware("http")
async def rate_limit_middleware(request: Request, call_next):
    limiter = request.app.state.limiter

    # Redis disabled: skip rate limiting
    if limiter is None:
        return await call_next(request)

    # Identify client
    identifier = (
        request.client.host
        if request.client
        else "unknown"
    )

    # Check rate limit
    result = await limiter.check(identifier)

    if not result.allowed:
        retry_after = math.ceil(result.retry_after_ms / 1000)

        return JSONResponse(
            status_code=429,
            content={
                "detail": "Too many requests. Try again later."
            },
            headers={
                "Retry-After": str(retry_after),
                "X-RateLimit-Limit": str(result.limit),
                "X-RateLimit-Remaining": "0",
            },
        )

    response = await call_next(request)

    response.headers["X-RateLimit-Limit"] = str(result.limit)
    response.headers["X-RateLimit-Remaining"] = str(result.remaining)

    return response