# MagentaPress

The public MagentaPress storefront, built with Next.js App Router, React, strict TypeScript and Tailwind CSS, backed by the **MagentaPress .NET API** (`../magenta-backend`) for authentication, catalogue, commerce and administration.

The project preserves the verified public catalogue: **72 books across 15 languages**, original public slugs, collected cover assets, content pages, and legacy redirects.

## Architecture

- **Storefront (this app)** — Next.js 16 App Router, React 19, strict TypeScript, Tailwind CSS 4, Lucide icons, Framer Motion, React Hook Form + Zod, Vitest, Playwright.
- **Backend (`../magenta-backend`)** — ASP.NET Core 8 REST API with JWT auth, EF Core (SQLite locally, SQL Server/Postgres in deployment), capability-gated admin endpoints and server-authoritative commerce. See its README for setup.

The browser never talks to the .NET API directly and never sees a token:

- All browser API calls go to the same-origin **BFF proxy** at `/api/b/*` (`src/app/api/b/[...path]/route.ts`).
- Login/register/refresh responses are turned into **httpOnly, SameSite cookies** by the proxy; the access token is attached as a Bearer header server-side only.
- Expired access tokens are refreshed with a single-flight rotating refresh token, transparently.
- The proxy adds frontend-side defenses: a custom-header CSRF check on mutations, per-IP sliding-window rate limits on auth and enquiry endpoints, a 1 MB body cap, a path allow-list, and a JWT capability check before any `/api/b/admin/*` call is forwarded.
- Public catalogue/content SSR reads the API directly (`src/lib/server/catalogue.ts`) with the bundled `research/data` snapshot as a render fallback.

## Prerequisites

- Node.js 20.9+ (22 recommended) and npm
- The MagentaPress backend running (see `../magenta-backend/README.md`; local default is SQLite at `http://localhost:5254`)
- A Chromium installation for browser tests

## Install and run locally

1. Start the backend (SQLite, zero setup):

   ```bash
   cd ../magenta-backend
   dotnet restore && dotnet run
   ```

   To load the full 72-book catalogue instead of the 3-sample seed, point the seeder at the bundled snapshot before the first run (and delete `magentapress.db` to reseed):

   ```bash
   Seed__CatalogueJsonPath="$(pwd)/../app/research/data/products.json" \
   Seed__CategoriesJsonPath="$(pwd)/../app/research/data/categories.json" \
   dotnet run
   ```

2. Start the storefront:

   ```bash
   npm ci
   cp .env.example .env.local   # API_BASE_URL must match the backend origin
   npm run dev
   ```

3. Open `http://localhost:3000`. The seeded admin is `admin@magentapress.local` / `ChangeMe!2026` (development only — change it before any shared use).

Useful routes:

- `/` — CMS-driven editorial homepage
- `/shop/books` — search, filter, sort, and pagination
- `/page/about` — combined About Us page (the press and Sri M)
- `/login` and `/register` — account flows
- `/cart` and `/checkout` — server-priced checkout workflow
- `/account` — orders, wishlist, addresses, settings, password change, and digital library
- `/admin` — capability-gated operations console

## Configuration

Only two variables are needed (`app/.env.example`):

- `NEXT_PUBLIC_SITE_URL` — public origin for metadata, sitemap and canonical URLs.
- `API_BASE_URL` — server-only origin of the .NET API (default `http://localhost:5254`).

Checkout uses the backend's configured payment provider (`Payments:Provider`); in development the `test` provider settles orders immediately.

## Production build

```bash
npm run typecheck
npm run build
npm start
```

The build statically generates the product paths plus the public content and storefront routes. The `/api/b/*` proxy and account/admin views remain server-only Node.js routes.

## Tests

```bash
npm run typecheck
npm test
npx playwright install chromium
npm run test:e2e   # expects the backend running on API_BASE_URL
```

To test an already running server:

```bash
PLAYWRIGHT_BASE_URL=http://localhost:3000 npm run test:e2e
```

The admin e2e flow uses `PLAYWRIGHT_ADMIN_EMAIL` / `PLAYWRIGHT_ADMIN_PASSWORD` (defaults: the seeded development admin).

## Research, design, and asset provenance

- `research/REVERSE_ENGINEERING_REPORT.md` — observed public routes, layouts, interactions, and migration decisions
- `research/ASSET_INVENTORY.md` — source mapping and rights caveat for every collected cover and brand asset
- `research/data/` — normalized structured source data (also used by the backend seeder)
- `docs/DESIGN_SYSTEM.md` — editorial tokens and responsive rules
- `docs/FEATURE_SPECIFICATION.md` — storefront and administration behavior

Migrated public content is not represented as newly authored MagentaPress content. Production reuse rights for source-owned assets must be confirmed by the owner.
# magenta-press-frontend
