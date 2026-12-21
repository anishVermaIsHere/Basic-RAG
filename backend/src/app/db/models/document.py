import datetime
import uuid
from typing import Any

from sqlalchemy import DateTime, BigInteger, Integer, String, Text, func, ForeignKey
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship
from pgvector.sqlalchemy import Vector


from app.db.database import Base


class Document(Base):
    __tablename__ = "documents"

    created_by_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id"),
        nullable=False
    )

    id: Mapped[uuid.UUID] =  mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, nullable=False)
    filename: Mapped[str] = mapped_column(String(255), nullable=False)
    content_type: Mapped[str] = mapped_column(String(100), nullable=False)
    file_size: Mapped[int] = mapped_column(BigInteger, nullable=False)
    storage_path: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(String(30), nullable=False, default="pending")
    source_url: Mapped[str | None] = mapped_column(Text, nullable=True, default=None)
    source_type: Mapped[str] = mapped_column(String(50), nullable=False, default="file", server_default="file")
    doc_metadata: Mapped[dict[str, Any] | None] = mapped_column(JSONB, name="metadata", default=None)
    created_by: Mapped["User"] = relationship("User")
    created_at: Mapped[datetime.datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at: Mapped[datetime.datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)
    chunks: Mapped[list["DocChunk"]] = relationship("DocChunk", back_populates="document", cascade="all, delete-orphan")



class DocChunk(Base):
    __tablename__ = "document_chunks"
    
    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, nullable=False)
    document_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("documents.id", ondelete="CASCADE"), nullable=False)
    chunk_index: Mapped[int] = mapped_column(nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    embedding: Mapped[list[float]] = mapped_column(Vector(384)) 
    page_number: Mapped[int | None] = mapped_column(Integer, nullable=True)
    chunked_metadata: Mapped[dict[str, Any] | None] = mapped_column(JSONB, name="metadata", default=None, nullable=True)
    created_at: Mapped[datetime.datetime] = mapped_column(server_default=func.now(), nullable=False)
    document: Mapped["Document"] = relationship("Document", back_populates="chunks")