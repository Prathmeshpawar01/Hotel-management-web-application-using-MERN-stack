<<<<<<< HEAD
# Hotel Experience Portal

**E-Portal for Enhancing Hotel Experience**: a full-stack hotel website and management system built with the MERN stack (MongoDB, Express, React, Node.js) and AI features powered by the Anthropic Claude API. Final-year B.Tech Information Technology project.

Guests can explore the hotel, book rooms with live availability, order food, request party catering, track everything in their dashboard, and ask an AI assistant questions. Staff run the hotel from an admin dashboard with verified revenue, kitchen queue, and content management.

**Documentation:** [API reference](docs/API.md), [Database design](docs/DATABASE.md), [Testing guide](docs/TESTING.md), [Security review](docs/SECURITY.md), [Requirements checklist](docs/REQUIREMENTS.md)

---

## Contents

1. [Features](#1-features)
2. [Technology](#2-technology)
3. [How the parts fit together](#3-how-the-parts-fit-together)
4. [Project structure](#4-project-structure)
5. [Requirements](#5-requirements)
6. [Setup on Windows, step by step](#6-setup-on-windows-step-by-step)
7. [Environment variables](#7-environment-variables)
8. [Using the application](#8-using-the-application)
9. [AI features (optional, paid)](#9-ai-features-optional-paid)
10. [Testing](#10-testing)
11. [Putting the project on GitHub](#11-putting-the-project-on-github)
12. [Deployment](#12-deployment)
13. [Troubleshooting](#13-troubleshooting)
14. [Project status: what has and has not been verified](#14-project-status-what-has-and-has-not-been-verified)

---

## 1. Features

**For guests**
- Six-section website: Home, About Hotel, Menu / Food Order, Rooms / Booking, Services & Facilities, My Account
- Registration and login with secure sessions
- Room search by dates, guests, type, and budget, with **live availability** and server-calculated prices
- Booking that **cannot double-book a room**, even when two people click Book at the same instant
- Cancellation following the hotel's policy (free until a deadline, then a request to staff)
- Food menu with Veg / Non-Veg marks, allergens, search, and category filters
- Cart, checkout (dine-in, takeaway, or room delivery for staying guests), and live order tracking
- Party Kitchen catering requests with quotes from staff
- Customer dashboard: next stay, active orders, bookings, orders, catering, reviews, profile
- **AI hotel assistant** that answers from the hotel's real data and checks availability live
- **AI room and food suggestions** limited to real, available options

**For staff (admin)**
- Overview: pending bookings, new orders, cancellation requests, catering requests, check-ins today, and **verified revenue**
- Manage bookings, kitchen queue, catering quotes, and payments (record and refund)
- Manage rooms, menu, categories, services, hotel information, and photos (upload or URL)
- Manage customers (activate or deactivate) and moderate reviews
- **AI review summary** of common praise, complaints, and suggested improvements

## 2. Technology

| Layer | Tools |
|---|---|
| Frontend | React 19, Vite 7, React Router 7, Tailwind CSS 4, Axios, Context API, lucide-react icons, react-hot-toast |
| Backend | Node.js (24 LTS recommended), Express 5, Mongoose 8, Zod validation, JWT, bcryptjs, Helmet, express-rate-limit, Multer |
| Database | MongoDB (Atlas or local) |
| AI | Anthropic Claude API (`@anthropic-ai/sdk`), default model `claude-haiku-5-5` |
| Testing | Node test runner, Supertest, mongodb-memory-server, Vitest, React Testing Library |

## 3. How the parts fit together

Think of the application as a hotel restaurant:

- **Frontend (React)** is the **dining room**: everything the guest sees and clicks, running in the browser.
- **API (REST endpoints)** is the **waiter**: the dining room never enters the kitchen. It sends a request such as `POST /api/bookings` and receives a response.
- **Backend (Node.js + Express)** is the **kitchen**: it checks who you are, applies the rules, calculates prices, and decides what is allowed.
- **Database (MongoDB)** is the **storeroom**: users, rooms, bookings, orders, and everything else that must be remembered.
- **AI API (Claude)** is an **outside consultant**: the kitchen phones it with a carefully prepared question. The consultant never enters the building, never touches the storeroom, and cannot change any booking.

The most important rule in this project: **the browser is never trusted.** Prices, totals, roles, and availability are always decided by the backend.

```
Browser (React)  ──HTTPS/JSON──▶  Express API  ──Mongoose──▶  MongoDB
  cookie: login token              auth, roles, CSRF,          13 collections
  header: CSRF token               validation, rate limits
                                         │
                                         └──HTTPS (key on server only)──▶ Claude API
```

## 4. Project structure

```
hotel-experience-portal/
├── README.md
├── package.json              # one-command scripts: install:all, dev, test, build, start
├── .gitignore
├── docs/
│   ├── API.md                # every endpoint
│   ├── DATABASE.md           # models and relationships
│   ├── TESTING.md            # automated tests and manual test plan
│   ├── SECURITY.md           # security review
│   ├── REQUIREMENTS.md       # every brief requirement mapped to code and tests
│   └── postman/              # Postman collection
├── backend/
│   ├── server.js             # starts the server
│   ├── .env.example
│   ├── scripts/              # seed.js, seedData.js, createAdmin.js, cleanUploads.js
│   ├── uploads/              # admin-uploaded images (not committed)
│   ├── tests/                # 108 API tests
│   └── src/
│       ├── app.js            # Express app: security, routes, errors
│       ├── constants.js      # allowed statuses and types
│       ├── config/           # environment and database
│       ├── models/           # 13 Mongoose models
│       ├── routes/           # URL to controller mapping
│       ├── controllers/      # request handlers (thin)
│       ├── services/         # business rules: availability, booking, pricing, orders, payments, AI
│       ├── middleware/       # authenticate, authorize, CSRF, validation, rate limits, uploads, errors
│       ├── validators/       # Zod schemas
│       └── utils/            # errors, dates, tokens, codes, query helpers
└── frontend/
    ├── index.html
    ├── vite.config.js
    ├── .env.example
    └── src/
        ├── api/              # Axios client (CSRF) and API functions
        ├── context/          # AuthContext, CartContext, HotelContext
        ├── layouts/          # MainLayout, AdminLayout
        ├── routes/           # AppRoutes, ProtectedRoute, AdminRoute
        ├── components/       # common, forms, layout, rooms, menu, booking, orders, admin, ai, ...
        ├── pages/            # public pages, auth, account, orders, catering, admin
        ├── hooks/            # useFetch, useDebounce, useQuote, useAction
        ├── utils/            # formatting and validation
        └── test/             # 18 interface tests
```

## 5. Requirements

Install these first:

1. **Node.js 24 LTS** (or newer) from https://nodejs.org. npm comes with it.
2. **Git** from https://git-scm.com.
3. **VS Code** from https://code.visualstudio.com. When you open the project, VS Code offers the recommended extensions (ESLint, Prettier, Tailwind CSS IntelliSense, React snippets, MongoDB).
4. **MongoDB**: a free **MongoDB Atlas** cluster (recommended) or **MongoDB Community Server** on your computer.
5. **Postman** from https://www.postman.com (optional, for API testing).
6. An **Anthropic API key** (optional, paid; only for AI features).

Check your installation in a terminal (Command Prompt, PowerShell, or the VS Code terminal):

```bash
node -v      # should show v24 or newer
npm -v
git --version
```

If a command is "not recognized", restart VS Code or your computer after installing.

## 6. Setup on Windows, step by step

### Step 1: Open the project

Extract the ZIP. In VS Code choose **File > Open Folder** and select `hotel-experience-portal`. Open a terminal with **Terminal > New Terminal**.

### Step 2: Set up MongoDB

**Option A: MongoDB Atlas (recommended, free).** Atlas supports transactions, which makes booking safest.

1. Sign up at https://www.mongodb.com/cloud/atlas and create a free cluster.
2. **Database Access**: add a user with a password (avoid `@`, `/`, `:` in the password, or URL-encode them).
3. **Network Access**: add your current IP address.
4. **Connect > Drivers**: copy the connection string and add `hotel_portal` as the database name before the `?`:
   `mongodb+srv://USER:PASSWORD@CLUSTER.mongodb.net/hotel_portal?retryWrites=true&w=majority`

**Option B: Local MongoDB.** Install MongoDB Community Server (it runs as a Windows service) and use `mongodb://127.0.0.1:27017/hotel_portal`. Bookings remain safe without transactions (see [How double booking is prevented](docs/API.md#how-double-booking-is-prevented)).

### Step 3: Install packages

```bash
npm run install:all
```

This installs the root helper, the backend, and the frontend.

### Step 4: Create the environment files

```bash
copy backend\.env.example backend\.env
copy frontend\.env.example frontend\.env
```

Open `backend\.env` and set at least:

- `MONGODB_URI`: your connection string from Step 2.
- `JWT_SECRET`: a long random value. Generate one with:
  ```bash
  node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
  ```

All settings are explained in [section 7](#7-environment-variables). `frontend\.env` needs no changes.

### Step 5: Add the sample data

```bash
npm run seed
```

This adds the hotel details, 6 rooms, 5 menu categories, 16 dishes, 8 services, and 4 approved reviews. Sample records are marked `isSeed: true`. It is safe to run again; `npm run seed:reset --prefix backend` restores the samples without touching real records.

### Step 6: Create the admin account

In `backend\.env`, fill in `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PHONE`, and `ADMIN_PASSWORD` (at least 12 characters with letters and numbers). Then:

```bash
npm run create-admin
```

After "Admin account created", delete the `ADMIN_PASSWORD` value from `backend\.env`. Public registration can never create an admin.

### Step 7: Start the application

```bash
npm run dev
```

This starts the backend (http://localhost:5000/api) and the frontend (http://localhost:5173) together. Open **http://localhost:5173**. Stop both with `Ctrl + C`.

You can also run them in two terminals: `npm run dev` inside `backend`, and `npm run dev` inside `frontend`.

### Accounts

| Account | How to get it |
|---|---|
| Admin | Created in Step 6 |
| Customer | Register on the website (**Create account**) |
| Sample reviewers | Created by the seed with random passwords; they cannot log in |

## 7. Environment variables

**`backend/.env`**

| Variable | Required | Example / default | Purpose |
|---|---|---|---|
| `NODE_ENV` | | `development` | `production` when deployed |
| `PORT` | | `5000` | API port |
| `MONGODB_URI` | Yes | `mongodb://127.0.0.1:27017/hotel_portal` | Database connection |
| `JWT_SECRET` | Yes | 96 random hex characters | Signs login tokens (at least 32 characters) |
| `JWT_EXPIRES_DAYS` | | `7` | Login length (1 to 30 days) |
| `CLIENT_URL` | | `http://localhost:5173` | Website address allowed to call the API |
| `HOTEL_UTC_OFFSET_MINUTES` | | `330` | Hotel time zone (India = 330) |
| `UPLOAD_DIR` | | `backend/uploads` | Where uploaded images are saved |
| `TRUST_PROXY` | | `0` | Proxies in front of the server when deployed (usually `1`) |
| `SERVE_FRONTEND` | | `false` | `true` in production to serve the built website from this server |
| `COOKIE_SECURE` | | `false` | `true` when the site uses HTTPS |
| `ANTHROPIC_API_KEY` | | empty | Turns on AI features (paid) |
| `AI_MODEL` | | `claude-haiku-5-5` | Claude model for every AI feature |
| `AI_TIMEOUT_MS` | | `25000` | How long to wait for the AI |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PHONE`, `ADMIN_PASSWORD` | For `create-admin` | | First admin account; delete the password afterwards |

**`frontend/.env`**

| Variable | Default | Purpose |
|---|---|---|
| `VITE_API_URL` | `/api` | API address used by the website |
| `VITE_PROXY_TARGET` | `http://localhost:5000` | Where the Vite dev server forwards `/api` and `/uploads` |

Never commit real `.env` files. Only the `.env.example` files belong in Git.

## 8. Using the application

**As a guest:** browse rooms; enter dates to see what is free; open a room, check availability, and book. Add dishes to the cart and check out. Request catering from Menu > Party Kitchen. Follow everything in **My Account**. Use **Ask the hotel** (bottom right) for questions.

**As an admin:** log in and press **Admin** in the navbar.

| Section | What you do there |
|---|---|
| Overview | See what needs attention and verified revenue |
| Bookings | Confirm, complete, or cancel; handle cancellation requests; record payment |
| Food orders | Move orders through the kitchen (refreshes every 30 seconds); record payment |
| Catering | Review requests, send quotes, confirm, record payment |
| Payments | See all payments; mark refunds |
| Rooms, Menu, Services | Add, edit, switch on or off, delete (with protection for records in use) |
| Customers | Search; deactivate or activate |
| Reviews | Publish, hide, delete; create an AI summary |
| Hotel info | Edit everything on the Home and About pages, policies, offers, tax rates, and cancellation window |

**Rules worth knowing**

- New bookings are **Pending** until staff confirm them. Payment is taken at the hotel.
- **Revenue counts only payments recorded as received.** Unpaid, cancelled, and refunded amounts never count.
- Tax rates in the sample data are placeholders (rooms 12%, food 5%). **Check the GST rates that apply to your hotel** and set them in Admin > Hotel info.
- Offers on the Home page are information only; staff apply them at the hotel.

## 9. AI features (optional, paid)

| Feature | Where | Without an API key |
|---|---|---|
| Hotel assistant | "Ask the hotel" on every customer page | Shows "unavailable"; the site works normally |
| Room suggestions | Rooms page | Works, using matching rules |
| Food suggestions | Menu page | Works, using matching rules |
| Review summary | Admin > Reviews | Works, with a simpler rule-based summary |

**The Anthropic Claude API is a paid service billed per use, separate from a Claude.ai subscription.** To enable it:

1. Create an account at https://console.anthropic.com, add credit, and create an API key.
2. In `backend/.env` set `ANTHROPIC_API_KEY=your-key` (optionally change `AI_MODEL`).
3. Restart the backend.

**Safety design:** the key stays on the server; the assistant's only tool is a read-only availability check; recommendations come only from real database records; no customer names, emails, phone numbers, or bookings are sent to the provider; AI requests are limited to 20 per 10 minutes per IP. Details: [API.md, AI features](docs/API.md#ai-features).

## 10. Testing

```bash
npm test
```

| Suite | Count | Tool | Notes |
|---|---|---|---|
| Backend API | 108 | Node test runner, Supertest, in-memory MongoDB | First run downloads MongoDB (about 100 MB). Booking tests run on standalone MongoDB and on a replica set. AI tests use a fake provider (no key or cost). |
| Frontend interface | 18 | Vitest, React Testing Library | Navbar sections, protected routes, cart, search validation, chat safety |

Also available:
- **Manual test plan** with expected results: [docs/TESTING.md](docs/TESTING.md)
- **Postman:** import `docs/postman/hotel-portal.postman_collection.json`, send **Auth > Get CSRF token** first, then any request. The collection adds the CSRF header automatically. Paste ids from list responses into the collection's **Variables** tab.

## 11. Putting the project on GitHub

1. Create an empty repository on https://github.com (no README, no .gitignore; the project has both).
2. In the project folder:

```bash
git init
git add .
git status
```

3. **Check the `git status` list before committing.** It must not contain `node_modules`, `backend/.env`, `frontend/.env`, or files in `backend/uploads` (other than `.gitkeep`). The included `.gitignore` excludes them.

```bash
git commit -m "Hotel Experience Portal: MERN stack hotel management system with AI"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/hotel-experience-portal.git
git push -u origin main
```

If you ever commit a secret by mistake, **change it immediately** (new database password, new `JWT_SECRET`, revoke the API key). Deleting the file later does not remove it from Git history.

## 12. Deployment

The simplest secure setup is **one web service** that runs the backend and also serves the built React website, with **MongoDB Atlas** as the database. Website and API then share one address, so cookies and CSRF protection work without extra configuration.

### Example: Render (free tier) + MongoDB Atlas

1. Push the project to GitHub (section 11).
2. In Atlas **Network Access**, allow access from anywhere (`0.0.0.0/0`), because hosting IPs change. Use a strong database password.
3. On https://render.com create a **Web Service** from your repository:
   - **Build command:** `npm run build:production`
   - **Start command:** `npm start`
   - **Health check path:** `/api/health`
4. Add environment variables:

| Variable | Value |
|---|---|
| `NODE_ENV` | `production` |
| `MONGODB_URI` | your Atlas connection string |
| `JWT_SECRET` | a new long random value (not the one from your computer) |
| `CLIENT_URL` | your Render address, e.g. `https://hotel-portal.onrender.com` |
| `SERVE_FRONTEND` | `true` |
| `COOKIE_SECURE` | `true` |
| `TRUST_PROXY` | `1` |
| `ANTHROPIC_API_KEY` | optional |

5. Deploy. Then, from your computer, point `backend/.env` temporarily at the Atlas database and run `npm run seed` and `npm run create-admin` (or use Render's shell).

**Notes**
- Free hosting sleeps when idle; the first visit after a pause can take up to a minute.
- **Uploaded images are lost when a free Render service restarts** (its disk is temporary). Use image URLs in production, add a persistent disk, or move uploads to cloud storage (for example Cloudinary or Amazon S3).
- The same steps work on similar platforms (Railway, a VPS with Nginx). On a VPS, put Nginx in front with HTTPS (Let's Encrypt) and set `TRUST_PROXY=1`.
- Run `npm audit` in `backend` and `frontend` before deploying.

## 13. Troubleshooting

| Problem | Fix |
|---|---|
| `Invalid backend settings in backend/.env` | Copy `.env.example` to `.env` and fill in every value the message lists |
| `Could not connect to MongoDB` | Check `MONGODB_URI`. Atlas: is your IP allowed? Correct user and password? Local: is the MongoDB service running? |
| `Port 5000 is already in use` | Close the other program, or change `PORT` in `backend/.env` and `VITE_PROXY_TARGET` in `frontend/.env` |
| Website says "Cannot reach the server" | The backend is not running. Start it with `npm run dev` |
| "Hotel information has not been set up yet" | Run `npm run seed` |
| "Security check failed" on a form | Refresh the page; if it repeats, clear cookies for localhost |
| Login works but you are logged out immediately | Check that `COOKIE_SECURE=false` locally (it must be `true` only with HTTPS) |
| `Cannot find module` or `command not found` | Run `npm run install:all` again |
| `npm test` seems stuck | The first run downloads MongoDB for tests; wait or check your internet |
| Uploaded images do not show | Make sure the backend is running (it serves `/uploads`) |
| Assistant says it is unavailable | Set `ANTHROPIC_API_KEY` and restart; look for `[AI]` messages in the backend terminal |
| Assistant says it is very busy | Provider rate or credit limit reached; wait, or check console.anthropic.com |
| Too many requests (429) | Rate limits protect login and AI; wait a few minutes |

## 14. Project status: what has and has not been verified

This project was generated in phases in an environment **without internet access**, so packages could not be installed and the application could not be run there.

**Verified while generating:**
- Every backend JavaScript file passes Node's syntax check.
- Every import in the backend and frontend points to a real file and export (checked with a script; the few warnings were confirmed by hand as false alarms).
- The date and stay rules (`backend/src/utils/dates.js`) were executed and behaved correctly, including month and year boundaries and the India time-zone midnight case.

**Not yet verified (please run locally):**
- `npm install` for all packages and versions
- The 108 backend and 18 frontend automated tests
- Running the website and the API, and every page in a browser
- The AI features with a real API key
- Deployment

Use [docs/TESTING.md](docs/TESTING.md) to run and record these checks, and fix any problems before submission or presentation. Do not describe the project as fully tested until you have run the tests yourself.

## Credits

- Sample photos: Unsplash (Unsplash License). Replace them with the hotel's own photos for real use.
- Hotel name, address, and contact details in the sample data are placeholders.
- Built as an academic project.
=======
# Hotel-management-web-application-using-MERN-stack
A full-stack Hotel Management System developed using the MERN Stack (MongoDB, Express.js, React.js, and Node.js). This project helps manage hotel bookings, room availability, customer details, and hotel operations through a user-friendly interface.
>>>>>>> 8271f54eb4fd7cc0e76f3f7984f346527b4183f1
