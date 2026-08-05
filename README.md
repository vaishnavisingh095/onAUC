# onAUC — Real-Time Online Auction Platform

A full-stack online auction web application built with **React**, **Node.js / Express**, **MySQL**, and **Socket.IO** for live bidding updates.

## Architecture

```mermaid
flowchart LR
    C["React Client (client/)"] -->|REST API + JWT| E["Express Server (backend/server.js)"]
    C <-->|"Socket.IO (join_item / bid_placed)"| E
    E --> R["Modular Routes (auth, items, bids)"]
    R -->|"mysql2 Pool + FOR UPDATE"| DB[("MySQL (auction_db)")]
    J["Auction Expiry Job (jobs/expireAuctions.js)"] --> DB
```

## Project Structure

- `backend/` — Express API, Socket.IO server, MySQL schema (`schema.sql`), auth middleware, and expiry job
- `client/` — React SPA with `AuthContext`, API client, and modular pages (`Home`, `ItemDetail`, `CreateAuction`, `Profile`, `Login`, `Register`)
- `.github/workflows/ci.yml` — Automated backend syntax/unit checks and frontend production build

## API Endpoints

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/register` | No | Register a new user |
| `POST` | `/api/login` | No | Authenticate and receive a JWT |
| `GET` | `/api/categories` | No | List auction categories |
| `GET` | `/api/items` | No | List active auctions (with `category` and `search` filters) |
| `GET` | `/api/items/:id` | No | Get auction details and bid history |
| `POST` | `/api/items` | JWT | Create a new auction |
| `POST` | `/api/bids` | JWT | Place a bid (transaction-locked with `SELECT ... FOR UPDATE`) |
| `GET` | `/api/user/items` | JWT | List auctions created by the logged-in user |
| `GET` | `/api/user/bids` | JWT | List bids placed by the logged-in user |

## Setup & Run

### 1. Database

```bash
mysql -u root -p < backend/schema.sql
```

### 2. Backend

```bash
cd backend
cp .env.example .env
# Edit .env with your MySQL credentials and a strong JWT_SECRET
npm install
npm start
```

### 3. Frontend

```bash
cd client
npm install
npm start
```

The frontend runs on `http://localhost:3000` and connects to the API at `http://localhost:3001/api` (configurable via `REACT_APP_API_URL`).
