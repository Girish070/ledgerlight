# Ledgerlight — Multi-User Production Sales Intelligence Platform

Full-stack production-ready sales analytics application built with **Node.js**, **Express**, **MongoDB (Mongoose)**, **JWT Authentication (Register / Login)**, a layered security/observability **middleware stack**, per-user **CSV ingestion**, and a redesigned **multi-page UI**.

## Quick Start (Local, Without Docker)

1. Ensure **Node.js 18+** and **MongoDB** are running locally (or prepare a MongoDB Atlas URI).
2. Install dependencies:
   ```bash
   npm install
   ```
3. Copy `.env.example` to `.env` and set `MONGO_URI` and `JWT_SECRET`:
   ```bash
   cp .env.example .env
   ```
4. Seed MongoDB with the demo user (`demo@ledgerlight.example` / `DemoPass123`) and 1,409 sample CSV rows:
   ```bash
   npm run seed:reset
   ```
5. Start the server:
   ```bash
   npm start
   ```
6. Open `http://localhost:4000`, register your own account (or sign in with the demo account), upload any CSV file, and explore your personalized analytics dashboard.

## Authentication & User-Scoped API Endpoints

- `POST /api/auth/register` — Create a new user account (bcrypt password hash + JWT)
- `POST /api/auth/login` — Authenticate and receive a JWT Bearer token
- `GET /api/auth/me` — Get authenticated user profile & dataset stats
- `GET /api/sales` — Paginated sales records scoped to the logged-in user
- `GET /api/sales/summary` — MongoDB aggregation analytics for the logged-in user
- `POST /api/sales/upload` — Upload a CSV file into the logged-in user's MongoDB workspace
- `POST /api/sales/seed-sample` — Load the sample CSV dataset into the logged-in user's workspace
- `DELETE /api/sales` — Clear the logged-in user's sales records
- `POST /api/contact` — Submit a Contact Us inquiry to MongoDB
- `GET /api/health` — Service & MongoDB readiness check
