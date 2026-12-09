# VeroMart — Full-Stack E-Commerce & WhatsApp Order Confirmation System

VeroMart is a full-stack Amazon-style multi-category e-commerce storefront built with **React + Tailwind CSS**, **Node.js + Express**, **PostgreSQL (Drizzle ORM)**, **Firebase Auth + Email/Password Sessions**, and **WhatsApp Click-to-Chat Order Confirmation** configured by default for **+917766997472**.

---

## Project Folder Structure

```text
veromart-ecommerce/
├── frontend/                  # React 19 + Vite + Tailwind CSS v4 storefront UI
│   ├── index.html
│   ├── vite.config.ts
│   ├── tsconfig.json
│   ├── firebase-applet-config.json
│   └── src/
│       ├── main.tsx
│       ├── App.tsx
│       ├── index.css
│       ├── components/        # Header, HomePage, CategoryPage, ProductDetailPage, Cart, Checkout, Orders, Admin
│       ├── context/           # StoreContext (routing, cart, auth, orders, wishlist)
│       ├── data/              # 14 departments & 54 catalog products
│       ├── lib/               # Firebase client SDK + authFetch helper
│       ├── types/             # TypeScript domain interfaces
│       └── utils/             # INR formatting & WhatsApp message builder
├── backend/                   # Node.js + Express REST API server
│   ├── server.ts              # Express app, REST APIs, Vite dev / dist hosting
│   ├── tsconfig.json
│   ├── lib/
│   │   └── firebase-admin.ts
│   └── middleware/
│       └── auth.ts            # scrypt password hashing, HMAC sessions & RBAC guards
├── database/                  # PostgreSQL schema, Drizzle ORM config & idempotent seed
│   ├── schema.sql             # Standalone PostgreSQL DDL SQL script
│   ├── schema.ts              # Drizzle ORM schema definition
│   ├── index.ts               # pg Pool + Drizzle client
│   ├── seed.ts                # Automatic idempotent seeding (categories, products, settings)
│   └── drizzle.config.ts
├── public/                    # Static public files & uploaded product images (/uploads)
├── assets/                    # Commercial hero & product photography (/assets/images)
├── package.json
├── .env.example
└── README.md
```

---

## Windows Local Installation Guide

### Prerequisites
1. **Node.js v20+** (or v22 LTS) — Download from [https://nodejs.org](https://nodejs.org)
2. **PostgreSQL 15+** — Download from [https://www.postgresql.org/download/windows/](https://www.postgresql.org/download/windows/) (note your `postgres` password during setup)

### Step 1: Extract & Open Terminal
1. Extract the downloaded ZIP (`veromart-ecommerce-source.zip`) to a folder such as `C:\Projects\veromart-ecommerce`.
2. Open **Command Prompt** or **PowerShell** inside that folder:
   ```powershell
   cd C:\Projects\veromart-ecommerce
   ```

### Step 2: Create PostgreSQL Database
Open **pgAdmin** or **SQL Shell (psql)** and run:
```sql
CREATE DATABASE veromart;
```
Then run the schema SQL file against the database (optional — `ensureSeeded()` or Drizzle push can also use it):
```powershell
psql -U postgres -d veromart -f database\schema.sql
```

### Step 3: Configure Environment Variables
Copy `.env.example` to `.env`:
```powershell
copy .env.example .env
```
Edit `.env` in Notepad / VS Code and set your PostgreSQL password and admin email:
```env
APP_URL="http://localhost:3000"
PORT=3000

SQL_HOST="127.0.0.1"
SQL_PORT="5432"
SQL_USER="postgres"
SQL_PASSWORD="YOUR_POSTGRES_PASSWORD"
SQL_DB_NAME="veromart"
SQL_ADMIN_USER="postgres"
SQL_ADMIN_PASSWORD="YOUR_POSTGRES_PASSWORD"
SQL_SSL="false"

SESSION_SECRET="replace-with-a-long-random-secret-key"
ADMIN_EMAIL="logicxpk@gmail.com"
```

### Step 4: Install Dependencies & Run
```powershell
npm install
npm run dev
```
Open your browser to **[http://localhost:3000](http://localhost:3000)**.

On first request, the backend automatically seeds all **14 categories**, **54 products**, **initial reviews**, and **default WhatsApp store settings (`+917766997472`)** into PostgreSQL.

### Step 5: Production Build & Start (Optional)
```powershell
npm run build
npm start
```

---

## Key Features Included
- **Buy Now & Multi-Product Cart Checkout**: Persistent URL hash + `localStorage` Buy Now state, inline quantity adjustment, customer + 6-digit Indian PIN code validation, and server-verified pricing.
- **WhatsApp Order Confirmation (`+917766997472`)**: Clicking **CONFIRM ORDER** saves the order in PostgreSQL with a unique `VM-...` Order ID, sets status to `Pending Confirmation`, opens WhatsApp (`https://wa.me/917766997472?text=...`), and renders the persistent **ORDER REQUEST CREATED SUCCESSFULLY** page with **SEND ORDER TO WHATSAPP**.
- **Admin Dashboard (`/#admin`)**: Manage orders, update status (`Pending Confirmation`, `Confirmed`, `Processing`, `Shipped`, `Delivered`, `Cancelled`), reply via WhatsApp, add/edit/delete products and categories, upload product images, and configure the store's WhatsApp number, delivery fees, and free-delivery threshold.
