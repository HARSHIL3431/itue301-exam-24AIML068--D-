# SwiftParcel — Courier Booking & Tracking System

**Course:** ITUE301 — Advanced Web Development Frameworks (Practical Examination, SET A)  
**Repository:** `https://github.com/HARSHIL3431/itue301-exam-24AIML068--D-.git`

## Overview

SwiftParcel is a full-stack Courier Booking & Tracking System built with the MERN stack (MongoDB Atlas, Express.js, React + Vite, Node.js). It demonstrates JWT authentication, role-based access control (`customer` and `agent`), Mongoose schemas with references and compound indexes, `node-cache` response caching, `EventEmitter`-based asynchronous notifications, and `React.lazy()` code splitting.

## Tech Stack

- **Frontend:** React, Vite, React Router, Axios
- **Backend:** Node.js, Express.js
- **Database:** MongoDB Atlas with Mongoose ODM
- **Authentication:** JSON Web Tokens (`jsonwebtoken`) + `bcryptjs`
- **Caching:** `node-cache` (60s TTL)
- **Background Processing:** Node.js `EventEmitter`

## Project Structure

```
.
├── frontend/          # React + Vite client application
├── backend/           # Express.js REST API server
├── screenshots/       # Examination evidence screenshots
├── reports/           # Practical examination report
├── .gitignore
└── README.md
```

## Setup Instructions

### 1. Backend Setup

```bash
cd backend
cp .env.example .env
# Update .env with your MongoDB Atlas URI and JWT secret
npm install
npm run seed   # Seeds 3 default hubs into MongoDB Atlas (idempotent)
npm test       # Runs isolated database and schema tests
npm run dev
```

### 2. Frontend Setup

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

### Environment Variables

Set these in local, ignored environment files; never commit their values:

- Backend `backend/.env`: `PORT`, `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `NODE_ENV`.
- Frontend `frontend/.env`: `VITE_API_BASE_URL` (defaults to `http://localhost:5000/api/v1`).

## Database Layer (MongoDB Atlas & Mongoose)

Database connection is configured in [`backend/config/db.js`](backend/config/db.js) using `process.env.MONGODB_URI`.

### Models

1. **Customer** (`backend/models/Customer.js`)
   - Fields: `name`, `email` (unique, lowercase), `password` (min 6 chars, `select: false`), `phone`, `role` (`customer` | `agent`, default `customer`), `timestamps`.
2. **Hub** (`backend/models/Hub.js`)
   - Fields: `name`, `code` (unique, uppercase), `city`, `state`, `address`, `isActive` (default `true`), `timestamps`.
3. **Parcel** (`backend/models/Parcel.js`)
   - Fields: `trackingId` (unique, auto-generated `SP-...`), `customer` (`ObjectId` ref `Customer`), `originHub` (`ObjectId` ref `Hub`), `destinationHub` (`ObjectId` ref `Hub`), `recipientName`, `recipientPhone`, `deliveryAddress`, `weightKg` (min `0.1`), `serviceType` (`Standard` | `Express`), `charge`, `status` (`Booked` | `In Transit` | `Out for Delivery` | `Delivered` | `Cancelled`), `timestamps`.
   - Compound index: `{ customer: 1, status: 1, createdAt: -1 }`.

### Seeding & Database Tests

- Seed default hubs (`AMD-01`, `BOM-01`, `DEL-01`) non-destructively:
  ```bash
  cd backend
  npm run seed
  ```
- Run isolated Mongoose validation, index, connection-failure, and seed tests:
  ```bash
  cd backend
  npm test
  ```

## Authentication, Middleware & REST API

### Authentication Architecture
- **Password Hashing (`bcryptjs`):** Customer registration hashes passwords with 10 salt rounds (`bcrypt.hash(password, 10)`) and never stores or returns plaintext passwords. Login selects `+password` explicitly and verifies with `bcrypt.compare`.
- **JWT Workflow (`jsonwebtoken`):** Successful registration or login signs a token `{ id, role, email }` with `process.env.JWT_SECRET` (expiry `process.env.JWT_EXPIRES_IN || '7d'`). Protected routes require `Authorization: Bearer <token>`.
- **Role-Based Access Control:** Public registration always assigns `role: "customer"` and rejects privileged role requests (`403`). `authGuard` verifies the JWT and attaches `req.user`; `authorize(...roles)` enforces `customer` vs `agent` permissions (`403` on mismatch).
- **Middleware Pipeline:** `requestLogger` → route handlers (`authGuard`, `authorize`, `validateParcel`) → `notFound` (404) → `errorHandler` (handles `CastError` 400, duplicate key `11000` 409, `ValidationError` 400, JWT errors 401).

