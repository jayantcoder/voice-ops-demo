# Voice agent call log (demo)

A call-log dashboard for an AI voice agent that works for a lender or insurer: what happened on each call, the outcome, the transcript, and what needs a human follow-up.

**All data is generated.** No real customers, numbers or calls.

## What it shows

- **API routes in Node (Next.js route handlers):** filtering, sorting and pagination happen on the server
  - `GET /api/calls`: filters `q`, `workflow`, `outcome`, `language`, `from`, `to`; `sort`, `dir`, `page`, `pageSize`; `role`
  - `GET /api/calls/:id`: one call with its transcript
  - `GET /api/stats`: KPIs and calls per day by outcome, for the same filters
  - `GET /api/export`: the filtered list as CSV
- **Field-level masking by role:** the default *Agent view* masks phone numbers and surnames on the server, so the browser, the API response, the drawer and the CSV never contain them. *Admin view* shows everything.
- **Input handling:** unknown filter values are dropped, page sizes are capped, and CSV cells are quoted and protected against spreadsheet formulas (CSV injection).
- **URL state:** every filter, the sort, the page, the role and the open call live in the URL, so a view can be shared or reloaded.
- **UI:** KPI cards, a stacked bar chart in plain SVG (no chart library), a sortable and paginated table, and a transcript drawer (Esc closes it). Loading uses skeletons, and errors show a retry button.
- **Tests:** 12 Vitest tests for the query logic (filters, India-time day boundaries, sorting, masking, pagination, stats, CSV).

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # unit tests
npm run build      # production build
```

Needs Node 18.18 or newer.

## Deploy to Vercel

1. Push this folder to a new GitHub repository.
2. On vercel.com, choose **Add New → Project**, import the repository and click **Deploy**. No settings or environment variables are needed.

## Structure

```
app/
  page.tsx                 dashboard page
  api/calls/route.ts       list endpoint
  api/calls/[id]/route.ts  single call with transcript
  api/stats/route.ts       KPIs and chart data
  api/export/route.ts      CSV export
components/                Dashboard, Filters, KpiCards, OutcomeChart, CallsTable, TranscriptDrawer
lib/
  data.ts                  seeded mock data (same ids on every server)
  query.ts                 filtering, sorting, masking, stats, CSV
  query.test.ts            tests
```

Built by Jayant Tyagi.
