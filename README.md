# Reliant Housing - React SSR (Full-Stack with PostgreSQL)

Modern full-stack React Server-Side Rendered (SSR) web application built with **React 19**, **React Router v7 SSR**, **Tailwind CSS**, and **PostgreSQL**.

---

## 🌟 Highlights & Migration Overview

1. **Full-Stack React SSR**:
   - Built with React Router v7 SSR (`ssr: true`), delivering pre-rendered HTML for instant loading, Core Web Vitals performance, and SEO indexing.
   - Dynamic meta tags generation for projects, blog articles, and pages directly from server loaders.

2. **PostgreSQL Database**:
   - Replaced MongoDB with PostgreSQL (using `pg` connection pool and `JSONB` for rich structured models).
   - Seeded and synchronized with all backed-up live data.

3. **Data Backup**:
   - Backed up all data from live API and backups into `data-backup/`:
     - **Projects**: 8 projects (including rich models for Felecia and Floresta).
     - **Blogs**: 50 full articles with content and metadata.
     - **Events**: 3 events and galleries.
     - **Careers**: 17 job openings and dynamic sections.
     - **Form Submissions**: 1,200 leads and enquiry submissions.
     - **Admin**: Credentials configured.

4. **Self-Contained Unified Architecture**:
   - No separate backend Express server required.
   - REST API resource routes (`/api/*`) are handled natively by React Router v7 server loaders and actions with PostgreSQL.

---

## 🚀 Getting Started

### 1. Environment Configuration

Create or update `.env` in the project root:

```env
DATABASE_URL=postgresql://user:password@localhost:5432/relianthousing
JWT_SECRET=<generate-a-long-random-secret>
PORT=3000
VITE_API_BASE_URL=/api
VITE_RECAPTCHA_SITE_KEY=<Google-reCAPTCHA-v3-site-key>
RECAPTCHA_SECRET_KEY=<Google-reCAPTCHA-v3-secret-key>
```

Both reCAPTCHA keys are required: the site key is embedded in the frontend at
build time, and the secret key must be available to the server at runtime. Form
submissions are rejected when the secret is missing, the token cannot be
verified, or the v3 score is below `0.5`. Never expose the secret key in a
`VITE_*` variable.

For Docker deployments, pass the public key as a build argument and provide the
remaining server variables through the container runtime environment:

```sh
docker build --build-arg VITE_RECAPTCHA_SITE_KEY="$VITE_RECAPTCHA_SITE_KEY" -t reliant-housing .
```

At minimum, production needs `DATABASE_URL`, a strong `JWT_SECRET`, and
`RECAPTCHA_SECRET_KEY` at runtime. Configure `SMTP_USER` and `SMTP_PASS` if
email notifications are required. The deployment platform must set these
variables in its build/runtime settings; the local `.env` file is excluded from
Docker build context.

Form notification email goes to `NOTIFICATION_EMAIL`, then `SMTP_TO`, then
`info@relianthousing.in`. Vendor registration email goes only to
`VENDOR_NOTIFICATION_EMAIL`; configure it in the server environment to enable
vendor notification delivery.

### 2. Database Migration & Seeding

Ensure PostgreSQL is running, then run the seeding script:

```bash
node scripts/seed-pg.js
```

### 3. Development Server

Start the development server with Hot Module Replacement:

```bash
npm run dev
```

### 4. Production Build & Start

Compile client and server bundles:

```bash
npm run build
npm start
```

---

## 📁 Project Structure