### API Endpoints (`/api/v1`)

| Method | Endpoint | Auth / Role | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Public | Health check |
| `POST` | `/api/v1/auth/register` | Public | Register a customer account |
| `POST` | `/api/v1/auth/login` | Public | Authenticate and receive JWT |
| `GET` | `/api/v1/auth/me` | `authGuard` | Get authenticated user profile |
| `GET` | `/api/v1/hubs` | Public | List active courier hubs |
| `PATCH` | `/api/v1/hubs/:id` | `authGuard` + `agent` | Update hub details |
| `POST` | `/api/v1/parcels` | `authGuard` + `customer` + `validateParcel` | Book a parcel (backend calculates charge) |
| `GET` | `/api/v1/parcels/my` | `authGuard` + `customer` | List logged-in customer's parcels (`?status=`) |
| `GET` | `/api/v1/parcels` | `authGuard` + `agent` | List all parcels (`?status=`) |
| `GET` | `/api/v1/parcels/track/:trackingId` | Public | Track parcel status by tracking ID |
| `PATCH` | `/api/v1/parcels/:id/cancel` | `authGuard` + `customer` | Cancel own `Booked` parcel |
| `PATCH` | `/api/v1/parcels/:id/status` | `authGuard` + `agent` | Advance parcel status one step forward |

#### Example Requests & Responses

**Register (`POST /api/v1/auth/register`)**
```json
// Request Body
{ "name": "Aarav Patel", "email": "aarav@example.com", "password": "Password123!", "phone": "9876543210" }

// 201 Created
{ "success": true, "message": "Registration successful", "data": { "token": "<jwt>", "user": { "_id": "...", "name": "Aarav Patel", "email": "aarav@example.com", "role": "customer" } } }
```

**Book Parcel (`POST /api/v1/parcels`)** — Header: `Authorization: Bearer <token>`
```json
// Request Body
{ "originHub": "<hubId1>", "destinationHub": "<hubId2>", "recipientName": "Riya Shah", "recipientPhone": "9876500001", "deliveryAddress": "10 CG Road, Ahmedabad", "weightKg": 2, "serviceType": "Express" }

// 201 Created (charge calculated on backend: (50 + 20 * 2) * 1.5 = 135)
{ "success": true, "message": "Parcel booked successfully", "data": { "trackingId": "SP-...", "charge": 135, "status": "Booked" } }
```

**Error Response Example (`401` / `400` / `403`)**
```json
{ "success": false, "message": "Invalid credentials" }
```

## React Frontend Architecture

### Directory Layout (`frontend/src/`)
- `context/AuthContext.jsx` — Manages `user`, `token`, `isAuthenticated`, `authLoading`, `login`, `register`, `logout`, and automatic session clearing on HTTP `401` responses (never stores passwords).
- `services/api.js` — Axios client configured with `import.meta.env.VITE_API_BASE_URL` (see `frontend/.env.example`), Bearer token request interceptor, and `authService`, `hubService`, `parcelService`.
- `components/ProtectedRoute.jsx` — Guards authenticated routes and enforces `allowedRoles` (`customer` vs `agent`).
- `components/layout/` — `NavBar.jsx`, `Footer.jsx`, `DashboardLayout.jsx`.
- `components/common/` — `Button.jsx`, `Input.jsx`, `Select.jsx`, `StatusBadge.jsx`, `LoadingSpinner.jsx`, `ErrorMessage.jsx`, `EmptyState.jsx`.
- `components/parcels/` — `ParcelCard.jsx`, `ParcelTable.jsx`.
- `utils/pricing.js` — Client-side charge estimator (`estimateParcelCharge`), status workflow map (`NEXT_STATUS_MAP`), and formatting helpers.

### Pages & Routing (`App.jsx`)
| Route | Page | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `/` | `Home` | Public | Landing page with tracking lookup and Book Parcel CTA |
| `/register` | `Register` | Public | Customer-only registration with controlled validation |
| `/login` | `Login` | Public | Customer/Agent login with show/hide password toggle |
| `/track` | `TrackParcel` | Public | Public parcel status lookup by tracking ID |
| `/dashboard` | `Dashboard` | `customer` | Customer summary stats and recent parcels |
| `/book` | `BookParcel` | `customer` | Controlled parcel booking form with live charge estimate |
| `/my-parcels` | `MyParcels` | `customer` | Filterable parcel cards with cancel action |
| `/agent` | `AgentPanel` | `agent` | Agent shipment table with 1-step status updates |
| `*` | `NotFound` | Public | 404 fallback page |

