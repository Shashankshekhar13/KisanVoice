"""Two-stage transfer learning for EfficientNet-B0 on tomato classes.

Stage 1: train only the new classifier head.
Stage 2: fine-tune the whole network with a lower learning rate.
Best checkpoint is chosen on VALIDATION macro-F1. The test set is not used here.

Run from the backend/ folder:  python -m ml.scripts.train
"""
import argparse
import json
import time
from pathlib import Path

import numpy as np
import torch
import torch.nn as nn
from sklearn.metrics import f1_score
from torch.utils.data import DataLoader
from torchvision import datasets, transforms
from tqdm import tqdm

from ml.models.efficientnet import build_model

MEAN = [0.485, 0.456, 0.406]
STD = [0.229, 0.224, 0.225]
IMG_SIZE = 224

ROOT = Path(__file__).resolve().parents[1]  # backend/ml
ARTIFACTS = ROOT / "artifacts"


def make_loaders(data_dir: Path, batch_size: int, workers: int):
    train_tf = transforms.Compose([
        transforms.RandomResizedCrop(IMG_SIZE, scale=(0.7, 1.0)),
        transforms.RandomHorizontalFlip(),
        transforms.RandomRotation(20),
        transforms.ColorJitter(brightness=0.2, contrast=0.2, saturation=0.2, hue=0.02),
        transforms.ToTensor(),
        transforms.Normalize(MEAN, STD),
    ])
    eval_tf = transforms.Compose([
        transforms.Resize((IMG_SIZE, IMG_SIZE)),
        transforms.ToTensor(),
        transforms.Normalize(MEAN, STD),
    ])
    train_ds = datasets.ImageFolder(data_dir / "train", train_tf)
    val_ds = datasets.ImageFolder(data_dir / "val", eval_tf)
    kw = dict(batch_size=batch_size, num_workers=workers, pin_memory=True,
              persistent_workers=workers > 0)
    return (
        train_ds,
        DataLoader(train_ds, shuffle=True, **kw),
        DataLoader(val_ds, shuffle=False, **kw),
    )


