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
npm run dev
```

### 2. Frontend Setup

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

## Milestones

- [x] Milestone 0: Repository Inspection and Setup
- [ ] Milestone 1: MongoDB and Mongoose
- [ ] Milestone 2: Express Backend and Authentication
- [ ] Milestone 3: React Frontend
- [ ] Milestone 4: Frontend and Backend Integration
- [ ] Milestone 5: Caching and EventEmitter
- [ ] Milestone 6: Testing and Examination Evidence
- [ ] Milestone 7: Final Report and Submission
