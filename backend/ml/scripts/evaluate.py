"""One-time evaluation on the untouched test split.

Run from backend/:  python -m ml.scripts.evaluate
Refuses to run twice unless --force is passed, so the test set stays honest.
"""
import argparse
import json
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import torch
from sklearn.metrics import confusion_matrix, precision_recall_fscore_support
from torch.utils.data import DataLoader
from torchvision import datasets, transforms
from tqdm import tqdm

from ml.models.efficientnet import build_model

ROOT = Path(__file__).resolve().parents[1]
ARTIFACTS = ROOT / "artifacts"


def ece_score(conf, correct, bins=10):
    edges = np.linspace(0, 1, bins + 1)
    ece = 0.0
    for lo, hi in zip(edges[:-1], edges[1:]):
        m = (conf > lo) & (conf <= hi)
        if m.any():
            ece += m.mean() * abs(correct[m].mean() - conf[m].mean())
    return float(ece)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", default="processed", help="dataset folder under ml/data")
    ap.add_argument("--name", default="efficientnet_b0_tomato", help="checkpoint and output base name")
    ap.add_argument("--workers", type=int, default=2)
    ap.add_argument("--force", action="store_true")
    args = ap.parse_args()

    test_dir = ROOT / "data" / args.data / "test"
    out_json = ARTIFACTS / f"{args.name}_metrics.json"
    if out_json.exists() and not args.force:
        raise SystemExit(f"{out_json.name} already exists. Test set was already used. Use --force only if you must.")

    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    ckpt = torch.load(ARTIFACTS / f"{args.name}.pt", map_location=device, weights_only=True)
    classes = ckpt["classes"]

    tf = transforms.Compose([
        transforms.Resize((ckpt["img_size"], ckpt["img_size"])),
        transforms.ToTensor(),
        transforms.Normalize(ckpt["mean"], ckpt["std"]),
    ])
    ds = datasets.ImageFolder(test_dir, tf)
    assert ds.classes == classes, "Class order mismatch between checkpoint and test folder"
    loader = DataLoader(ds, batch_size=64, shuffle=False, num_workers=args.workers)

    model = build_model(len(classes), pretrained=False).to(device)
    model.load_state_dict(ckpt["model_state"])
    model.eval()

    probs_all, labels_all = [], []
    with torch.no_grad():
        for x, y in tqdm(loader):
            probs_all.append(torch.softmax(model(x.to(device)), dim=1).cpu())
            labels_all.append(y)
    probs = torch.cat(probs_all).numpy()
    labels = torch.cat(labels_all).numpy()
    preds = probs.argmax(1)

    acc = float((preds == labels).mean())
    top3 = float(np.mean([labels[i] in np.argsort(probs[i])[-3:] for i in range(len(labels))]))
    p, r, f, support = precision_recall_fscore_support(labels, preds, labels=range(len(classes)), zero_division=0)
    conf = probs.max(1)
    ece = ece_score(conf, (preds == labels).astype(float))
    cm = confusion_matrix(labels, preds, labels=range(len(classes)))

    per_class = {
        classes[i]: {"precision": float(p[i]), "recall": float(r[i]), "f1": float(f[i]), "support": int(support[i])}
        for i in range(len(classes))
    }
    off = [(int(cm[i, j]), classes[i], classes[j]) for i in range(len(classes)) for j in range(len(classes)) if i != j and cm[i, j] > 0]
    off.sort(reverse=True)

    result = {
        "test_images": int(len(labels)),
        "accuracy": acc,
        "top3_accuracy": top3,
        "macro_precision": float(p.mean()),
        "macro_recall": float(r.mean()),
        "macro_f1": float(f.mean()),
        "ece": ece,
        "per_class": per_class,
        "top_confusions": [{"count": c, "true": t, "predicted": q} for c, t, q in off[:8]],
        "confusion_matrix": cm.tolist(),
    }
    out_json.write_text(json.dumps(result, indent=2))

    short = [c.replace("___", " ").replace("_", " ")[:22] for c in classes]
    fig, ax = plt.subplots(figsize=(max(9, len(classes) * 0.35), max(8, len(classes) * 0.32)))
    ax.imshow(cm, cmap="Greens")
    ax.set_xticks(range(len(classes)), short, rotation=75, ha="right", fontsize=6)
    ax.set_yticks(range(len(classes)), short, fontsize=6)
    for i in range(len(classes)):
        for j in range(len(classes)):
            if cm[i, j] > 0:
                ax.text(j, i, cm[i, j], ha="center", va="center", fontsize=5)
    ax.set_xlabel("Predicted")
    ax.set_ylabel("True")
    ax.set_title(f"{args.name} test confusion matrix")
    fig.tight_layout()
    fig.savefig(ARTIFACTS / f"{args.name}_confusion_matrix.png", dpi=150)

    print(f"Test images: {len(labels)}")
    print(f"Accuracy {acc:.4f} | Top-3 {top3:.4f} | Macro P {p.mean():.4f} R {r.mean():.4f} F1 {f.mean():.4f} | ECE {ece:.4f}")
    for c, v in per_class.items():
        print(f"{c:50s} P={v['precision']:.3f} R={v['recall']:.3f} F1={v['f1']:.3f} n={v['support']}")
    print("Top confusions:", result["top_confusions"])


if __name__ == "__main__":
    main()
