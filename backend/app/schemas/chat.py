from typing import Literal

from pydantic import BaseModel, Field


class SourceRef(BaseModel):
    title: str
    url: str


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=1000)
    session_id: str | None = None
    language: Literal["en", "hi"] = "en"


class ChatResponse(BaseModel):
    session_id: str
    reply: str
    language: str
    source: str                      # "local" or "llm:<provider>"
    fallback_reason: str | None = None
    needs_photo: bool
    detected_crop: str | None = None
    sources: list[SourceRef] = []
