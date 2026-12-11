# KisanVoice v2.0 Architecture

## Overview

KisanVoice v2.0 separates the application into three focused layers so the core farm-management platform remains fast, reliable, and independent of machine-learning cold starts:

1. **Frontend (`frontend/`)** — React 19 + TypeScript + Vite + Tailwind CSS v4 SPA (unchanged in Phase 1).
2. **Primary Application Backend (`server/`)** — Node.js + Express.js + TypeScript + Mongoose (MongoDB).
3. **AI Microservice (`backend/`)** — Existing Python FastAPI + PyTorch EfficientNet-B0 + Grad-CAM + TF-IDF knowledge retriever (unchanged in Phase 1).

## Phase 1 Foundation (`server/`)

```text
server/
├── src/
│   ├── config/
│   │   ├── env.ts          # Zod-validated environment configuration
│   │   └── db.ts           # Mongoose connection & disconnect helpers
│   ├── middleware/
│   │   ├── auth.ts         # Bearer JWT verification + RevokedToken check
│   │   ├── errorHandler.ts # Centralized error & 404 handling
│   │   ├── rateLimit.ts    # express-rate-limit for auth endpoints
│   │   └── validate.ts     # Zod request body validation
│   ├── models/
│   │   ├── User.ts         # Farmer account schema (normalized unique email)
│   │   └── RevokedToken.ts # JWT jti blacklist with MongoDB TTL cleanup
│   ├── routes/
│   │   ├── auth.routes.ts  # /register, /login, /me, /logout
│   │   └── health.routes.ts# /health
│   ├── utils/
│   │   ├── apiResponse.ts  # Consistent { success, message, data, error } envelope
│   │   └── jwt.ts          # JWT signing & verification with jti
│   ├── validators/
│   │   └── auth.validator.ts
│   ├── app.ts              # Express app setup (Helmet, CORS, Morgan, routes)
│   └── server.ts           # MongoDB connection, HTTP listener, graceful shutdown
└── tests/
    └── auth.test.ts        # Vitest + Supertest + mongodb-memory-server suite
```

## Security & Reliability Design

- **Password Hashing**: `bcryptjs` (12 salt rounds), `passwordHash` has `select: false` on Mongoose and is never serialized in API responses.
- **JWT + Logout**: Tokens carry a unique `jti` claim. `POST /api/v1/auth/logout` stores the `jti` in `RevokedToken` with a MongoDB TTL index on `expiresAt` so revoked tokens are rejected immediately and cleaned up automatically after expiry.
- **Rate Limiting & Headers**: `helmet` sets security headers, `cors` restricts origins via `CORS_ORIGINS`, and `express-rate-limit` protects `/api/v1/auth/*`.
- **Graceful Shutdown**: `SIGINT` and `SIGTERM` close the HTTP server and disconnect Mongoose cleanly.
