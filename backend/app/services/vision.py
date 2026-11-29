"""Thin wrapper around the EfficientNet predictor. Loaded lazily so the API starts fast
and the tests that don't need the model never import torch."""
import threading

from PIL import Image

from app.core.config import settings
from ml.inference.predictor import resolve_checkpoint

_lock = threading.Lock()  # Grad-CAM keeps per-call state on the model, so serialize inference
_predictor = None


def analyze(image: Image.Image, crop: str | None = None) -> dict:
    global _predictor
    with _lock:
        if _predictor is None:
            ckpt = resolve_checkpoint(settings.model_ckpt)
            if not ckpt.exists():
                raise FileNotFoundError(str(ckpt))
            from ml.inference.predictor import Predictor  # lazy: imports torch

            _predictor = Predictor(ckpt, cross_crop_threshold=settings.cross_crop_threshold)
        out = _predictor.predict(image, crop=crop)
    out.pop("_overlay", None)
    return out
