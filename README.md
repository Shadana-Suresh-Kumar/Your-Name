# Personal Portfolio Website — Full-Stack Engineering Project

A production-ready, responsive, mobile-first personal portfolio website built with **HTML, CSS, vanilla JavaScript, Node.js, Express.js, and MongoDB**. All portfolio content (profile, skills, and projects) is served dynamically from RESTful APIs, and the contact form validates input server-side, stores submissions in MongoDB, and sends server-side email notifications via Nodemailer.

---

## Features

- **Mobile-first responsive UI**: Clean dark interface built with mobile-first CSS (`min-width` breakpoints), accessible keyboard navigation, skip link, filter tabs for skills and projects, skill proficiency bars, and a native project details modal.
- **Dynamic backend-driven content**: Profile, social links, stats, skills, and projects are fetched live from MongoDB through Express REST APIs.
- **Full RESTful API with MVC layered architecture**: Clean separation across `config/`, `middleware/`, `validators/`, `routes/`, `controllers/`, `services/`, `models/`, and `utils/`.
- **Contact form with validation & anti-spam**: Field-level validation (client + server), character counter, honeypot field, rate limiting, MongoDB persistence, and structured error responses.
- **Server-side email integration**: Nodemailer SMTP service with reusable transporter, HTML + plain-text email templates, header-injection protection, HTML escaping, optional visitor auto-reply, and graceful fallback when SMTP isn't configured.
- **Secure configuration & hardening**: Strict Helmet Content-Security-Policy (CSP), timing-safe API key authentication for admin write endpoints, centralized env validation, request payload limits, CORS allow-list, and safe DOM rendering (no `innerHTML` injection).
- **Production deployment ready**: `Dockerfile`, `.dockerignore`, `render.yaml`, `Procfile`, reverse-proxy support (`TRUST_PROXY`), DB health check endpoint, and graceful shutdown (`SIGINT`/`SIGTERM`).

---

## Architecture

```text
personal-portfolio-fullstack/
├── public/
│   ├── css/style.css              # Mobile-first responsive styles
│   ├── js/app.js                  # Dynamic API client, filters, modal, form UX
│   └── index.html                 # Semantic, accessible HTML5 layout
├── scripts/
│   └── seed.js                    # Sample portfolio data seeder
├── src/
│   ├── app.js                     # Express application factory (CSP, CORS, routes)
│   ├── config/
│   │   ├── db.js                  # Mongoose connection manager
│   │   └── env.js                 # Centralized & validated environment config
│   ├── controllers/               # HTTP request/response handlers
│   ├── middleware/                # Auth, rate limiting, CORS, logging, errors
│   ├── models/                    # Mongoose schemas & indexes
│   ├── routes/                    # Express routers (/api/*)
│   ├── services/                  # Business logic & Nodemailer email service
│   ├── utils/                     # ApiError, asyncHandler, sanitization helpers
│   └── validators/                # Server-side input validators
├── tests/
│   └── validators.test.js         # Automated unit tests (node:test)
├── .dockerignore
├── .env.example
├── .gitignore
├── Dockerfile
├── Procfile
├── render.yaml
├── package.json
├── server.js                      # Entry point & graceful shutdown
└── README.md
```

---

## Quick Start (Local)

### Prerequisites
- Node.js 18+
- MongoDB running locally or a MongoDB Atlas cluster

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment variables
```bash
# macOS / Linux
cp .env.example .env

# Windows PowerShell
Copy-Item .env.example .env
```
Set `MONGODB_URI` (and optionally SMTP credentials & `ADMIN_API_KEY`) in `.env`. **Never commit `.env` to Git.**

### 3. Seed sample portfolio data
```bash
npm run seed
```
Edit `scripts/seed.js` with your real name, role, bio, links, projects, and skills before running `npm run seed`. (The seed script resets `profiles`, `projects`, and `skills` collections; it does not delete `contacts`.)

### 4. Run the application
```bash
# Development (with auto-reload)
npm run dev

# Production
npm start
```
Open `http://localhost:3000`.

### 5. Run tests & syntax checks
```bash
npm test
npm run check
```

---

## REST API Reference

### Public Endpoints
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Health check (DB state, email config status, uptime) |
| `GET` | `/api/profile` | Portfolio profile + computed project/skill counts |
| `GET` | `/api/projects` | List projects (`?featured=true`, `?category=...`, `?tech=...`, `?q=...`) |
| `GET` | `/api/projects/:id` | Get a single project by ObjectId |
| `GET` | `/api/skills` | List skills (`?category=...`, `?level=...`, `?grouped=true`) |
| `POST` | `/api/contact` | Validate, save message to MongoDB, and send SMTP email |

