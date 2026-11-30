"""Multi-crop leaf predictor: top-k classes, per-crop masking, cross-crop check, Grad-CAM overlay.

CLI:  python -m ml.inference.predictor path/to/leaf.jpg   (run from backend/)
"""
import base64
import io
import sys
from collections import defaultdict
from pathlib import Path

import torch
from PIL import Image
from torchvision import transforms

torch.set_num_threads(1)

from ml.inference.gradcam import GradCAM, overlay
from ml.models.efficientnet import build_model

ARTIFACTS = Path(__file__).resolve().parents[1] / "artifacts"
CROSS_CROP_THRESHOLD = 0.70  # untuned threshold for unmasked cross-crop mismatch check

CROP_CANONICAL = {
    "apple": "apple",
    "blueberry": "blueberry",
    "cherry_(including_sour)": "cherry",
    "corn_(maize)": "maize",
    "grape": "grape",
    "orange": "orange",
    "peach": "peach",
    "pepper,_bell": "pepper",
    "potato": "potato",
    "raspberry": "raspberry",
    "soybean": "soybean",
    "squash": "squash",
    "strawberry": "strawberry",
    "tomato": "tomato",
}


def canonical_crop(raw_crop: str) -> str:
    key = raw_crop.strip().lower()
    return CROP_CANONICAL.get(key, key.replace("_", " "))


def split_label(label: str) -> tuple[str, str]:
    crop, _, disease = label.partition("___")
    return canonical_crop(crop), disease.replace("_", " ").strip()


def resolve_checkpoint(name: str = "") -> Path:
    if name:
        p = Path(name)
        return p if p.is_absolute() else ARTIFACTS / name
    multi = ARTIFACTS / "efficientnet_b0_multicrop.pt"
    if multi.exists():
        return multi
    return ARTIFACTS / "efficientnet_b0_tomato.pt"


class Predictor:
    def __init__(
        self,
        ckpt_path: Path | None = None,
        threshold: float = 0.60,
        margin: float = 0.15,
        cross_crop_threshold: float = CROSS_CROP_THRESHOLD,
    ):
        self.threshold = threshold  # min top-1 confidence
        self.margin = margin        # min gap between top-1 and top-2
        self.cross_crop_threshold = cross_crop_threshold  # untuned
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        path = ckpt_path or resolve_checkpoint()
        ckpt = torch.load(path, map_location=self.device, weights_only=True)
        self.classes = ckpt["classes"]
        self.size = ckpt["img_size"]
        self.crop_to_indices: dict[str, list[int]] = defaultdict(list)
        for idx, lbl in enumerate(self.classes):
            crop, _ = split_label(lbl)
            self.crop_to_indices[crop].append(idx)
        self.supported_crops = set(self.crop_to_indices.keys())

        self.model = build_model(len(self.classes), pretrained=False).to(self.device)
        self.model.load_state_dict(ckpt["model_state"])
        self.model.eval()
        self.cam = GradCAM(self.model, self.model.features[-1])
        self.tf = transforms.Compose([
            transforms.Resize((self.size, self.size)),
            transforms.ToTensor(),
            transforms.Normalize(ckpt["mean"], ckpt["std"]),
        ])

    def is_checkable_crop(self, crop_key: str) -> bool:
        idxs = self.crop_to_indices.get(crop_key, [])
        if len(idxs) < 2:
            return False
        if all(split_label(self.classes[i])[1].lower() == "healthy" for i in idxs):
            return False
        return True

    def predict(
        self,
        image: Image.Image,
        crop: str | None = None,
        top_k: int = 3,
        explain: bool = True,
    ) -> dict:
        crop_key = canonical_crop(crop) if crop else None
        allowed = None
        if crop_key:
            allowed = self.crop_to_indices.get(crop_key)
            if not allowed or not self.is_checkable_crop(crop_key):
                return {
                    "status": "unsupported_crop",
                    "crop": crop_key,
                    "threshold": self.threshold,
                    "top_predictions": [],
                    "message": f"KisanVoice cannot check diseases for {crop_key} yet.",
                }

        image = image.convert("RGB")
        x = self.tf(image).unsqueeze(0).to(self.device)
        cam, _, probs = self.cam.heatmap(x, allowed=allowed)

        # When auto-detecting (crop is None), pick the top crop by total probability
        # and re-normalize within that crop's classes so non-crop classes don't dilute confidence.
        if crop_key is None and self.cam.last_unmasked_probs is not None:
            u = self.cam.last_unmasked_probs
            crop_scores = {
                c: float(u[idxs].sum())
                for c, idxs in self.crop_to_indices.items()
                if self.is_checkable_crop(c)
            }
            if crop_scores:
                best_crop = max(crop_scores, key=crop_scores.get)
                allowed = self.crop_to_indices[best_crop]
                crop_key = best_crop
                masked = torch.zeros_like(u)
                masked[allowed] = u[allowed]
                total = float(masked.sum())
                if total > 0:
                    probs = masked / total
                cam, _, _ = self.cam.heatmap(x, allowed=allowed)

        # Unmasked cross-crop mismatch check when a specific crop was selected
        elif crop_key and self.cam.last_unmasked_probs is not None:
            u_conf, u_idx = self.cam.last_unmasked_probs.max(0)
            u_crop, _ = split_label(self.classes[int(u_idx)])
            if u_crop != crop_key and float(u_conf) >= self.cross_crop_threshold:
                return {
                    "status": "uncertain",
                    "crop": crop_key,
                    "reason": "cross_crop",
                    "threshold": self.threshold,
                    "top_predictions": [],
                    "message": f"This photo may not be a {crop_key} leaf. Please check the crop and send a clear close-up.",
                }

        k = min(top_k, len(allowed) if allowed else len(self.classes))
        top = torch.topk(probs, k=k)
        preds = []
        for p, i in zip(top.values.tolist(), top.indices.tolist()):
            c_name, disease = split_label(self.classes[i])
            preds.append({
                "label": self.classes[i],
                "crop": c_name,
                "disease": disease,
                "confidence": round(p, 4),
                "is_healthy": disease.lower() == "healthy",
            })

        gap = preds[0]["confidence"] - (preds[1]["confidence"] if len(preds) > 1 else 0.0)
        confident = preds[0]["confidence"] >= self.threshold and gap >= self.margin
        used_crop = crop_key or (preds[0]["crop"] if preds else None)
        result = {
            "status": "confident" if confident else "uncertain",
            "crop": used_crop,
            "threshold": self.threshold,
            "top_predictions": preds,
            "message": None if confident else
                "Not sure about this photo. Please send a clearer, close-up photo of a single leaf in daylight.",
        }
        if explain:
            img = overlay(image.resize((self.size, self.size)), cam)
            buf = io.BytesIO()
            img.save(buf, format="PNG")
            result["gradcam_png_base64"] = base64.b64encode(buf.getvalue()).decode()
            result["_overlay"] = img  # PIL object for the CLI; removed by the API layer
        return result


if __name__ == "__main__":
    path = Path(sys.argv[1])
    crop_arg = sys.argv[2] if len(sys.argv) > 2 else None
    out = Predictor().predict(Image.open(path), crop=crop_arg)
    overlay_img = out.pop("_overlay", None)
    out.pop("gradcam_png_base64", None)
    if overlay_img is not None:
        save_dir = ARTIFACTS / "examples"
        save_dir.mkdir(parents=True, exist_ok=True)
        save_path = save_dir / f"{path.stem}_gradcam.png"
        overlay_img.save(save_path)
        print("Grad-CAM saved to", save_path)
    print(out)
