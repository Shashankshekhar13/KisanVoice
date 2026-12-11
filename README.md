<div align="center">

# KisanVoice

**Bilingual (Hindi & English) Voice and Leaf-Vision Crop Advisor**

[![Live Demo](https://img.shields.io/badge/Live_Demo-kisan--voice--agke.vercel.app-1B4332?style=for-the-badge&logo=vercel&logoColor=BEF264)](https://kisan-voice-agke.vercel.app)

[![Python](https://img.shields.io/badge/Python-3.11-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![PyTorch](https://img.shields.io/badge/PyTorch-EE4C2C?style=for-the-badge&logo=pytorch&logoColor=white)](https://pytorch.org/)
[![React](https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)

KisanVoice lets you speak in Hindi or English, let the model auto-detect your crop (or pick it yourself), send a leaf photo, and get the most likely problem with a Grad-CAM heatmap, simple next steps, and 4-day local weather awareness.

</div>

---

## The Problem

Many farmers cannot easily describe a crop problem in writing, and the nearest agriculture expert can be far away. Waiting or guessing can mean lost yield or unnecessary spraying.

## Solution

KisanVoice lets a farmer speak in their own language (Hindi, Hinglish, or English), keep crop detection on **Auto** (or select a crop manually), and send a leaf photo. An **EfficientNet-B0** model suggests the most likely problems, a **Grad-CAM** heatmap shows where it looked, and practical guidance from linked university extension sources is read aloud in Hindi or English—alongside a dedicated **4-day local weather & scan history** page. It works with **no API keys**, and says **"Not sure"** instead of guessing when a photo is unclear.

---

## Screenshots

### Landing Page
![KisanVoice Landing Hero](docs/screenshots/hero-landing.jpg)

### Built for Farmers, FPOs & KVKs
![KisanVoice Who It's For](docs/screenshots/who-its-for.jpg)

### Voice & Leaf Assistant (with Auto-Detect Crop)
![KisanVoice Assistant UI](docs/screenshots/assistant-ui.jpg)

### My Farms — Farm List & Archive (v2.0)
![KisanVoice My Farms List](docs/screenshots/my-farms-list.jpg)

### My Farms — Active Crop Cycle & AI Screening Badge (v2.0)
![KisanVoice Active Crop Cycle](docs/screenshots/my-farms-active-cycle.jpg)

### My Farms — Completed Season History (v2.0)
![KisanVoice Completed History](docs/screenshots/my-farms-completed-history.jpg)

---

## Key Features

- **Bilingual Voice & Text Assistant**
  - Supports **English**, **Hindi (Devanagari)**, and **Hinglish** symptom queries.
  - Browser-based voice input and spoken replies via the Web Speech API.
  - Works out of the box using the local knowledge base (`knowledge_base/`), with optional LLM phrasing via Gemini or Groq when configured.
- **Multi-Crop Leaf Screening + Grad-CAM**
  - Screens **9 crops across 33 leaf conditions** with **Auto-detect** or manual crop selection.
  - Applies confidence (`0.60`), top-2 margin (`0.15`), and cross-crop mismatch checks to avoid misleading predictions on unclear or unsupported photos.
  - Generates **Grad-CAM heatmaps** highlighting the exact leaf region driving the prediction.
- **Standalone Weather & Scan History**
  - Dedicated Weather page powered by **Open-Meteo** geocoding and 4-day forecasts.
  - Highlights weather-related crop risks (wet/humid fungal risk or hot/dry stress) and stores local scan history by place profile (without storing uploaded photos).

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | ![React](https://img.shields.io/badge/React_19-20232A?style=flat-square&logo=react&logoColor=61DAFB) ![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white) ![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white) ![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white) |
| **Backend** | ![Python](https://img.shields.io/badge/Python_3.11-3776AB?style=flat-square&logo=python&logoColor=white) ![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white) ![Pydantic](https://img.shields.io/badge/Pydantic-E92063?style=flat-square&logo=pydantic&logoColor=white) ![Uvicorn](https://img.shields.io/badge/Uvicorn-499848?style=flat-square) |
| **ML & Vision** | ![PyTorch](https://img.shields.io/badge/PyTorch-EE4C2C?style=flat-square&logo=pytorch&logoColor=white) ![torchvision](https://img.shields.io/badge/EfficientNet--B0-EE4C2C?style=flat-square) ![NumPy](https://img.shields.io/badge/NumPy-013243?style=flat-square&logo=numpy&logoColor=white) ![Pillow](https://img.shields.io/badge/Pillow-3776AB?style=flat-square) |
| **Weather & Testing** | ![Open-Meteo](https://img.shields.io/badge/Open--Meteo_API-F59E0B?style=flat-square) ![pytest](https://img.shields.io/badge/pytest-0A9EDC?style=flat-square&logo=pytest&logoColor=white) ![ESLint](https://img.shields.io/badge/ESLint-4B32C3?style=flat-square&logo=eslint&logoColor=white) |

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

## Project Structure

```text
KisanVoice/
├── frontend/
│   ├── public/               # Static images and icons
│   ├── src/
│   │   ├── components/       # Assistant UI, Grad-CAM viewer, Weather card, etc.
│   │   ├── data/             # Supported crop definitions (EN + HI)
│   │   ├── hooks/            # Speech recognition and profile hooks
│   │   ├── pages/            # Home, Assistant, Weather, and My Farms pages
│   │   ├── services/         # FastAPI client (api.ts), Express client (farmApi.ts), TTS
│   │   └── types/            # Shared TypeScript interfaces
│   └── vite.config.ts        # Proxies v2 farm/auth routes to :5000, AI/weather to :8000
├── server/                   # v2.0 Node.js + Express + TypeScript + MongoDB backend
│   ├── src/
│   │   ├── config/           # Env validation (Zod) and Mongoose DB connection
│   │   ├── middleware/       # JWT auth, validation, rate limiting, error handling
│   │   ├── models/           # User, RevokedToken, Crop, Farm, Plot, CropCycle
│   │   ├── routes/           # Health, auth, crops, farms, plots, and cycles APIs
│   │   ├── seeds/            # Idempotent crop catalog seeder (npm run seed)
│   │   ├── utils/            # Consistent API response helpers and JWT utilities
│   │   ├── validators/       # Zod request schemas
│   │   ├── app.ts            # Express app setup
│   │   └── server.ts         # DB connect, listener, and graceful shutdown
│   └── tests/                # Vitest + Supertest + mongodb-memory-server tests
├── backend/                  # FastAPI AI microservice & ML pipeline
│   ├── app/                  # FastAPI routes, schemas, config, and services
│   ├── ml/
│   │   ├── artifacts/        # Trained EfficientNet-B0 checkpoint & evaluation metrics
│   │   ├── inference/        # Predictor and Grad-CAM implementation
│   │   └── scripts/          # Dataset preparation, training, and evaluation scripts
│   └── requirements.txt
├── knowledge_base/           # Structured disease guidance (EN + HI) & source metadata
├── docs/
│   ├── screenshots/          # Landing, Assistant, and My Farms screenshots
│   ├── ARCHITECTURE.md       # KisanVoice v2.0 architecture overview
│   ├── API.md                # Express REST API reference
│   ├── TESTING.md            # Testing guide and commands
│   ├── CODE0_USAGE.md        # Code0 development log
│   ├── DATA_SOURCES.md       # Dataset and agricultural extension references
│   └── ML_PIPELINE.md        # Model training and evaluation details
├── tests/                    # Python AI microservice pytest suite
├── .env.example
└── README.md
```

---

## Getting Started

### Quick Start with Docker (Recommended)

Start the full app (frontend + backend) on `http://localhost:3000` with one command—no `.env` file or API keys required:

```bash
docker compose up --build
```

Then open **`http://localhost:3000`** in your browser.

---

### Local Development Setup

#### 1. Environment (Optional)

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
- See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/API.md](docs/API.md), and [docs/TESTING.md](docs/TESTING.md) for the KisanVoice v2.0 Express + MongoDB backend.
- KisanVoice provides decision-support guidance only. Always verify with your local agriculture officer or Krishi Vigyan Kendra (KVK) before applying treatments (India Kisan Helpline: `1800-180-1551`).

---

## KisanVoice v2.0 Farm Management Server (`server/`)

A new **Node.js + Express + TypeScript + MongoDB (Mongoose)** server powers farmer authentication (JWT + `bcryptjs` + token revocation), the master crop catalog (`9` AI leaf-screening crops + `wheat` record-only), multiple farms (with archival), plots, and multi-season crop cycles.

```bash
cd server
cp .env.example .env   # set MONGO_URI and JWT_SECRET (min 32 chars)
npm install
npm run seed           # idempotent crop catalog seed
npm run dev            # starts on http://localhost:5000
```

Run server checks and automated tests (`Vitest` + `Supertest` + `mongodb-memory-server`):

```bash
cd server
npm run typecheck
npm run build
npm test
```

During local development, Vite proxies `/api/v1/auth`, `/api/v1/crops`, `/api/v1/farms`, `/api/v1/plots`, and `/api/v1/cycles` to `http://localhost:5000`, while keeping assistant, leaf screening, and weather routes on FastAPI (`http://localhost:8000`).

---

## KisanVoice 2.0 — Code0 Development Log

### 1. How a crop cycle is saved

**Task.** Trace a farmer’s planting record from the **Plant Crop** form to the history shown when the farm reopens.

**Code0’s finding.** The form in [Farms.tsx](frontend/src/pages/Farms.tsx) calls [farmApi.ts](frontend/src/services/farmApi.ts) to send `POST /api/v1/plots/:plotId/cycles`. The [Express route](server/src/routes/cycle.routes.ts) validates the request and checks that the farmer owns the plot before creating the cycle. Reopening the farm calls `GET /api/v1/farms/:farmId/history`, and the UI displays each cycle under its plot.

**Observed result.** After saving a Potato planting, the UI showed “Crop cycle saved” and listed Potato under South plot with the sowing date `2026-10-13`. Verification across a fresh login is pending.

### 2. How the logout test checks token revocation

**Task.** Determine whether a farmer’s existing token still grants profile access after logout.

**Code0’s finding.** In [auth.test.ts](server/tests/auth.test.ts), the logout test saves the registration token, uses it to log out, then sends that same token to `GET /api/v1/auth/me`. It checks the response with `expect(meAfterLogout.status).toBe(401)`. Reusing the token matters because a request with no token would also return 401.

**Verification.** The earlier test run reported all 12 authentication tests passing. A fresh run after this review is pending. From `server/`, run `npm test -- tests/auth.test.ts` and record the result.

### 3. Correcting acreage labels on My Farms

**Status.** Fixed in code and verified with build/lint. Live browser check of the updated Hindi and English labels is pending.

**Observed issue.** The English farm summary displayed “2 acres”, while each one-acre plot displayed “1 acres”.

**Fix applied.** Added a `formatArea(acres, hi)` helper in [Farms.tsx](frontend/src/pages/Farms.tsx) that renders `"1 acre"` when the value is `1` and `"acres"` for other values (including decimals), while preserving the Hindi wording (`"एकड़"`). Used it across farm cards, the farm header summary, and plot cards.

**Build verification.** `npm run build` (`tsc -b && vite build`) and `npx eslint src/pages/Farms.tsx` both passed with exit code `0`.

**Manual acceptance check.** Open the two-acre demo farm after refreshing (`F5`). Confirm that the farm summary reads “2 acres” and each one-acre plot reads “1 acre”. Switch to Hindi (`हिन्दी`) and verify both labels render with “एकड़”.
