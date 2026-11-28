from typing import Literal

from pydantic import BaseModel, Field


class ProfileCreate(BaseModel):
    name: str | None = Field(default=None, max_length=80)
    place: str = Field(min_length=1, max_length=120)
    latitude: float = Field(ge=-90.0, le=90.0)
    longitude: float = Field(ge=-180.0, le=180.0)
    language: Literal["en", "hi"] = "en"


class ProfileResponse(BaseModel):
    id: str
    name: str | None = None
    place: str
    latitude: float
    longitude: float
    language: str
    created_at: str


class ScanRecord(BaseModel):
    id: str
    profile_id: str | None = None
    session_id: str | None = None
    status: str
    disease: str | None = None
    label: str | None = None
    confidence: float | None = None
    helpful: bool | None = None
    created_at: str


class FeedbackRequest(BaseModel):
    helpful: bool
