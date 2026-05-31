---
name: Admin panel architecture
description: How the Engriva admin panel is structured — auth, sections, API routes, and seeding.
---

## Admin auth
- Token stored in `localStorage` as `engriva_admin_token` (separate from user auth `engriva_auth_token`)
- Admin table: `adminUsersTable` / `adminSessionsTable` (in `lib/db/src/schema/admin.ts`)
- Routes: `POST /api/admin/login`, `GET /api/admin/verify`, `POST /api/admin/logout`
- Middleware: `artifacts/api-server/src/middlewares/adminAuth.ts` → `requireAdminAuth`
- Seed: `index.ts` calls `seedAdminUser("engrivaofficial@gmail.com", "Engriva@Official2024")` on startup

**Why:** Admin auth is intentionally separate from user auth (different table, different token prefix) so admin sessions don't mix with customer sessions.

## Section components
All in `artifacts/engriva/src/components/admin-sections/`:
- `overview.tsx` — dashboard stats, recent orders, auto-refresh 30s
- `users.tsx` — list/block/unblock/delete/role users
- `products.tsx` — full CRUD (add, edit, delete) with category dropdown
- `orders.tsx` — real-time orders (15s poll), status management, create order modal
- `support.tsx` — support queries with reply, status update
- `offers.tsx` — offer CRUD
- `discount-codes.tsx` — discount code CRUD with activate/deactivate toggle
- `reports.tsx` — Recharts bar chart, period selector (daily/weekly/monthly/annual/custom date range)

## API routes
All under `/api/admin/*`, protected by `requireAdminAuth` middleware:
- `admin-users.ts` → GET/PATCH/:id/DELETE/:id
- `admin-orders.ts` → GET/GET:id/POST/PATCH/:id/DELETE/:id
- `admin-support.ts` → GET/GET:id/POST/POST:id/reply/PATCH:id/status/DELETE/:id
- `admin-products.ts` → GET/POST/PUT/:id/DELETE/:id
- `admin-offers.ts` → GET/POST/PUT/:id/DELETE/:id
- `admin-discount-codes.ts` → GET/POST/PUT/:id/DELETE/:id
- `admin-reports.ts` → GET /admin/dashboard, GET /admin/reports?period=&from=&to=

## DB schema added
- `orders` + `order_items` tables
- `support_queries` table
- `discount_codes` table
- `users` updated: added `blocked` (boolean) + `role` (text, default 'customer') columns
