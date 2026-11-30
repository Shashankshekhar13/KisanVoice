"""Grad-CAM for torchvision EfficientNet-B0 (target layer: last feature block)."""
import numpy as np
import torch
import torch.nn.functional as F
from PIL import Image


def _jet_rgb(cam: np.ndarray) -> np.ndarray:
    """Pure-NumPy jet colormap returning (H, W, 3) float32 in [0, 1]."""
    r = np.clip(1.5 - np.abs(4.0 * cam - 3.0), 0.0, 1.0)
    g = np.clip(1.5 - np.abs(4.0 * cam - 2.0), 0.0, 1.0)
    b = np.clip(1.5 - np.abs(4.0 * cam - 1.0), 0.0, 1.0)
    return np.stack([r, g, b], axis=-1).astype(np.float32)


class GradCAM:
    def __init__(self, model, target_layer):
        self.model = model
        self.acts = None
        self.last_unmasked_probs = None
        target_layer.register_forward_hook(self._save)

    def _save(self, module, inputs, output):
        self.acts = output

    def heatmap(self, x: torch.Tensor, class_idx: int | None = None, allowed: list[int] | None = None):
        """x: (1,3,H,W). Returns (heatmap HxW in [0,1], class_idx, probs)."""
        self.model.eval()
        self.model.zero_grad()
        logits = self.model(x)
        self.last_unmasked_probs = torch.softmax(logits, dim=1)[0].detach().cpu()
        if allowed:
            masked = torch.full_like(logits, float("-inf"))
            masked[0, allowed] = logits[0, allowed]
            probs = torch.softmax(masked, dim=1)[0].detach().cpu()
            if class_idx is None:
                class_idx = int(masked.argmax(1))
        else:
            probs = self.last_unmasked_probs
            if class_idx is None:
                class_idx = int(logits.argmax(1))
        grads = torch.autograd.grad(logits[0, class_idx], self.acts)[0]
        weights = grads.mean(dim=(2, 3), keepdim=True)
        cam = F.relu((weights * self.acts).sum(dim=1, keepdim=True))
        cam = F.interpolate(cam, size=x.shape[-2:], mode="bilinear", align_corners=False)[0, 0]
        cam = cam - cam.min()
        cam = cam / (cam.max() + 1e-8)
        return cam.detach().cpu().numpy(), class_idx, probs


def overlay(image: Image.Image, cam: np.ndarray, alpha: float = 0.45) -> Image.Image:
    """Blend a heatmap on top of the (already resized) RGB image."""
    img = np.asarray(image.convert("RGB").resize(cam.shape[::-1]), dtype=np.float32) / 255.0
    heat = _jet_rgb(cam)
    blended = (1 - alpha) * img + alpha * heat
    return Image.fromarray((np.clip(blended, 0, 1) * 255).astype(np.uint8))
