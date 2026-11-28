"""Thin wrapper around the EfficientNet predictor. Loaded lazily so the API starts fast
and the tests that don't need the model never import torch."""
import threading
from pathlib import Path

from PIL import Image

CKPT = Path(__file__).resolve().parents[2] / "ml" / "artifacts" / "efficientnet_b0_tomato.pt"

_lock = threading.Lock()  # Grad-CAM keeps per-call state on the model, so serialize inference
_predictor = None


def analyze(image: Image.Image) -> dict:
    global _predictor
    with _lock:
        if _predictor is None:
            if not CKPT.exists():
                raise FileNotFoundError(str(CKPT))
            from ml.inference.predictor import Predictor  # lazy: imports torch

            _predictor = Predictor(CKPT)
        out = _predictor.predict(image)
    out.pop("_overlay", None)
    return out
