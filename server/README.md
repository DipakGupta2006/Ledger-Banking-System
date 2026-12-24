# Ledger Banking System (Backend Only)

> **Note:** This repository currently contains **only the backend API** built with Node.js, Express 5, and MongoDB (Mongoose 9). No frontend is included yet.

A REST API for a **double-entry ledger-based banking system** featuring JWT authentication (access + refresh token rotation via HttpOnly cookies), immutable append-only ledger records, atomic MongoDB ACID transactions, idempotency protection, and Gmail OAuth2 email notifications.

---

## Tech Stack

- **Runtime:** Node.js (ES Modules — `"type": "module"`)
- **Framework:** Express `^5.3.0`
- **Database:** MongoDB Atlas + Mongoose `^9.13.6`
- **Auth & Security:** `bcryptjs`, `jsonwebtoken`, `cookie-parser`
- **Email:** `nodemailer` `^11.1.0` (Gmail OAuth2)
- **Config:** `dotenv`

---

## Project Structure

```text
server/
├── server.js                              # Entry point (loads config, connects DB, starts server)
├── package.json
├── .gitignore
├── README.md
└── src/
    ├── app.js                             # Express app, middleware, and route mounting
    ├── config/
    │   ├── config.js                      # Env loading & startup validation
    │   └── db.js                          # MongoDB connection helper
    ├── controllers/
    │   ├── auth.controller.js             # register, login, refresh, logout, getMe
    │   ├── account.controller.js          # createAccount
    │   └── transaction.controller.js      # createTransaction (ACID + ledger entries + emails)
    ├── middlewares/
    │   └── auth.middleware.js             # JWT Bearer protect middleware
    ├── models/
    │   ├── user.models.js                 # User schema (hidden password & refreshToken)
    │   ├── account.models.js              # Account schema + compound index + getBalance()
    │   ├── transaction.models.js          # Transaction schema + unique idempotencyKey
    │   └── ledger.model.js                # Immutable append-only ledger + pre hooks
    ├── routes/
    │   ├── auth.routes.js                 # /api/auth/*
    │   ├── account.routes.js              # /api/accounts/*
    │   └── transaction.routes.js          # /api/transactions/*
    ├── services/
    │   └── email.services.js              # Nodemailer OAuth2 transporter & email templates
    └── utils/
        └── token.js                       # Access & refresh JWT generators
```

---

## Key Features

- **Authentication & Token Flow**
  - User registration with input validation, strong password policy, and `bcryptjs` hashing.
  - Login issuing a short-lived `accessToken` (JSON) and a long-lived `refreshToken` (HttpOnly cookie, stored on user).
  - `/refresh` endpoint with token rotation, DB validation (`.select("+refreshToken")`), and explicit JWT error handling.
  - `/logout` clears the stored refresh token and cookie; `/me` returns the authenticated user profile.
- **Accounts**
  - Protected account creation with status (`ACTIVE`, `FROZEN`, `CLOSED`) and currency (`INR`, `USD`, `EUR`, `GBP`, default `INR`).
  - Compound index `{ user: 1, status: 1 }` for fast user-scoped queries.
  - `account.getBalance()` instance method deriving balance via MongoDB aggregation (`totalCredit - totalDebit`).
- **Transactions & Double-Entry Ledger**
  - Strict validation: 24-hex ObjectId check, same-account prevention, positive finite amount, ownership check (`403`), `ACTIVE` status check, and same-currency check.
  - Idempotency handling across `PENDING`, `COMPLETED`, `FAILED`, and `REVERSED` states, plus payload mismatch check and unique index (`11000`) race-condition guard.
  - Atomic MongoDB session (`startSession` / `startTransaction` / `commitTransaction` / `abortTransaction` / `endSession` in `finally`) creating the transaction record plus paired `DEBIT` and `CREDIT` ledger entries.
  - Immutable ledger schema: `immutable: true` fields and Mongoose `pre` hooks blocking all update, replace, delete, and non-new `save` operations.
- **Email Notifications**
  - Non-blocking (fire-and-forget) welcome, transaction success, and transaction failure emails with HTML escaping (`escapeHtml`) to prevent HTML injection.
  - Transaction failure emails fire only when an actual DB transaction started and aborted (never on validation errors, duplicate idempotency keys, or post-commit errors).
- **Consistent API Responses**
  - All auth, middleware, account, and transaction responses follow `{ success: boolean, message: string, ... }`.

---

## API Endpoints

### Auth (`/api/auth`)

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a new user (`email`, `name`, `password`, `confirmPassword`) |
| `POST` | `/api/auth/login` | Public | Login, get `accessToken`, set `refreshToken` cookie |
| `POST` | `/api/auth/refresh` | Cookie | Rotate refresh token and issue a new `accessToken` |
| `POST` | `/api/auth/logout` | Cookie | Clear refresh token from DB and cookie |
| `GET` | `/api/auth/me` | Bearer | Get current logged-in user profile |

### Accounts (`/api/accounts`)

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/accounts` | Bearer | Create an account (optional `{ "currency": "INR" }`) |

### Transactions (`/api/transactions`)

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/transactions` | Bearer | Transfer funds (`fromAccount`, `toAccount`, `amount`, `idempotencyKey`) |

> For protected routes, pass the header: `Authorization: Bearer <accessToken>`

---

## Environment Variables

Create a `.env` file inside `server/` (never commit it):

```env
MONGO_URI=your_mongodb_atlas_connection_string
PORT=3000
NODE_ENV=development

ACCESS_TOKEN_SECRET=your_access_token_secret
REFRESH_TOKEN_SECRET=your_refresh_token_secret
ACCESS_TOKEN_EXPIRY=15m
REFRESH_TOKEN_EXPIRY=7d

# Gmail OAuth2 (Nodemailer)
CLIENT_ID=your_google_oauth_client_id
CLIENT_SECRET=your_google_oauth_client_secret
REFRESH_TOKEN=your_google_oauth_refresh_token
EMAIL_USER=your_sender_gmail@gmail.com
```

---

## Getting Started

```bash
cd server
npm install
npm run dev     # runs nodemon server.js (development)
# or
npm start       # runs node server.js (production)
```

> **Note on MongoDB Transactions:** Multi-document ACID transactions (`startTransaction`) require a MongoDB replica set (MongoDB Atlas works out of the box).
