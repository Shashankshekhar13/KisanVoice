from typing import Literal

from pydantic import BaseModel

from app.schemas.chat import SourceRef


class Prediction(BaseModel):
    label: str
    crop: str
    disease: str
    confidence: float
    is_healthy: bool


class CropAnalysis(BaseModel):
    session_id: str
    scan_id: str | None = None
    crop: str | None = None
    status: Literal["confident", "uncertain", "unsupported_crop"]
    top_predictions: list[Prediction] = []
    reply: str
    source: str
    fallback_reason: str | None = None
    assumption: str | None = None
    gradcam_png_base64: str | None = None
    sources: list[SourceRef] = []
