"""Evaluate the multicrop model on real-world farm phone photos separately from PlantVillage.

Expected directory layout:
    field_photos/
        sunlight__tomato_early_blight/   (or tomato_early_blight/)
            img1.jpg
        shade__tomato_healthy/
            img2.jpg
        blurry__uncertain/               (expected: "uncertain")
            img3.jpg
        unsupported__rice/               (expected: "unsupported" or "uncertain")
            img4.jpg

Usage:
    python -m ml.scripts.field_eval --dir path/to/field_photos
"""
from __future__ import annotations

import argparse
import json
from collections import defaultdict
from pathlib import Path

from ml.inference.predictor import Predictor

IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp"}


def parse_folder(folder_name: str) -> tuple[str, str]:
    """Return (condition, expected_target) from 'condition__target' or 'target'."""
    if "__" in folder_name:
        cond, target = folder_name.split("__", 1)
        return cond, target.lower()
    return "general", folder_name.lower()


def classify_outcome(result: dict, expected: str) -> str:
    status = result.get("status", "uncertain")
    if expected in {"uncertain", "blurry", "unsupported"}:
        if status in {"uncertain", "unsupported_crop"}:
            return "useful"
        return "confidently_wrong"

    if status != "confident":
        return "not_sure"

    top = (result.get("top_predictions") or [{}])[0]
    pred_label = str(top.get("label", "")).lower().replace("___", "_")
    if expected in pred_label or pred_label == expected:
        return "useful"
    return "confidently_wrong"


def main() -> None:
    parser = argparse.ArgumentParser(description="Evaluate KisanVoice on real farm phone photos.")
    parser.add_argument("--dir", required=True, help="Root folder of field test photos")
    parser.add_argument("--out", default="", help="Optional JSON output path")
    args = parser.parse_args()

    root = Path(args.dir)
    if not root.is_dir():
        raise SystemExit(f"Directory not found: {root}")

    predictor = Predictor()
    summary = defaultdict(lambda: {"useful": 0, "not_sure": 0, "confidently_wrong": 0, "total": 0})
    records = []

    for sub in sorted(p for p in root.iterdir() if p.is_dir()):
        condition, expected = parse_folder(sub.name)
        for img_path in sorted(p for p in sub.iterdir() if p.suffix.lower() in IMAGE_EXTS):
            result = predictor.predict(img_path.read_bytes(), crop=None)
            outcome = classify_outcome(result, expected)
            summary[condition][outcome] += 1
            summary[condition]["total"] += 1
            top = (result.get("top_predictions") or [{}])[0]
            records.append({
                "file": str(img_path.relative_to(root)),
                "condition": condition,
                "expected": expected,
                "status": result.get("status"),
                "predicted": top.get("label"),
                "confidence": top.get("confidence"),
                "outcome": outcome,
            })

    print("\n=== Field Photo Evaluation (Separate from PlantVillage) ===")
    for cond, counts in summary.items():
        print(
            f"{cond:15s} | total={counts['total']:3d} | "
            f"useful={counts['useful']:3d} | "
            f"not_sure={counts['not_sure']:3d} | "
            f"confidently_wrong={counts['confidently_wrong']:3d}"
        )

    if args.out:
        Path(args.out).write_text(
            json.dumps({"summary": summary, "records": records}, indent=2),
            encoding="utf-8",
        )


if __name__ == "__main__":
    main()
