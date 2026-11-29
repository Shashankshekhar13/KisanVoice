import io

from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from PIL import Image

from app.schemas.crop import CropAnalysis
from app.services import conversation

router = APIRouter(tags=["crop"])

ALLOWED = {"image/jpeg", "image/png", "image/webp"}
MAX_BYTES = 8 * 1024 * 1024


@router.post("/crop/analyze", response_model=CropAnalysis)
def analyze_crop(
    file: UploadFile = File(...),
    session_id: str | None = Form(None),
    profile_id: str | None = Form(None),
    crop: str | None = Form(None),
    language: str = Form("en"),
):
    if language not in ("en", "hi"):
        raise HTTPException(status_code=422, detail="language must be 'en' or 'hi'.")
    if file.content_type not in ALLOWED:
        raise HTTPException(status_code=415, detail="Please upload a JPEG, PNG or WebP image.")
    data = file.file.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        raise HTTPException(status_code=413, detail="Image is larger than 8 MB.")
    try:
        image = Image.open(io.BytesIO(data))
        image.load()
    except Exception:
        raise HTTPException(status_code=400, detail="This file is not a valid image.")
    try:
        return conversation.handle_analysis(image, session_id, language, profile_id=profile_id, crop=crop)
    except FileNotFoundError:
        raise HTTPException(status_code=503, detail="Crop model file is not installed on this server.")
