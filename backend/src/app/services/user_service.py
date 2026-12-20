
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.models.user import User


class UserService:
    @staticmethod
    async def get_user_by_email(email: str | None, db: AsyncSession):
        result = await db.execute(select(User).where(User.email == email))
        user = result.scalar_one_or_none()
        return user

    @staticmethod
    async def create_user(db: AsyncSession, email: str, name: str | None = None):
        name_parts = (name or "").strip().split(maxsplit=1)
        first_name = name_parts[0] if name_parts else "User"
        last_name = name_parts[1] if len(name_parts) > 1 else ""
        user = User(first_name=first_name, last_name=last_name, email=email, password="")
        db.add(user)
        await db.commit()
        await db.refresh(user)
        return user