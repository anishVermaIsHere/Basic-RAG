from fastapi import Request
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware

from app.utils.jwt import JWTService
from app.core.config import Settings

PUBLIC_PATHS = {
    "/",
    "/docs",
    "/openapi.json",
    "/redoc",
    "/api/v1/auth/login",
    "/api/v1/auth/register",
    "/api/v1/auth/logout",
    "/api/v1/auth/google"
}

APP_PREFIX = Settings.APP_PREFIX

class AuthMiddleware(BaseHTTPMiddleware):
    """Reads the `f"{APP_PREFIX}_auth_at"` access-token cookie and exposes the payload as request.state.user."""

    async def dispatch(self, request: Request, call_next):
        if request.method == "OPTIONS" or request.url.path in PUBLIC_PATHS:
            return await call_next(request)

        token = request.cookies.get(f"{APP_PREFIX}_auth_at")
        if not token:
            return JSONResponse(status_code=401, content={"detail": "Not authenticated"})

        try:
            payload = JWTService.verify_token(token)
        except Exception as err:
            return JSONResponse(status_code=401, content={"detail": str(err)})

        if payload.get("type") != "access":
            return JSONResponse(status_code=401, content={"detail": "Invalid token type"})

        request.state.user = payload
        return await call_next(request)
