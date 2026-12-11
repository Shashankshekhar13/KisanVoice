# KisanVoice Testing Guide

## 1. Express + MongoDB Backend (`server/`)

### Tools
- **Vitest**: Test runner (`server/vitest.config.ts`)
- **Supertest**: HTTP assertions against the Express app
- **mongodb-memory-server**: Isolated in-memory MongoDB instance per test run

### Commands
Run from `server/`:

```bash
npm run seed
npm run typecheck
npm run build
npm test
```

### Phase 1 Test Coverage (`server/tests/auth.test.ts`)
- `GET /api/v1/health` database connectivity check
- `POST /api/v1/auth/register` success, email normalization, `passwordHash` omission
- Duplicate email rejection (`409`)
- Invalid email & weak password validation (`400`)
- `POST /api/v1/auth/login` success & wrong password (`401`)
- `GET /api/v1/auth/me` missing auth, invalid token, expired token, valid profile retrieval
- `POST /api/v1/auth/logout` token revocation & subsequent `401` on `/me`

### Phase 2 (Part 1) Test Coverage (`server/tests/farmWorkflow.test.ts`)
- Idempotent `seedCrops()` run twice without duplicates (9 AI-supported crops + `wheat` non-AI)
- `GET /api/v1/crops` and `?aiSupported=true|false` filtering
- Complete farmer workflow: create farm, add two named plots, plant two different crops (`tomato` and `wheat`), complete a crop cycle, start the next season (`potato`) on the same plot, verify both seasons remain visible
- Farm editing, farm archival (hidden from default list, shown with `?includeArchived=true`, blocks new plots/cycles), and full history retrieval after archival
- Harvest date before sowing date rejection and invalid `cropId` rejection
- Cross-account ownership isolation (second farmer denied access to farm, plots, cycles, archive, and history)

---

## 2. Python AI Microservice (`backend/`)

Run from the repository root (`D:\KisanVoice`):

```bash
.\backend\venv\Scripts\pytest.exe -v
```

---

## 3. Frontend (`frontend/`)

Run from `frontend/`:

```bash
npm run build
npm run lint
```
