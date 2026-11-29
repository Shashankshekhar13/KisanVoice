"""Prepare a leakage-aware train/val/test split for tomato classes.

Near-duplicate images (same leaf photographed/augmented) are grouped with a
perceptual hash and each group is placed entirely in ONE split.
"""
import argparse
import json
import random
import shutil
from collections import defaultdict
from pathlib import Path

import numpy as np
from PIL import Image
from tqdm import tqdm

EXTS = {".jpg", ".jpeg", ".png"}


def dhash(path: Path, size: int = 8) -> int:
    img = Image.open(path).convert("L").resize((size + 1, size), Image.LANCZOS)
    px = np.asarray(img, dtype=np.int16)
    bits = (px[:, 1:] > px[:, :-1]).flatten()
    value = 0
    for b in bits:
        value = (value << 1) | int(b)
    return value


def group_near_duplicates(hashes: list[int], max_dist: int) -> list[int]:
    """Union-find over images whose hash Hamming distance <= max_dist."""
    n = len(hashes)
    parent = list(range(n))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    arr = np.array(hashes, dtype=np.uint64)
    for i in range(n - 1):
        xor = arr[i + 1:] ^ arr[i]
        dist = np.unpackbits(xor.view(np.uint8).reshape(-1, 8), axis=1).sum(axis=1)
        for j in np.nonzero(dist <= max_dist)[0]:
            ra, rb = find(i), find(i + 1 + int(j))
            if ra != rb:
                parent[rb] = ra
    return [find(i) for i in range(n)]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", required=True, help="folder containing class folders")
    ap.add_argument("--dst", required=True)
    ap.add_argument("--prefix", default="", help="only include class folders starting with this prefix (default: all)")
    ap.add_argument("--seed", type=int, default=42)
    ap.add_argument("--val", type=float, default=0.15)
    ap.add_argument("--test", type=float, default=0.15)
    ap.add_argument("--max-dist", type=int, default=3, help="max hash distance to treat as near-duplicate")
    args = ap.parse_args()

    src, dst = Path(args.src), Path(args.dst)
    rng = random.Random(args.seed)

    class_dirs = sorted(
        d for d in src.iterdir()
        if d.is_dir() and (not args.prefix or d.name.lower().startswith(args.prefix.lower()))
    )
    if not class_dirs:
        raise SystemExit(f"No matching class folders found in {src}")

    for split in ("train", "val", "test"):
        if (dst / split).exists():
            shutil.rmtree(dst / split)

    manifest = {"seed": args.seed, "max_hash_distance": args.max_dist, "classes": {}, "totals": {}}
    totals = defaultdict(int)

    for cdir in class_dirs:
        files = sorted(p for p in cdir.rglob("*") if p.suffix.lower() in EXTS)
        hashes = [dhash(p) for p in tqdm(files, desc=cdir.name)]
        roots = group_near_duplicates(hashes, args.max_dist)

        groups = defaultdict(list)
        for f, r in zip(files, roots):
            groups[r].append(f)
        group_list = list(groups.values())
        rng.shuffle(group_list)

        n = len(files)
        targets = {"test": n * args.test, "val": n * args.val}
        assignment = {"train": [], "val": [], "test": []}
        counts = {"train": 0, "val": 0, "test": 0}
        for g in group_list:
            if counts["test"] < targets["test"]:
                split = "test"
            elif counts["val"] < targets["val"]:
                split = "val"
            else:
                split = "train"
            assignment[split].extend(g)
            counts[split] += len(g)

        for split, items in assignment.items():
            out = dst / split / cdir.name
            out.mkdir(parents=True, exist_ok=True)
            for f in items:
                shutil.copy2(f, out / f.name)

        multi = sum(1 for g in group_list if len(g) > 1)
        manifest["classes"][cdir.name] = {
            **counts, "total": n, "groups": len(group_list), "multi_image_groups": multi,
        }
        for k, v in counts.items():
            totals[k] += v

    manifest["totals"] = dict(totals)
    (dst / "split_manifest.json").write_text(json.dumps(manifest, indent=2))
    print(json.dumps(manifest, indent=2))


if __name__ == "__main__":
    main()