```
relianthousing.in/
├── app/
│   ├── api/            # Client-side API client (axios instance)
│   ├── components/     # UI components (Navigation, Footer, Hero, Modals, Forms)
│   ├── data/           # Static data (carousels, testimonials, job fixtures)
│   ├── hooks/          # React hooks (useRecaptcha, etc.)
│   ├── lib/
│   │   ├── db.server.ts # Server-only PostgreSQL queries and connection pool
│   │   ├── gtag.ts     # Google Tag Analytics
│   │   ├── utm.ts      # Google Ads & UTM parameter tracking
│   │   └── utils.ts    # Utility functions
│   ├── pages/          # Page implementations (admin, legal, public pages)
│   ├── routes/         # React Router SSR routes & REST API endpoints
│   │   ├── api/        # REST APIs (projects, blogs, careers, events, forms, auth)
│   │   ├── home.tsx    # SSR Index route
│   │   ├── projects.tsx # Projects list route
│   │   ├── project-detail.tsx # Project detail route with dynamic SEO tags
│   │   ├── blogs.tsx   # Blog list route
│   │   ├── blog-dispatcher.tsx # Blog detail & pagination route
│   │   └── ...
│   ├── root.tsx        # HTML document layout, GTM, global meta, fonts
│   ├── routes.ts       # Central route configuration
│   └── app.css         # Theme styles & Tailwind CSS
├── data-backup/        # JSON backups of all live data
├── public/             # Static public assets (favicons, images, brochures, uploads)
└── scripts/
    └── seed-pg.js      # PostgreSQL table creation and data seed script
```

---

## 🔌 API Endpoints (PostgreSQL Backed)

| Endpoint | Method | Description |
|---|---|---|
| `/api/projects` | GET, POST | List all projects / Create project |
| `/api/projects/:slug` | GET, PUT, DELETE | Get project by slug / Update / Delete |
| `/api/blogs` | GET, POST | Paginated blog list with filters / Create blog |
| `/api/blogs/:slug` | GET, PUT, DELETE | Get blog by slug (increments views) / Update / Delete |
| `/api/careers` | GET, POST | Active career openings / Create career |
| `/api/events` | GET, POST | Events & Gallery / Create event |
| `/api/forms/submit` | POST | Form enquiry submission & CRM dispatch |
| `/api/forms` | GET | List form responses (Admin) |
| `/api/forms/export` | GET | Export form responses as Excel (`.xlsx`) |
| `/api/admin/login` | POST | Admin login authentication (JWT) |
| `/api/admin/change-password` | POST | Admin password change |
| `/api/upload` | POST | File / image upload handler |

### CRM delivery troubleshooting

Form submissions and their pending notification states are saved atomically in PostgreSQL. The submit API returns HTTP 201 immediately after validation and the database insert, with notification states `pending` or `skipped` rather than synchronous delivery outcomes. Website CRM, Google CRM and email are tracked separately in `form_responses.crm_delivery`. The long-running Node worker starts via `npm start`, wakes after submissions and scans pending rows every two seconds, including after a restart. Each destination processes up to three leads concurrently, using atomic database claims so multiple replicas cannot deliver the same destination concurrently. Older submissions are marked untracked rather than automatically replayed. The Form Responses admin page exposes delivery status, error code, attempt count, duration, and a per-destination Retry action. Verify a lead is missing in that CRM before retrying (including untracked or uncertain deliveries). Successful destinations cannot be resent through the retry API.

- `CRM_REQUEST_TIMEOUT_MS` controls the per-attempt deadline (default 12000 ms, clamped to 1000–30000 ms).
- One automatic retry (750 ms delay) is allowed for recognized pre-request connection errors only. HTTP failures, response timeouts and socket failures are not automatically retried because a POST may already have created a lead.
- Logs in Dokploy are JSON events with `leadId`, `dispatchId`, `target`, attempt, endpoint host/path, HTTP status, elapsed time, network error codes and nested causes. Raw lead payloads and response bodies are not logged.
- A crash or database update failure after sending can leave a delivery in `sending`; after five minutes an admin may retry only after checking CRM. Only pending rows are automatically picked up; interrupted or ambiguous sends are intentionally not automatically replayed. CRM-side or SMTP idempotency is not assumed.
- `POST /api/forms/:id/crm-retry` requires admin authentication and JSON `{"target":"website","verifiedMissing":true}` (or `"google"` / `"email"`). Verify the destination did not receive the notification before retrying. Non-applicable and already-sent deliveries are blocked.

From the deployed application container, probe CRM without creating any lead:

```sh
node -e "fetch('https://crm.relianthousing.in/enquirytool/api/websiteform/leads/create',{method:'HEAD',signal:AbortSignal.timeout(12000)}).then(r=>console.log(r.status)).catch(e=>console.error(e,e.cause))"
```

A 405 response still proves the connection worked; the endpoint may only accept POST.