### Frontend Commands

```bash
cd frontend
cp .env.example .env
npm install
npm run dev     # Start Vite development server
npm test        # Run frontend utility and API integration tests
npm run build   # Build production bundle into dist/
```

## Frontend–Backend Integration & Lazy Loading

- **API Base URL & Error Handling:** `frontend/src/services/api.js` reads `import.meta.env?.VITE_API_BASE_URL` (default `http://localhost:5000/api/v1`) with a 10s timeout, Bearer token injection, 401 session-expiry logout (excluding `/auth/login` and `/auth/register`), and centralized `getApiErrorMessage()` in `frontend/src/utils/apiError.js`.
- **Session Verification:** On mount, `AuthContext` calls `GET /api/v1/auth/me` whenever a stored JWT is present.
- **Lazy Loading (`App.jsx`):** `Home` loads eagerly while `Login`, `Register`, `Dashboard`, `BookParcel`, `MyParcels`, `TrackParcel`, `AgentPanel`, and `NotFound` use `React.lazy()` wrapped in `ErrorBoundary` and `<Suspense fallback={<LoadingSpinner />}>`.
- **Bundle Size Comparison:** Measured in [`reports/MILESTONE_4_REPORT.md`](reports/MILESTONE_4_REPORT.md) — initial JS entry reduced from `278.16 kB` (`91.83 kB` gzip) to `256.25 kB` (`86.89 kB` gzip) across `16` split JS chunks (`283.95 kB` total JS).

## Caching & Asynchronous Notifications (Milestone 5)

- **Node-cache** stores frequently read API results in memory so repeated requests can avoid a database query.
- **TTL (time to live)** is 60 seconds. An entry is a **HIT** when it is returned from cache, and a **MISS** when the loader queries MongoDB and stores the result. Responses include backward-compatible top-level `cache` (`HIT`/`MISS`) and `timingMs` fields.
- Cache keys include `hubs:active`, `parcels:customer:<customerId>:<status-or-all>`, `parcels:agent:<status-or-all>`, and `parcels:tracking:<trackingId>`. Customer IDs keep parcel data isolated between users.
- Booking, cancellation, parcel status changes, and hub updates invalidate affected parcel entries; hub updates also invalidate hub-list entries. Failed database reads are not cached.
- **EventEmitter** uses Node's built-in `events` module. A successful booking registers `parcelBooked` notification work for after the HTTP response's `finish` event, so notification processing does not delay the response. The listener catches and logs its own errors.
- Run backend tests with `cd backend && npm test`; run frontend tests and production build with `cd frontend && npm test && npm run build`.
- Reproduce the isolated cache demonstration with `cd backend && node --test tests/cache-events.test.js`. It prints measured test-loader MISS and cache-lookup HIT times. These test timings use in-memory fixtures, not live MongoDB Atlas.
- See [`reports/MILESTONE_5_REPORT.md`](reports/MILESTONE_5_REPORT.md) for test results and verified event order.

## Practical Demo

1. Configure `backend/.env` and make sure the MongoDB Atlas network access list allows the exam computer; start the backend with `cd backend && npm run dev`.
2. Start the UI in a second terminal with `cd frontend && npm run dev`, then open the Vite URL.
3. Register or log in as a customer, book a parcel, and note its tracking ID.
4. Show the parcel in **My Parcels**, then search that ID on **Track Parcel**. Repeat a read or run `cd backend && node --test tests/cache-events.test.js` to demonstrate cache HIT/MISS.
5. If an agent account is available, log in as that agent and advance the parcel status in **Agent Panel**. Public registration creates customer accounts only; it does not provision an agent.

The final audit and viva notes are in [`reports/FINAL_SUBMISSION_REPORT.md`](reports/FINAL_SUBMISSION_REPORT.md) and [`reports/VIVA_PREPARATION.md`](reports/VIVA_PREPARATION.md).

## Milestones

- [x] Milestone 0: Repository Inspection and Setup
- [x] Milestone 1: MongoDB and Mongoose
- [x] Milestone 2: Express Backend and Authentication
- [x] Milestone 3: React Frontend
- [x] Milestone 4: Frontend and Backend Integration
- [x] Milestone 5: Caching and EventEmitter
- [ ] Milestone 6: Testing and Examination Evidence
- [ ] Milestone 7: Final Report and Submission