def run_epoch(model, loader, criterion, device, optimizer=None, scaler=None, max_batches=None):
    train = optimizer is not None
    model.train(train)
    total_loss, preds, labels = 0.0, [], []
    use_amp = device.type == "cuda"
    with torch.set_grad_enabled(train):
        for i, (x, y) in enumerate(tqdm(loader, leave=False)):
            if max_batches and i >= max_batches:
                break
            x, y = x.to(device, non_blocking=True), y.to(device, non_blocking=True)
            with torch.autocast(device_type=device.type, dtype=torch.float16, enabled=use_amp):
                out = model(x)
                loss = criterion(out, y)
            if train:
                optimizer.zero_grad(set_to_none=True)
                scaler.scale(loss).backward()
                scaler.step(optimizer)
                scaler.update()
            total_loss += loss.item() * x.size(0)
            preds.extend(out.argmax(1).cpu().tolist())
            labels.extend(y.cpu().tolist())
    n = len(labels)
    acc = float(np.mean(np.array(preds) == np.array(labels)))
    f1 = f1_score(labels, preds, average="macro")
    return total_loss / n, acc, f1


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", default="processed", help="dataset folder under ml/data")
    ap.add_argument("--name", default="efficientnet_b0_tomato", help="checkpoint and history base name")
    ap.add_argument("--epochs-head", type=int, default=3)
    ap.add_argument("--epochs-ft", type=int, default=10)
    ap.add_argument("--batch-size", type=int, default=32)
    ap.add_argument("--workers", type=int, default=4)
    ap.add_argument("--patience", type=int, default=3)
    ap.add_argument("--max-batches", type=int, default=None, help="smoke test only")
    ap.add_argument("--seed", type=int, default=42)
    args = ap.parse_args()

    data_dir = ROOT / "data" / args.data
    torch.manual_seed(args.seed)
    np.random.seed(args.seed)
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print("Device:", device, torch.cuda.get_device_name(0) if device.type == "cuda" else "")

    train_ds, train_loader, val_loader = make_loaders(data_dir, args.batch_size, args.workers)
    classes = train_ds.classes
    print("Classes:", classes)

    counts = np.bincount(train_ds.targets, minlength=len(classes))
    weights = len(train_ds) / (len(classes) * counts)
    criterion = nn.CrossEntropyLoss(weight=torch.tensor(weights, dtype=torch.float32).to(device))

    model = build_model(len(classes), pretrained=True).to(device)
    scaler = torch.amp.GradScaler("cuda", enabled=device.type == "cuda")

    ARTIFACTS.mkdir(parents=True, exist_ok=True)
    ckpt_path = ARTIFACTS / f"{args.name}.pt"
    history, best_f1, best_epoch, bad = [], -1.0, 0, 0
    start = time.time()

    def log_and_save(stage, epoch, tr, va):
        nonlocal best_f1, best_epoch, bad
        row = {"stage": stage, "epoch": epoch,
               "train_loss": tr[0], "train_acc": tr[1],
               "val_loss": va[0], "val_acc": va[1], "val_macro_f1": va[2]}
        history.append(row)
        print(f"[{stage}] epoch {epoch}: train_loss={tr[0]:.4f} val_loss={va[0]:.4f} "
              f"val_acc={va[1]:.4f} val_f1={va[2]:.4f}")
        if va[2] > best_f1:
            best_f1, best_epoch, bad = va[2], len(history), 0
            torch.save({
                "model_state": model.state_dict(), "classes": classes,
                "img_size": IMG_SIZE, "mean": MEAN, "std": STD,
                "val_acc": va[1], "val_macro_f1": va[2], "epoch": len(history),
            }, ckpt_path)
        else:
            bad += 1

    # Stage 1: head only
    for p in model.features.parameters():
        p.requires_grad = False
    opt = torch.optim.AdamW(model.classifier.parameters(), lr=1e-3, weight_decay=1e-4)
    for ep in range(1, args.epochs_head + 1):
        tr = run_epoch(model, train_loader, criterion, device, opt, scaler, args.max_batches)
        va = run_epoch(model, val_loader, criterion, device, max_batches=args.max_batches)
        log_and_save("head", ep, tr, va)

    # Stage 2: fine-tune everything
    for p in model.features.parameters():
        p.requires_grad = True
    opt = torch.optim.AdamW([
        {"params": model.features.parameters(), "lr": 1e-4},
        {"params": model.classifier.parameters(), "lr": 5e-4},
    ], weight_decay=1e-4)
    sched = torch.optim.lr_scheduler.CosineAnnealingLR(opt, T_max=max(args.epochs_ft, 1))
    bad = 0
    for ep in range(1, args.epochs_ft + 1):
        tr = run_epoch(model, train_loader, criterion, device, opt, scaler, args.max_batches)
        va = run_epoch(model, val_loader, criterion, device, max_batches=args.max_batches)
        sched.step()
        log_and_save("finetune", ep, tr, va)
        if bad >= args.patience:
            print("Early stopping.")
            break

    elapsed = time.time() - start
    peak = torch.cuda.max_memory_allocated() / 1e9 if device.type == "cuda" else 0
    summary = {"best_epoch": best_epoch, "best_val_macro_f1": best_f1,
               "seconds": round(elapsed), "peak_gpu_gb": round(peak, 2),
               "class_weights": weights.tolist(), "history": history}
    (ARTIFACTS / f"{args.name}_history.json").write_text(json.dumps(summary, indent=2))
    print(f"Done in {elapsed/60:.1f} min. Best epoch {best_epoch}, val macro-F1 {best_f1:.4f}, "
          f"peak GPU {peak:.2f} GB. Saved {ckpt_path}")


if __name__ == "__main__":
    main()
