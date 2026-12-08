# SwiftParcel — Final Submission Audit

## Project and stack

SwiftParcel is a courier booking and tracking app. The React/Vite frontend uses an Express/Node API, MongoDB through Mongoose, JWT authentication, bcrypt password hashing, `node-cache`, and Node's built-in EventEmitter.

## Implemented features

- Customer registration/login, password hashing, JWT session verification, and customer/agent role checks.
- Parcel booking with server-calculated charge, customer parcel list/cancellation, public tracking, and agent parcel/status management.
- Customer, Hub, and Parcel schemas; parcel references, status constraints, timestamps, and customer/status/date compound index.
- React API integration, loading/error states, protected routes, and `React.lazy()` routes under `Suspense`.
- 60-second cache with HIT/MISS metadata and measured `timingMs`. Customer keys include customer ID. Booking, cancellation, status updates, and hub changes invalidate relevant entries.
- `parcelBooked` is emitted after the response `finish` event. The listener catches and logs processing errors.

## API endpoints

| Method | Endpoint | Access |
|---|---|---|
| GET | `/api/v1/health` | Public |
| POST | `/api/v1/auth/register`, `/api/v1/auth/login` | Public |
| GET | `/api/v1/auth/me` | Authenticated |
| GET / PATCH | `/api/v1/hubs`, `/api/v1/hubs/:id` | Public read / agent update |
| POST | `/api/v1/parcels` | Customer |
| GET | `/api/v1/parcels/my` | Customer |
| GET | `/api/v1/parcels` | Agent |
| GET | `/api/v1/parcels/track/:trackingId` | Public |
| PATCH | `/api/v1/parcels/:id/cancel` | Parcel owner |
| PATCH | `/api/v1/parcels/:id/status` | Agent |

## Data and security

- **Customer:** name, unique email, password (excluded by default), phone, role, timestamps.
- **Hub:** unique code, name, city/state/address, active flag, timestamps.
- **Parcel:** tracking ID, customer and hub references, recipient/address, weight, service, charge, status, timestamps.
- Passwords use bcrypt; JWTs are checked by auth middleware; route middleware enforces customer/agent access. Public registration only creates customers.
- `.env` files are ignored and are not tracked. Documented variable names are `PORT`, `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `NODE_ENV`, and `VITE_API_BASE_URL`.

## Verification

- Backend: `cd backend && npm test` — **30 passed, 0 failed**. API tests use a local HTTP server with mocked Mongoose models; database/schema tests use mocks/isolated model validation.
- Frontend: `cd frontend && npm test` — **8 passed, 0 failed**. API integration tests run against the local Express app with mocked models.
- Frontend build: `cd frontend && npm run build` — **passed** (Vite transformed 126 modules).
- Cache tests use in-memory `node-cache`; short-TTL expiry is tested with a separate 20 ms cache instance.
- The read-only Atlas check was attempted. It could not connect because Atlas reports the current IP is not on the cluster allow-list. No database writes were made.
- Browser/UI automation was unavailable; no browser screenshots were captured. The `screenshots/` directory contains no files.

## Exam-paper checklist

No original PDF, DOCX, or exam-question file was found in the workspace. Paper-specific compliance is therefore **NOT TESTED**; requirements have not been inferred. The implementation audit covers the stated M0–M5 project features.

## Known limitations and manual evidence checklist

- Atlas network access must be configured for the practical computer before a live demo. The backend intentionally exits if it cannot connect to MongoDB.
- Browser appearance was not visually verified. Capture real screenshots during the practical if required: landing page, registration/login, dashboard, booking, My Parcels, tracking, agent panel, backend test terminal, and frontend build terminal.
- Agent accounts are not provisioned by public registration. Use an already provisioned agent account for the status-update demo.

## Practical commands

```powershell
cd backend
npm install
npm run dev
```

In another terminal:

```powershell
cd frontend
npm install
npm run dev
```

For verification:

```powershell
cd backend
npm test
cd ..\frontend
npm test
npm run build
```

See [`VIVA_PREPARATION.md`](VIVA_PREPARATION.md) for the 3–5 minute demo sequence and viva notes.
