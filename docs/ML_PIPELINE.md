# KisanVoice ML Pipeline

## Evaluation results

Evaluated once on the untouched leakage-aware test split (`2,728` images across 10 tomato classes, `backend/ml/data/processed/test`) using `backend/ml/artifacts/efficientnet_b0_tomato.pt` (`backend/ml/scripts/evaluate.py`).

### Overall Test Metrics

| Metric | Value |
|---|---:|
| Test images | 2,728 |
| Accuracy | 0.9985 |
| Top-3 accuracy | 1.0000 |
| Macro precision | 0.9985 |
| Macro recall | 0.9986 |
| Macro F1 | 0.9985 |
| Expected Calibration Error (ECE) | 0.0035 |

### Per-Class Metrics

| Class | Precision | Recall | F1 | Support |
|---|---:|---:|---:|---:|
| `Tomato___Bacterial_spot` | 0.997 | 1.000 | 0.998 | 320 |
| `Tomato___Early_blight` | 1.000 | 1.000 | 1.000 | 150 |
| `Tomato___Late_blight` | 1.000 | 0.997 | 0.998 | 287 |
| `Tomato___Leaf_Mold` | 1.000 | 1.000 | 1.000 | 143 |
| `Tomato___Septoria_leaf_spot` | 1.000 | 1.000 | 1.000 | 266 |
| `Tomato___Spider_mites Two-spotted_spider_mite` | 0.992 | 1.000 | 0.996 | 252 |
| `Tomato___Target_Spot` | 1.000 | 0.991 | 0.995 | 211 |
| `Tomato___Tomato_Yellow_Leaf_Curl_Virus` | 1.000 | 0.999 | 0.999 | 804 |
| `Tomato___Tomato_mosaic_virus` | 1.000 | 1.000 | 1.000 | 56 |
| `Tomato___healthy` | 0.996 | 1.000 | 0.998 | 239 |

### Weakest Classes & Top Confusions

- **Weakest classes (by F1)**:
  1. `Tomato___Target_Spot` (F1 = 0.995)
  2. `Tomato___Spider_mites Two-spotted_spider_mite` (F1 = 0.996)
  3. `Tomato___Bacterial_spot`, `Tomato___Late_blight`, and `Tomato___healthy` (tied at F1 = 0.998)
- **Top confusions** (4 misclassifications total out of 2,728):
  - `Tomato___Target_Spot` predicted as `Tomato___Spider_mites Two-spotted_spider_mite` (2)
  - `Tomato___Tomato_Yellow_Leaf_Curl_Virus` predicted as `Tomato___Bacterial_spot` (1)
  - `Tomato___Late_blight` predicted as `Tomato___healthy` (1)

### Limitations

- **Lab-controlled dataset**: PlantVillage images are mostly detached single leaves photographed against uniform, lab-controlled backgrounds under consistent lighting. Real-world field photos with cluttered backgrounds, varying lighting, occlusion, or non-tomato plants/objects can degrade accuracy and calibration.
