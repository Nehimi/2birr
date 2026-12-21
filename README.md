# 2Birr.com — MERN Scheduled Lottery & Screenshot Payment Platform

A mobile-first MERN stack web application (`MongoDB`, `Express.js`, `React`, `Node.js`) for running scheduled **2 ETB** number draws with **screenshot-based deposit verification** (Telebirr / CBE Birr / CBE Bank) and **wallet payouts**.

---

## Features

- **Email + Password Authentication:** Secure registration & login using `bcryptjs` password hashing and `HttpOnly` JWT cookies.
- **Screenshot-Based Wallet Top-Up:**
  - Users transfer ETB to the configured Telebirr / CBE account and upload their **payment screenshot** + **transaction reference**.
  - Admins inspect screenshots in the Admin Control Panel and **Approve** (atomically crediting the user's ETB wallet) or **Reject**.
- **Scheduled 2 Birr Draws:**
  - Admins create draws (`DRAFT -> OPEN -> CLOSED -> RESULT_READY -> PUBLISHED`).
  - Users pick available numbers (or Quick Pick) and buy tickets for **2 ETB** from their wallet.
  - Unique `(drawId, selectedNumber)` database constraint prevents double-booking a number.
  - Admins run `crypto.randomInt` draw selection and publish results, automatically crediting the winning user's wallet.
- **Withdrawals:** Users can request payouts to Telebirr / CBE, and admins can mark them Paid or Reject (refunding the wallet).

---

## Project Structure

```text
2birr.com/
├── client/                  # React + Vite mobile-first frontend
│   └── src/
│       ├── app/             # AuthContext
│       ├── lib/             # Centralized API client
│       ├── pages/           # Home, DrawDetail, Wallet, MyTickets, Results, Auth, Admin
│       └── styles/          # Mobile-first CSS
├── server/                  # Express + Mongoose REST API
│   ├── src/
│   │   ├── config/          # Environment & payment account config
│   │   ├── middleware/      # Auth, RBAC, Multer screenshot upload, errors
│   │   ├── models/          # User, Deposit, Withdrawal, Draw, Ticket, AuditEvent
│   │   ├── routes/          # authRoutes, walletRoutes, drawRoutes, adminRoutes
│   │   ├── services/        # Audit logging
│   │   ├── app.js
│   │   ├── server.js
│   │   └── seed.js          # Seeds default admin & sample open draws
│   └── tests/               # Vitest + Supertest integration tests
└── README.md
```

---

## Local Setup & Running

### 1. Prerequisites
- **Node.js** (v20+ recommended)
- **MongoDB** (local `mongodb://127.0.0.1:27017/twobirr` or a MongoDB Atlas connection string in `server/.env`)

### 2. Configure Environment
Edit `server/.env` (created from `server/.env.example`):
```env
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/twobirr
JWT_SECRET=twobirr-dev-secret-key-change-in-production-min-32-chars
CLIENT_ORIGIN=http://localhost:5173
ADMIN_EMAIL=admin@2birr.com
ADMIN_PASSWORD=Admin2Birr!2026
```

### 3. Seed Admin & Sample Draws
```powershell
cd server
npm run seed
```

### 4. Start Backend & Frontend
Terminal 1 (Backend):
```powershell
cd server
npm run dev
```

Terminal 2 (Frontend):
```powershell
cd client
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## Testing & Build

```powershell
# Run backend API integration tests
cd server
npm test

# Build frontend for production
cd client
npm run build
```
