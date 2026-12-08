# OC19 LOUNGE — Hostel Booking App

A full-stack web app for **OC19 LOUNGE**, a hostel in Dakar, Senegal.
Visitors see the rooms, guests create an account and send booking requests, and the admin confirms or cancels them.

| Part | Technology | Hosted on |
|---|---|---|
| Frontend | React 19 + Vite | Render (Static Site) |
| Backend | Node.js + Express 5 (REST API) | Render (Web Service) |
| Database | SQLite (libSQL) through the **Drizzle ORM** | Turso (online), a local file (on your computer) |
| Auth | bcrypt passwords, JWT access token + refresh token cookie, roles | — |

**Live app:** `https://oc19-lounge.onrender.com` · **API:** `https://oc19-lounge-api.onrender.com/api/health`

---

## What the app does

| Who | Can do |
|---|---|
| Visitor (not logged in) | See the rooms and prices. Create an account. |
| Guest (`role: "guest"`) | Book a room (dates + number of guests). See and cancel **their own** bookings. |
| Admin (`role: "admin"`) | See **all** bookings, confirm or cancel them. Add and delete rooms. |

---

## How it works

```
React (Render static site)  ──HTTP + JSON──►  Express API (Render web service)  ──Drizzle ORM──►  Database (Turso)
```

1. **React asks.** Every request goes through `client/src/api.js` (`apiFetch`).
2. **The Render static site forwards** every `/api/...` request to the API (the rewrite in `render.yaml`). On your computer, Vite does the same job (`client/vite.config.js`).
3. **Express checks and acts.** Middleware logs the request, parses JSON, then checks who you are (`requireAuth`) and what you may do (`requireRole`). The route validates the data and answers with the right status code.
4. **Drizzle talks to the database.** The tables are described once in `server/src/db/schema.js`. Drizzle writes the SQL, always with placeholders, so there is no SQL injection.

### Authentication (who are you?) and authorization (what may you do?)

- **Register / login:** the password is hashed with **bcrypt** (salted, slow). The database stores only `passwordHash`, never the password.
- After login the server sends two things:
  - an **access token** (a JWT, valid 15 min) → kept in React memory and sent as `Authorization: Bearer <token>`;
  - a **refresh token** (random string, valid 7 days) → stored in the database and in an **httpOnly cookie** that JavaScript cannot read.
