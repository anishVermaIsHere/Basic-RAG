import os
import time

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.database import get_db
from app.llm.llm_openai import OpenAIProvider
from app.services import HealthService, LLMService


router = APIRouter()
APP_START_TIME = time.time()

@router.get("/health")
async def health_check(db: AsyncSession = Depends(get_db)):
    open_ai_provider = OpenAIProvider()
    llm_service = LLMService(open_ai_provider)
    db_status = await HealthService.check_app(db)
    llm_status = await llm_service.check_health()

    uptime_seconds = int(time.time() - APP_START_TIME)

    return {
        "environment": os.getenv("ENVIRONMENT", "local"),
        "api_version": os.getenv("APP_VERSION", "1.0.0"),
        # "commit": os.getenv("GIT_COMMIT", "dev"),
        "models": {
            "chat": os.getenv("CHAT_MODEL", "gemma-4-31b-it"),
            "embedding": os.getenv("EMBEDDING_MODEL", "text-embedding-3-small"),
        },
        "services": {
            "backend": {
                "status": "healthy",
                "latency_ms": 1,
                "detail": f"uptime: {uptime_seconds}s",
            },
            "database": db_status,
            "llm": llm_status
            # Add llm_provider and worker checks here using asyncio.gather()
        },
        "ingestion": {
            "indexed": 0,      # replace with SELECT COUNT(*) FROM documents WHERE status = 'indexed'
            "processing": 0,   # replace with WHERE status = 'processing'
            "failed": 0,       # replace with WHERE status = 'failed'
            "last_sync": None,
            "recent_error": None,
        },
    }