### Protected Admin Endpoints
Pass `ADMIN_API_KEY` via either `X-API-Key: <key>` or `Authorization: Bearer <key>`. If `ADMIN_API_KEY` is unset, these endpoints return `503 Service Unavailable`.

| Method | Endpoint | Description |
|---|---|---|
| `PUT` | `/api/profile` | Create or update portfolio profile |
| `POST` | `/api/projects` | Create a project |
| `PUT` | `/api/projects/:id` | Update a project |
| `DELETE` | `/api/projects/:id` | Delete a project |
| `POST` | `/api/skills` | Create a skill |
| `PUT` | `/api/skills/:id` | Update a skill |
| `DELETE` | `/api/skills/:id` | Delete a skill |
| `GET` | `/api/contact` | List contact messages (`?status=new\|read\|replied`, `?page=1&limit=20`) |
| `PATCH` | `/api/contact/:id` | Update message status (`new`, `read`, `replied`) |
| `DELETE` | `/api/contact/:id` | Delete a contact message |

---

## Environment Variables

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `MONGODB_URI` | Yes | — | MongoDB connection string |
| `PORT` | No | `3000` | HTTP server port |
| `NODE_ENV` | No | `development` | `development`, `production`, or `test` |
| `SITE_URL` | No | `http://localhost:3000` | Public site URL |
| `TRUST_PROXY` | No | `1` in prod | Proxy hops for accurate client IP rate limiting |
| `CORS_ORIGIN` | No | *(empty)* | Comma-separated allowed origins for cross-origin API access |
| `ADMIN_API_KEY` | No | *(empty)* | Enables protected admin CRUD & inbox endpoints |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_SECURE` | No | `587` / `false` | SMTP server details |
| `SMTP_USER` / `SMTP_PASS` / `SMTP_FROM` | No | — | Server-side SMTP credentials (use an app password for Gmail) |
| `CONTACT_RECEIVER` | No | — | Destination email address for contact notifications |
| `SEND_AUTO_REPLY` | No | `false` | Send automated confirmation email to the visitor |

---

## Production Deployment

### Option A: Vercel (Serverless API + Global CDN)
This project includes [vercel.json](vercel.json) and [api/index.js](api/index.js), which serve `public/` statically from Vercel's CDN and run `/api/*` through a cached serverless Express + Mongoose handler.

1. **Create a cloud database (MongoDB Atlas)** — local `127.0.0.1:27017` is unreachable from Vercel:
   - Create a free M0 cluster on [MongoDB Atlas](https://www.mongodb.com/atlas).
   - Add a database user and allow network access from `0.0.0.0/0` (required for Vercel's dynamic IPs).
   - Copy your `mongodb+srv://...` connection string.
2. **Push this project to GitHub** (ensure `.env` is ignored — already in `.gitignore`).
3. **Import into Vercel**:
   - Click **Add New → Project** in Vercel and select your repo.
   - Leave Build Command empty and Output Directory as default (`public`).
4. **Set Environment Variables** in Vercel (**Settings → Environment Variables**):
   - `NODE_ENV` = `production`
   - `MONGODB_URI` = your Atlas `mongodb+srv://...` URI
   - `ADMIN_API_KEY` = strong random secret (optional, enables admin CRUD API)
   - `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, `CONTACT_RECEIVER` (optional, enables email notifications)
5. **Seed your Atlas database once** from your local machine:
   ```powershell
   $env:MONGODB_URI="mongodb+srv://<user>:<password>@<cluster>.mongodb.net/personal_portfolio?retryWrites=true&w=majority"
   npm.cmd run seed
   ```
6. **Verify** `https://<your-project>.vercel.app/api/health` returns `"database": "connected"`.

### Option B: Render (Blueprint included)
1. Push this project to GitHub.
2. Create a MongoDB Atlas database and allow network access + create a DB user.
3. In Render, choose **New → Blueprint** and select the repo (`render.yaml` configures everything automatically).
4. Set `MONGODB_URI`, `SITE_URL`, and SMTP environment variables in Render's dashboard.
5. Run `npm run seed` once against the production URI to populate your initial data.

### Option C: Docker
```bash
docker build -t portfolio-app .
docker run -d -p 3000:3000 --env-file .env --name portfolio portfolio-app
```

### Option D: Railway / Heroku / VPS
A `Procfile` (`web: node server.js`) is included. Set `NODE_ENV=production`, `TRUST_PROXY=1`, `MONGODB_URI`, and SMTP variables in your platform dashboard, then start with `npm start`.