- When the access token expires, `apiFetch` gets a `401`, calls `/api/auth/refresh` once, and retries. The user notices nothing. Each refresh token works only once (rotation).
- On page reload, the app calls `/api/auth/refresh`, so the user stays logged in.
- **Logout** deletes the refresh token from the database: the user is really logged out.
- **401 vs 403:** `401` = "I don't know who you are" (no or bad token). `403` = "I know you, but you are not allowed" (a guest trying an admin route, or someone cancelling another person's booking).
- Login errors use one message ("Invalid email or password") so nobody can find out which emails have accounts.

### Database tables (`server/src/db/schema.js`)

| Table | Columns |
|---|---|
| `users` | id, name, email (unique), password_hash, role |
| `rooms` | id, name, description, price, image |
| `bookings` | id, user_id → users, room_id → rooms, check_in, check_out, guests, status |
| `refresh_tokens` | token, user_id → users, expires_at |

When the server starts it runs the **migrations** (`server/drizzle/`) to create the tables, then adds the 2 starting rooms and the admin account (`server/src/db/seed.js`).

---

## API

Every error has the same shape: `{ "error": { "code": "...", "message": "...", "details": { ... } } }`

| Method | Endpoint | Who | Responses |
|---|---|---|---|
| GET | `/api/health` | Anyone | 200 |
| POST | `/api/auth/register` | Anyone | 201, 409 email taken, 422 |
| POST | `/api/auth/login` | Anyone | 200, 401 |
| POST | `/api/auth/refresh` | Refresh cookie | 200, 401 |
| POST | `/api/auth/logout` | Anyone | 204 |
| GET | `/api/auth/me` | Logged in | 200, 401 |
| GET | `/api/rooms` | Anyone | 200 |
| GET | `/api/rooms/:id` | Anyone | 200, 404 |
| POST | `/api/rooms` | Admin | 201, 401, 403, 422 |
| DELETE | `/api/rooms/:id` | Admin | 204, 401, 403, 404 |
| GET | `/api/bookings` | Logged in (admin: all, guest: own) | 200, 401 |
| POST | `/api/bookings` | Logged in | 201, 401, 404, 422 |
| PATCH | `/api/bookings/:id` | Admin (`{ "status": "confirmed" }`) | 200, 403, 404, 422 |
| DELETE | `/api/bookings/:id` | Owner or admin | 204, 403, 404 |

Unknown endpoint → `404`. Broken JSON → `400`. Unexpected error → `500` (details only in the server log).

---

## Project structure

```
oc19-lounge-app/
├── render.yaml                Render Blueprint: creates the API and the static site
├── client/                    React frontend (Render static site)
│   ├── vite.config.js         forwards /api to localhost:3000 in development
│   ├── public/images/         room photos
│   └── src/
│       ├── main.jsx           starts React
│       ├── App.jsx            header, current user, which page to show
│       ├── api.js             apiFetch, refresh, readError
│       ├── styles.css
│       └── pages/
│           ├── Home.jsx       hero, rooms, booking form, about, contact
│           ├── Login.jsx      log in / create account
│           ├── MyBookings.jsx a guest's bookings
│           └── Admin.jsx      all bookings + manage rooms
└── server/                    Express API (Render web service)
    ├── drizzle.config.js      where drizzle-kit finds the schema
    ├── drizzle/               generated migrations (committed to Git)
    ├── .env.example           the settings to copy into .env
    └── src/
        ├── server.js          middleware → routes → 404 → error handler → listen
        ├── utils.js           sendError
        ├── db/
        │   ├── schema.js      the tables (Drizzle)
        │   ├── index.js       database connection
        │   └── seed.js        starting rooms + admin account
        └── routes/
            ├── auth.js        register, login, refresh, logout, me, requireAuth, requireRole
            ├── rooms.js       room routes
            └── bookings.js    booking routes
```

---

## Run it on your computer

You need **Node.js 20.6 or newer**.

**1. Backend** (terminal 1):

```bash
cd server
npm install
cp .env.example .env
```

Open `server/.env` and set `JWT_SECRET` to a long random string. You can generate one with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Then start the API at http://localhost:3000:

```bash
npm run dev
```

**2. Frontend** (terminal 2):

```bash
cd client
npm install
npm run dev
```

Open http://localhost:5173. Log in as admin with `ADMIN_EMAIL` / `ADMIN_PASSWORD` from your `.env`, or create a guest account.

**Changing the tables:** edit `server/src/db/schema.js`, run `npm run db:generate` in `server/`, and restart the server. It applies the new migration on its own. Never change the tables by hand.

---

## Deploy it on the web

Do the steps in this order. Each one needs the address from the step before.

### Step 0: Put the code on GitHub

Create an empty repository on GitHub (for example `oc19-lounge-app`), then in the `oc19-lounge-app` folder:

```bash
git remote add origin https://github.com/YOUR-USERNAME/oc19-lounge-app.git
```

```bash
git push -u origin main
```

### Step 1: Database on Turso (free)

Render's free disk is erased on every restart, so the database must live somewhere else.

1. Sign up at https://turso.tech and create a database (for example `oc19`).
2. Copy its URL (`libsql://oc19-yourname.turso.io`).
3. Create a token for it and copy that too.

### Step 2: Frontend AND backend on Render (free)

The file `render.yaml` (a Render **Blueprint**) describes both services, so Render creates them together:

| Service | Render type | Folder | What it runs |
|---|---|---|---|
| `oc19-lounge-api` | Web Service (Node, free) | `server/` | `npm install`, then `npm start` |
| `oc19-lounge` | Static Site (free) | `client/` | `npm install && npm run build`, publishes `dist/` |

1. On https://render.com: **New → Blueprint** → connect your GitHub repository. Render reads `render.yaml`.
2. Render asks for the secret values (`JWT_SECRET` is generated for you):

| Key | Value |
|---|---|
| `DATABASE_URL` | your Turso URL `libsql://...` |
| `DATABASE_AUTH_TOKEN` | your Turso token |
| `ADMIN_EMAIL` | the admin's email |
| `ADMIN_PASSWORD` | a strong admin password |
| `CLIENT_ORIGIN` | the frontend URL: `https://oc19-lounge.onrender.com` |

3. Click **Apply**. Wait until both services show **Live**.
4. Check the addresses Render gave you on each service's page:
   - API: `https://oc19-lounge-api.onrender.com/api/health` should show `{"status":"ok"}`.
   - If Render added letters to a name (because it was taken), put the real API URL in the `routes` rewrite of `render.yaml` and the real frontend URL in `CLIENT_ORIGIN`. Commit and push: Render redeploys on its own.
5. Open the frontend URL. The static site forwards every `/api/...` request to the API (the rewrite in `render.yaml`), so the browser only talks to one site.

> **Note:** Render's free server goes to sleep after 15 minutes without traffic. The first visit after that can take up to a minute while it wakes up. If the rooms don't load, wait and refresh.

---

## Security checklist (Lecture 12)

- [x] Passwords hashed with bcrypt, never returned by the API
- [x] Secrets (`JWT_SECRET`, database token, admin password) in `.env` / Render, never in Git
- [x] Short access token (15 min) + refresh token stored on the server (real logout)
- [x] Refresh cookie: `httpOnly`, `secure` in production, `sameSite: strict`, path `/api/auth`
- [x] Same error message for a wrong email or a wrong password
- [x] Permissions checked on the server (`requireAuth`, `requireRole`, ownership check)
- [x] Data validated in React **and** again on the server
- [x] CORS allows one exact origin with `credentials: true`, never `*`
- [x] HTTPS online (Render gives it for free)
