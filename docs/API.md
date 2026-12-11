# KisanVoice v2.0 API Documentation

Base URL (local development): `http://localhost:5000/api/v1`

## Response Envelope

All responses follow a consistent JSON structure:

```json
{
  "success": true,
  "message": "Human-readable status message",
  "data": {},
  "error": null
}
```

On error:

```json
{
  "success": false,
  "message": "Human-readable error message",
  "data": null,
  "error": {
    "code": "ERROR_CODE",
    "details": []
  }
}
```

---

## Health

### `GET /api/v1/health`
- **Auth**: Public
- **200 OK**:
```json
{
  "success": true,
  "message": "KisanVoice API is healthy",
  "data": {
    "status": "ok",
    "service": "kisanvoice-server",
    "database": "connected",
    "timestamp": "2026-12-10T19:50:00.000Z"
  },
  "error": null
}
```

---

## Authentication

### `POST /api/v1/auth/register`
- **Auth**: Public (rate-limited)
- **Body**:
```json
{
  "fullName": "Ramesh Patil",
  "email": "ramesh@example.com",
  "password": "FarmerPass123",
  "preferredLanguage": "hi",
  "village": "Baramati",
  "district": "Pune",
  "state": "Maharashtra"
}
```
  - `preferredLanguage`: `"en"` | `"hi"` (defaults to `"en"`).
  - `village`, `district`, `state`: optional.
  - `password`: minimum 8 characters, must contain at least one letter and one number.
- **201 Created**: Returns `{ user, token, expiresAt }`.
- **400 Bad Request**: `VALIDATION_ERROR`.
- **409 Conflict**: `EMAIL_ALREADY_EXISTS`.

### `POST /api/v1/auth/login`
- **Auth**: Public (rate-limited)
- **Body**:
```json
{
  "email": "ramesh@example.com",
  "password": "FarmerPass123"
}
```
- **200 OK**: Returns `{ user, token, expiresAt }`.
- **401 Unauthorized**: `INVALID_CREDENTIALS`.

### `GET /api/v1/auth/me`
- **Auth**: `Authorization: Bearer <token>`
- **200 OK**: Returns `{ user }`.
- **401 Unauthorized**: `AUTH_REQUIRED`, `INVALID_TOKEN`, `TOKEN_EXPIRED`, or `TOKEN_REVOKED`.

### `POST /api/v1/auth/logout`
- **Auth**: `Authorization: Bearer <token>`
- **200 OK**: Revokes the current JWT (`jti`) and returns `{ loggedOut: true }`.
- **401 Unauthorized**: `AUTH_REQUIRED`, `INVALID_TOKEN`, `TOKEN_EXPIRED`, or `TOKEN_REVOKED`.

---

## Crops (Master Collection)

Seeded explicitly via `npm run seed` in `server/`. Includes the 9 AI leaf-screening crops (`aiSupported: true`, `modelIdentifier: "efficientnet_b0_multicrop"`) and `wheat` (`aiSupported: false`, `modelIdentifier: null`).

### `GET /api/v1/crops`
- **Auth**: Public
- **Query**: Optional `?aiSupported=true` or `?aiSupported=false`
- **200 OK**: Returns `{ crops }`.

### `GET /api/v1/crops/:cropId`
- **Auth**: Public
- **200 OK**: Returns `{ crop }`.
- **404 Not Found**: `CROP_NOT_FOUND`.

---

## Farms, Plots & Crop Cycles

All farm, plot, and crop-cycle endpoints require `Authorization: Bearer <token>`. Ownership is strictly derived from the authenticated user (`404` is returned if a resource does not exist or belongs to another account).

### `GET /api/v1/farms`
- **Query**: Optional `?includeArchived=true` (default returns active farms only)
- **200 OK**: Returns `{ farms }`.

### `POST /api/v1/farms`
- **Body**:
```json
{
  "name": "Green Valley Farm",
  "location": { "place": "Baramati", "district": "Pune", "state": "Maharashtra" },
  "totalAreaAcres": 5,
  "soilType": "black",
  "irrigationType": "drip"
}
```
- **201 Created**: Returns `{ farm }`.

### `GET /api/v1/farms/:farmId`
- **200 OK**: Returns `{ farm, plots }`.

### `PATCH /api/v1/farms/:farmId`
- **Body**: Any subset of farm fields (`name`, `location`, `totalAreaAcres`, `soilType`, `irrigationType`, `notes`).
- **200 OK**: Returns `{ farm }`.

### `POST /api/v1/farms/:farmId/archive`
- **200 OK**: Marks the farm `isArchived: true` with `archivedAt`, preserving historical plots and crop cycles. Adding new plots or cycles to an archived farm returns `400` (`FARM_ARCHIVED`).

### `GET /api/v1/farms/:farmId/history`
- **200 OK**: Returns `{ farm, plots, cycles }` (works for both active and archived farms; cycles sorted newest `sowingDate` first).

### `POST /api/v1/farms/:farmId/plots`
- **Body**: `{ "name": "North Plot", "areaAcres": 2.5, "notes": "..." }`
- **201 Created**: Returns `{ plot }`.

### `GET /api/v1/farms/:farmId/plots`
- **200 OK**: Returns `{ plots }`.

### `GET /api/v1/plots/:plotId`
- **200 OK**: Returns `{ plot }`.

### `PATCH /api/v1/plots/:plotId`
- **200 OK**: Returns `{ plot }`.

### `POST /api/v1/plots/:plotId/cycles`
- **Body**:
```json
{
  "cropId": "tomato",
  "variety": "Pusa Ruby",
  "season": "kharif",
  "sowingDate": "2026-06-15",
  "expectedHarvestDate": "2026-09-20"
}
```
- **Validation**: `cropId` must exist in `crops`; `expectedHarvestDate` and `actualHarvestDate` cannot be before `sowingDate`.
- **201 Created**: Returns `{ cycle }`.

### `GET /api/v1/plots/:plotId/cycles`
- **200 OK**: Returns `{ cycles }` across all seasons (newest `sowingDate` first).

### `PATCH /api/v1/cycles/:cycleId`
- **200 OK**: Returns `{ cycle }`. Validates harvest dates against effective `sowingDate`.

### `POST /api/v1/cycles/:cycleId/complete`
- **Body**: Optional `{ "actualHarvestDate": "2026-09-25", "notes": "Good yield" }`.
- **200 OK**: Marks cycle `status: "completed"` and preserves it in plot and farm history.
