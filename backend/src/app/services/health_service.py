import time

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession


class HealthService:

    @staticmethod
    async def check_database(db: AsyncSession) -> bool:
        start = time.perf_counter()
        try:
            await db.execute(text("SELECT 1"))
            latency = round((time.perf_counter() - start) * 1000)
            return {"status": "healthy", "latency_ms": latency, "detail": "pgvector connected"}
        except Exception:
            return {"status": "down", "latency_ms": None, "detail": "Database unreachable"}

    @staticmethod
    async def check_app(db: AsyncSession) -> dict:
        database_healthy = await HealthService.check_database(db)

        return {
            "status": "healthy" if database_healthy else "unhealthy",
            "database": "up" if database_healthy else "down",
        }