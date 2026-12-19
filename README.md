# Voice agent call log (demo)

A call-log dashboard for an AI voice agent working for a lender or insurer: what happened on each call, the outcome, the transcript, and what needs a human follow-up.

**All data is generated.** No real customers, numbers or calls.

## What it shows

- **Server-side filtering, sorting and pagination** in Next.js route handlers:
  - `GET /api/calls`: filters `q`, `workflow`, `outcome`, `language`, `from`, `to`; `sort`, `dir`, `page`, `pageSize`
  - `GET /api/calls/:id`: one call with its transcript
  - `GET /api/stats`: KPIs and calls per day by outcome, for the same filters
  - `GET /api/export`: the filtered list as CSV
  - `GET | POST | DELETE /api/session`: current role, admin sign-in, sign-out
- **Field-level masking decided by the server.** Every request is an _agent_ unless it carries a valid session cookie, and agents never receive full phone numbers or surnames: not in the API, the drawer or the CSV. Nothing in the URL or request body can change the role.
- **UI:** KPI cards, a stacked bar chart in plain SVG, a sortable and paginated table, a transcript drawer (Esc closes it), loading skeletons, errors with retry. Every filter lives in the URL, so a view can be shared or reloaded.

## Security

- **Session:** an HMAC-SHA256-signed cookie (`httpOnly`, `SameSite=Lax`, `Secure` in production, 8 hours). The signature is checked in constant time, and anything invalid or expired falls back to the agent role (fail closed).
- **Admin sign-in:** needs `DEMO_ADMIN_PASSCODE`, compared in constant time, and limited to 5 attempts a minute per IP (`429` with `Retry-After`).
- **CSRF:** sign-in and sign-out refuse requests whose `Origin` isn't this site, on top of `SameSite=Lax`.
- **Content-Security-Policy** with a fresh nonce per request (`middleware.ts`): only this app's scripts run. Plus `nosniff`, `X-Frame-Options: DENY`, a strict referrer policy, and no `X-Powered-By`.
- **Input handling:** unknown filter values are dropped, page sizes are capped, and CSV cells are quoted and protected against spreadsheet formulas.
- **Secrets:** production refuses to sign sessions without `SESSION_SECRET` and `DEMO_ADMIN_PASSCODE`.

> This is demo auth. In a real product the role would come from the company's identity provider (SSO), and the rate limiter would use a shared store such as Redis, because each serverless instance keeps its own counts.

## Quality

- **Unit tests (Vitest, 16):** filters, India-time day boundaries, sorting, masking, pagination, stats, CSV, sessions, passcode, rate limiter.
- **End-to-end tests (Playwright, 5):** masking in the agent view, URL filters and the drawer, admin sign-in and sign-out, the role can't be forced from the URL or a cross-site request, masked CSV. They also fail on any console error, which catches CSP violations.
- **ESLint** (Next.js + TypeScript rules, zero warnings), **Prettier**, strict TypeScript.
- **CI (GitHub Actions):** format, lint, type check, unit tests, build and e2e on every push and pull request. Actions are pinned to commit SHAs.
- Dependencies are pinned to exact versions, with a lockfile.

## Run it

```bash
npm install
cp .env.example .env.local   # optional in development
npm run dev                  # http://localhost:3000 (admin passcode in dev: admin-demo)
npm run check                # format, lint, type check, unit tests
npm run build && npm run test:e2e   # first time: npx playwright install chromium
```

Needs Node 18.18 or newer.

## Deploy to Vercel

1. Push this folder to a new GitHub repository.
2. On vercel.com: **Add New → Project**, import the repository.
3. Under **Environment Variables**, add:
   - `SESSION_SECRET`: 32+ random characters, from `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`
   - `DEMO_ADMIN_PASSCODE`: 8+ characters. Share it with whoever should see the admin view.
4. Click **Deploy**.

## Structure

```
app/
  page.tsx                   dashboard page
  api/calls/route.ts         list endpoint
  api/calls/[id]/route.ts    single call with transcript
  api/stats/route.ts         KPIs and chart data
  api/export/route.ts        CSV export
  api/session/route.ts       role, sign-in, sign-out
components/                  Dashboard, Filters, KpiCards, OutcomeChart, CallsTable, TranscriptDrawer, RoleSwitch
lib/
  data.ts                    seeded mock data (same ids on every server)
  query.ts                   filtering, sorting, masking, stats, CSV
  session.ts                 signed session cookie, passcode, origin check
  rate-limit.ts              in-memory rate limiter
  *.test.ts                  unit tests
e2e/                         Playwright tests
middleware.ts                Content-Security-Policy with a nonce
```

Built by Jayant Tyagi.
