from fastapi import APIRouter

from app.core.config import settings

router = APIRouter(tags=["health"])


@router.get("/health")
def health():
    return {
        "status": "ok",
        "app": settings.app_name,
        "llm_configured": bool(
            (settings.llm_provider == "gemini" and settings.gemini_api_key)
            or (settings.llm_provider == "groq" and settings.groq_api_key)
        ),
    }
