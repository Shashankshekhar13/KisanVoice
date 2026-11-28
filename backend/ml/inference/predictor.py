"""Tomato leaf predictor: top-k classes, confidence gate, Grad-CAM overlay.

CLI:  python -m ml.inference.predictor path/to/leaf.jpg   (run from backend/)
"""
import base64
import io
import sys
from pathlib import Path

import torch
from PIL import Image
from torchvision import transforms

from ml.inference.gradcam import GradCAM, overlay
from ml.models.efficientnet import build_model

ARTIFACTS = Path(__file__).resolve().parents[1] / "artifacts"


def split_label(label: str) -> tuple[str, str]:
    crop, _, disease = label.partition("___")
    return crop.replace("_", " "), disease.replace("_", " ")


class Predictor:
    def __init__(self, ckpt_path: Path | None = None, threshold: float = 0.85, margin: float = 0.15):
        self.threshold = threshold  # min top-1 confidence
        self.margin = margin        # min gap between top-1 and top-2
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        ckpt = torch.load(ckpt_path or ARTIFACTS / "efficientnet_b0_tomato.pt",
                          map_location=self.device, weights_only=True)
        self.classes = ckpt["classes"]
        self.size = ckpt["img_size"]
        self.model = build_model(len(self.classes), pretrained=False).to(self.device)
        self.model.load_state_dict(ckpt["model_state"])
        self.model.eval()
        self.cam = GradCAM(self.model, self.model.features[-1])
        self.tf = transforms.Compose([
            transforms.Resize((self.size, self.size)),
            transforms.ToTensor(),
            transforms.Normalize(ckpt["mean"], ckpt["std"]),
        ])

    def predict(self, image: Image.Image, top_k: int = 3, explain: bool = True) -> dict:
        image = image.convert("RGB")
        x = self.tf(image).unsqueeze(0).to(self.device)
        cam, _, probs = self.cam.heatmap(x)  # explains the top-1 class
        top = torch.topk(probs, k=min(top_k, len(self.classes)))
        preds = []
        for p, i in zip(top.values.tolist(), top.indices.tolist()):
            crop, disease = split_label(self.classes[i])
            preds.append({"label": self.classes[i], "crop": crop, "disease": disease,
                          "confidence": round(p, 4), "is_healthy": disease.lower() == "healthy"})

        gap = preds[0]["confidence"] - (preds[1]["confidence"] if len(preds) > 1 else 0.0)
        confident = preds[0]["confidence"] >= self.threshold and gap >= self.margin
        result = {
            "status": "confident" if confident else "uncertain",
            "threshold": self.threshold,
            "top_predictions": preds,
            "message": None if confident else
                "Not sure about this photo. Please send a clearer, close-up photo of a single tomato leaf in daylight.",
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
    out = Predictor().predict(Image.open(path))
    overlay_img = out.pop("_overlay")
    out.pop("gradcam_png_base64")
    save_dir = ARTIFACTS / "examples"
    save_dir.mkdir(parents=True, exist_ok=True)
    save_path = save_dir / f"{path.stem}_gradcam.png"
    overlay_img.save(save_path)
    print(out)
    print("Grad-CAM saved to", save_path)
