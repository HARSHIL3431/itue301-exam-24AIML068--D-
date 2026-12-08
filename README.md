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

## Milestones

- [x] Milestone 0: Repository Inspection and Setup
- [x] Milestone 1: MongoDB and Mongoose
- [ ] Milestone 2: Express Backend and Authentication
- [ ] Milestone 3: React Frontend
- [ ] Milestone 4: Frontend and Backend Integration
- [ ] Milestone 5: Caching and EventEmitter
- [ ] Milestone 6: Testing and Examination Evidence
- [ ] Milestone 7: Final Report and Submission
