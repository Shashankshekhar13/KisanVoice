# KisanVoice

**Bilingual (Hindi & English) Voice and Leaf-Vision Crop Advisor**

KisanVoice helps farmers and agricultural extension workers screen crop leaf issues through voice, text, and leaf photographs. It pairs an EfficientNet-B0 leaf classifier and Grad-CAM visual explanations with a structured bilingual knowledge base and 4-day local weather awareness.

---

## Features

- **Bilingual Voice & Text Assistant**
  - Supports **English**, **Hindi (Devanagari)**, and **Hinglish** symptom queries.
  - Browser-based voice input and spoken replies (Web Speech API).
  - Works out of the box using the local knowledge base (`knowledge_base/`), with optional LLM phrasing via Gemini or Groq when configured.
- **Multi-Crop Leaf Screening + Grad-CAM**
  - Screens **9 crops across 33 leaf conditions** with **Auto-detect** or manual crop selection.
  - Applies confidence (`0.60`), top-2 margin (`0.15`), and cross-crop mismatch checks to avoid misleading predictions on unclear or unsupported photos.
  - Generates **Grad-CAM heatmaps** highlighting the leaf region driving the prediction.
- **Standalone Weather & Scan History**
  - Dedicated Weather page powered by **Open-Meteo** geocoding and 4-day forecasts.
  - Highlights weather-related crop risks (wet/humid fungal risk or hot/dry stress) and stores local scan history by place profile (without storing uploaded photos).

---

## Supported Crops

| Crop | Hindi | Classes |
| :--- | :--- | :---: |
| **Tomato** | टमाटर | 10 |
| **Apple** | सेब | 4 |
| **Grape** | अंगूर | 4 |
| **Maize (Corn)** | मक्का | 4 |
| **Potato** | आलू | 3 |
| **Bell Pepper** | शिमला मिर्च | 2 |
| **Cherry** | चेरी | 2 |
| **Peach** | आड़ू | 2 |
| **Strawberry** | स्ट्रॉबेरी | 2 |

> Single-class / healthy-only PlantVillage crops (Blueberry, Orange, Raspberry, Soybean, Squash) are intentionally held back until multi-class disease data is available.

---

## Tech Stack

- **Backend**: Python 3.11, FastAPI, Pydantic, PyTorch, torchvision (EfficientNet-B0), NumPy, Pillow, httpx
- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4
- **Weather & Geocoding**: Open-Meteo API
- **Testing**: pytest, TypeScript (`tsc -b`), ESLint

---

## Project Structure

```text
KisanVoice/
├── backend/
│   ├── app/                  # FastAPI routes, schemas, config, and services
│   ├── ml/
│   │   ├── artifacts/        # Trained EfficientNet-B0 checkpoint & evaluation metrics
│   │   ├── inference/        # Predictor and Grad-CAM implementation
│   │   └── scripts/          # Dataset preparation, training, and evaluation scripts
│   └── requirements.txt
├── frontend/
│   ├── public/               # Static images and icons
│   └── src/
│       ├── components/       # Assistant UI, Grad-CAM viewer, Weather card, etc.
│       ├── data/             # Supported crop definitions (EN + HI)
│       ├── hooks/            # Speech recognition and profile hooks
│       ├── pages/            # Home, Assistant, and Weather pages
│       └── services/         # API client and browser TTS helpers
├── knowledge_base/           # Structured disease guidance (EN + HI) & source metadata
├── docs/                     # DATA_SOURCES.md and ML_PIPELINE.md
├── tests/                    # Backend API, vision, knowledge, profile, and weather tests
├── .env.example
└── README.md
```

---

## Getting Started

### 1. Environment (Optional)

KisanVoice runs completely on the local knowledge base without any external LLM keys. To enable optional LLM response phrasing, copy `.env.example` to `.env` and fill in your provider details:

```bash
cp .env.example .env
```

### 2. Backend Setup

```bash
cd backend
python -m venv venv

# Windows
.\venv\Scripts\activate
# macOS / Linux
# source venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### 3. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Verification & Tests

Run the backend test suite from the repository root:

```bash
# Windows
.\backend\venv\Scripts\pytest.exe -v
```

Build and lint the frontend:

```bash
cd frontend
npm run build
npm run lint
```

---

## Documentation & Advisory Notice

- See [docs/DATA_SOURCES.md](docs/DATA_SOURCES.md) for dataset and agricultural extension references.
- See [docs/ML_PIPELINE.md](docs/ML_PIPELINE.md) for model training and evaluation details.
- KisanVoice provides decision-support guidance only. Always verify with your local agriculture officer or Krishi Vigyan Kendra (KVK) before applying treatments (India Kisan Helpline: `1800-180-1551`).
