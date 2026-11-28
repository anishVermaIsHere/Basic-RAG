import logging

from fastapi import FastAPI, APIRouter, Depends
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from sqlalchemy.orm import configure_mappers

from app.db.database import init_db, close_db
from app.core.cache import init_redis, close_redis
from app.core.rate_limiter import AsyncTokenBucketRateLimiter
from app.api.v1.health import router as health_router
from app.api.v1.document import router as document_router
from app.api.v1.query import router as query_router
from app.api.v1.auth import router as auth_router
from app.api.v1.chat import router as chat_router
from app.api.v1.sources import router as sources_router
from app.api.v1.user import router as user_router
from app.middleware.auth_middleware import AuthMiddleware
from app.middleware.rate_limit import rate_limit_middleware

logger = logging.getLogger(__name__)

@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.limiter = None
    try:

        try:
            # Run decoupled startup logic
            await init_db()
        except Exception as exc:
            logger.critical("Database unavailable at startup: %s", exc)
            raise

        redis_client = await init_redis()
        if redis_client is not None:
            try:
                await redis_client.ping()  # fail early if Redis is down
            except Exception as exc:
                logger.critical("Redis unavailable at startup: %s", exc)
                raise
            app.state.limiter = AsyncTokenBucketRateLimiter(redis_client, limit=3, window_seconds=60)

        yield

    finally:
        await close_redis()
        await close_db()


configure_mappers()

app = FastAPI(title="Basic RAG App", lifespan=lifespan)
app.middleware("http")(rate_limit_middleware)
app.add_middleware(AuthMiddleware)  # added before CORS so CORS wraps its 401s
app.add_middleware(
    CORSMiddleware,
    # allow_origins = ["http://localhost:5173", "http://localhost:3000"],
    allow_origins = [...],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app_router = APIRouter(prefix="/api/v1")

@app.get("/")
def read_root():
    return {"message": "Hi, RAG application running..."}


app_router.include_router(health_router)
app_router.include_router(document_router)
app_router.include_router(query_router)
app_router.include_router(auth_router)
app_router.include_router(chat_router)
app_router.include_router(sources_router)
app_router.include_router(user_router)
app.include_router(app_router)


