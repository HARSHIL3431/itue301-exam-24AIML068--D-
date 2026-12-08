# SwiftParcel — Milestone 4 Report

**Milestone:** Frontend–Backend Integration, `React.lazy()`, `Suspense` & Performance Evidence

## 1. Implemented Integration Features

- **API Client & Error Handling (`frontend/src/services/api.js`, `frontend/src/utils/apiError.js`):**
  - Axios instance configured with `VITE_API_BASE_URL`, `timeout: 10000`, Bearer JWT request interceptor, and 401 session-expiry interceptor (skips `/auth/login` and `/auth/register`).
  - Centralized `getApiErrorMessage()` maps HTTP `400`, `401`, `403`, `404`, `409`, `500`, `ECONNABORTED` timeouts, and offline network errors without exposing stack traces.
- **Authentication & Session Restore (`frontend/src/context/AuthContext.jsx`):**
  - Connected `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, and `GET /api/v1/auth/me` (verifies stored tokens on mount).
- **Hubs, Booking, Tracking & Agent Operations:**
  - `BookParcel.jsx` fetches active hubs from `GET /api/v1/hubs`, handles empty hub lists, submits to `POST /api/v1/parcels`, displays server-calculated charge & tracking ID, and links to `/track` and `/my-parcels`.
  - `MyParcels.jsx` integrates `GET /api/v1/parcels/my` with status filters and inline confirmation for `PATCH /api/v1/parcels/:id/cancel`.
  - `TrackParcel.jsx` integrates `GET /api/v1/parcels/track/:trackingId`.
  - `AgentPanel.jsx` integrates `GET /api/v1/parcels` and `PATCH /api/v1/parcels/:id/status`.
- **Code Splitting (`frontend/src/App.jsx`, `frontend/src/components/common/ErrorBoundary.jsx`):**
  - Kept `Home` eager for immediate landing render; lazy-loaded `Login`, `Register`, `Dashboard`, `BookParcel`, `MyParcels`, `TrackParcel`, `AgentPanel`, and `NotFound` via `React.lazy()` wrapped in `<ErrorBoundary>` and `<Suspense fallback={<LoadingSpinner label="Loading page..." />}>`.

## 2. Production Bundle Size Comparison (`npm run build`)

| Metric | Before lazy loading | After lazy loading |
|---|---:|---:|
| Initial JS entry chunk | 278.16 kB | 256.25 kB |
| Total JS output | 278.16 kB | 283.95 kB |
| Initial gzip size | 91.83 kB | 86.89 kB |
| Number of JS chunks | 1 | 16 |

### Generated JS Chunks (After Lazy Loading)
- `dist/assets/index-BVl3-kOh.js`: `256.25 kB` (gzip `86.89 kB`)
- `dist/assets/BookParcel-CWReWgKR.js`: `5.96 kB` (gzip `2.35 kB`)
- `dist/assets/AgentPanel-FjIDFqBt.js`: `4.14 kB` (gzip `1.62 kB`)
- `dist/assets/TrackParcel-NaoBvlqW.js`: `2.89 kB` (gzip `1.23 kB`)
- `dist/assets/MyParcels-Cyh6fx4v.js`: `2.58 kB` (gzip `1.19 kB`)
- `dist/assets/Register-pM4cqEjb.js`: `2.47 kB` (gzip `1.17 kB`)
- `dist/assets/Dashboard-D4O7OvMt.js`: `2.29 kB` (gzip `1.02 kB`)
- `dist/assets/Login-BE6HIrBZ.js`: `1.98 kB` (gzip `1.06 kB`)
- `dist/assets/ParcelCard-mKRGh76R.js`: `1.49 kB` (gzip `0.70 kB`)
- `dist/assets/ErrorMessage-CdnKOYAw.js`: `0.94 kB` (gzip `0.58 kB`)
- `dist/assets/DashboardLayout-C6q6qphS.js`: `0.82 kB` (gzip `0.35 kB`)
- `dist/assets/pricing-DeNZwEXn.js`: `0.52 kB` (gzip `0.35 kB`)
- `dist/assets/Input-kfBedvUQ.js`: `0.48 kB` (gzip `0.31 kB`)
- `dist/assets/NotFound-BlpcF3d4.js`: `0.47 kB` (gzip `0.33 kB`)
- `dist/assets/EmptyState-CiPpme5N.js`: `0.34 kB` (gzip `0.24 kB`)
- `dist/assets/StatusBadge-t4FGLT3b.js`: `0.33 kB` (gzip `0.24 kB`)

**Why Initial Entry Size Differs from Total JS Output:**  
Lazy loading splits non-initial route pages out of `index-*.js`, reducing the initial entry JS payload from `278.16 kB` (`91.83 kB` gzip) to `256.25 kB` (`86.89 kB` gzip)—saving `21.91 kB` (`4.94 kB` gzip) on first load. Meanwhile, total JS across all 16 generated chunks rises slightly to `283.95 kB` (`+5.79 kB`) due to Vite/Rollup chunk metadata and shared component boundary modules.

## 3. Verification & Known Limitations

- **Frontend Unit & Axios-Express Integration Tests (`cd frontend && npm test`):** 8/8 passed (4 utility unit tests + 4 integration tests executing real HTTP requests through Axios services against the Express server with mocked Mongoose models).
- **Backend Regression Tests (`cd backend && npm test`):** 25/25 passed.
- **Vite Preview Chunk Verification:** `http://127.0.0.1:4173/` and `/assets/AgentPanel-FjIDFqBt.js` both returned HTTP `200` (`4136` bytes).
- **Live MongoDB Atlas Status:** `npm run seed` connected to `ac-xyulidc-shard-00-01.bqqewhn.mongodb.net/test` and failed on query execution with `tlsv1 alert internal error: SSL alert number 80` (Atlas IP Access List / TLS handshake rejection).
- **Browser Automation Status:** Unavailable in this environment because Chrome remote debugging (`DevToolsActivePort`) was not active; browser DevTools Network screenshots were therefore not captured.
