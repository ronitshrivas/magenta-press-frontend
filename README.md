# MagentaPress

A complete editorial redevelopment of the public MagentaPress storefront, built with Next.js App Router, React, strict TypeScript, Tailwind CSS, Firebase, and server-authoritative commerce controls.

The project preserves the verified public catalogue: **72 books across 15 languages**, original public slugs, collected cover assets, content pages, public samples, and legacy redirects. Audio CD, DVD, USB, and Digital Download categories remain empty where the source catalogue did not establish products.

## Important operating modes

### Preview mode — default

Preview mode serves the verified public snapshot and keeps account, cart, wishlist, order, and administration changes only in the current browser. It is intended for design and workflow review.

- No cloud account is created.
- Preview orders are not sent to a store and no real payment is collected.
- Google sign-in is disabled because it requires Firebase Authentication.
- Password reset reports that email is unavailable; it never displays a false inbox-success state.
- Preview administration is explicitly identified as browser-local and does not grant a Firebase role.

### Firebase mode

Firebase mode enables Authentication, Firestore, Storage, Cloud Functions, custom-claim administration, authoritative checkout, and protected digital downloads. Production values and integrations must be configured and verified by the project owner.

No paid Firebase service has been enabled and no production deployment has been performed.

## Stack

- Next.js 16 App Router and React 19
- Strict TypeScript
- Tailwind CSS 4 with editorial design tokens
- Lucide React icons and Framer Motion dialogs/drawers
- React Hook Form and Zod
- Firebase Authentication, Firestore, Storage, Cloud Functions, App Check, Cloud Messaging, Admin SDK, and emulator support
- Vitest, Firebase Rules Unit Testing, and Playwright

## Prerequisites

- **Node.js 22** is recommended for the whole repository. The Next.js app supports Node.js 20.9 or later; Cloud Functions explicitly target Node.js 22.
- npm
- Java 21 for the Firebase CLI 15 Firestore and Storage emulators
- A Chromium installation for browser tests

Verify the local tools:

```bash
node --version
java -version
```

## Install and run the preview

```bash
npm ci
npm ci --prefix functions
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`.

The default `.env.example` selects preview mode. For a minimal preview, `.env.local` only needs:

```dotenv
NEXT_PUBLIC_DATA_MODE=preview
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_FIREBASE_PROJECT_ID=magentapress-local
PAYMENT_PROVIDER=disabled
ALLOW_EMULATOR_PAYMENT=false
```

Useful preview routes:

- `/` — CMS-driven editorial homepage
- `/shop/books` — search, filter, sort, and pagination
- `/samples` — verified public audio/video samples
- `/login` and `/register` — local preview account flows
- `/cart` and `/checkout` — preview order workflow
- `/account` — orders, wishlist, addresses, settings, and digital library
- `/admin` — preview administration after local sign-in

## Production build

```bash
npm run typecheck
npm run typecheck --prefix functions
npm run build
npm start
```

The build statically generates all 72 migrated product paths plus the public content and storefront routes. Payment, administration, and download endpoints remain server-only Node.js routes.

## Firebase setup

Perform these steps only in the intended Firebase project. Creating or enabling billable resources requires the owner's explicit approval.

1. Create/select a Firebase project and register a web app.
2. Enable Email/Password and, optionally, Google in Firebase Authentication.
3. Create Firestore and Storage resources in approved regions.
4. Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_DATA_MODE=firebase`.
5. Fill the `NEXT_PUBLIC_FIREBASE_*` web-app values. These identify the client app; they are not administrative credentials.
6. Configure server credentials through Application Default Credentials where possible. For an explicitly managed service-account environment, set `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY` only on the server.
7. Set `FIREBASE_STORAGE_BUCKET` for protected downloads.
8. Remove every emulator-host variable for a real environment.
9. Seed the migrated catalogue and configure at least one administrator as described below.

Never expose a service-account private key through a `NEXT_PUBLIC_*` variable, client bundle, screenshot, log, or committed file.

### Local emulators

Use Java 21 and start the emulators from the project root:

```bash
npm run emulators
```

Default ports are declared in `firebase.json`:

- Authentication: 9099
- Cloud Functions: 5001
- Firestore: 8080
- Storage: 9199
- Emulator UI: 4000

For a Firebase-mode browser connected to those emulators, configure:

```dotenv
NEXT_PUBLIC_DATA_MODE=firebase
NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099
NEXT_PUBLIC_FIRESTORE_EMULATOR_HOST=127.0.0.1:8080
NEXT_PUBLIC_FIREBASE_STORAGE_EMULATOR_HOST=127.0.0.1:9199
NEXT_PUBLIC_FUNCTIONS_EMULATOR_HOST=127.0.0.1:5001
FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099
FIRESTORE_EMULATOR_HOST=127.0.0.1:8080
FIREBASE_STORAGE_EMULATOR_HOST=127.0.0.1:9199
STORAGE_EMULATOR_HOST=127.0.0.1:9199
```

Next.js loads `.env.local` for the app. The standalone seed and role scripts do not promise automatic dotenv loading; export the intended environment in the shell before running them.

### Seed migrated content

With emulator variables exported:

```bash
npm run seed
```

The script seeds 72 products, five category records, public content pages, homepage CMS defaults, and public shipping defaults. Unknown source stock remains `null` with inventory tracking disabled rather than being invented.

Production seeding is deliberately blocked unless both real Admin credentials and this explicit override are present:

```bash
SEED_PRODUCTION=I_UNDERSTAND_PRODUCTION_SEED npm run seed
```

That override is a safeguard, not authorization. Review and back up the target project before any intentional migration.

### Assign an administrator

First create the user through the normal registration flow, then run:

```bash
npm run admin:role -- user@example.com admin
```

Available roles:

- `super_admin`
- `admin`
- `product_manager`
- `order_manager`
- `content_manager`

The script sets a Firebase Auth custom claim and writes display metadata to `adminUsers`. The custom claim—not the metadata document or browser state—is authoritative. Existing users must refresh their ID token or sign in again.

Production role changes additionally require `ALLOW_PRODUCTION_ROLE_CHANGE=yes`. Use that override only for an owner-approved role change.

## Payments and inventory

### Disabled by default

`PAYMENT_PROVIDER=disabled` prevents payment-order creation. Preview mode can create a browser-local pending order without representing it as a real purchase.

### Emulator-only completion

For local integration testing only:

```dotenv
PAYMENT_PROVIDER=emulator
ALLOW_EMULATOR_PAYMENT=true
NEXT_PUBLIC_ALLOW_EMULATOR_PAYMENT=true
```

The Cloud Function also requires `FUNCTIONS_EMULATOR=true`, supplied by the Functions emulator. Do not enable these switches in a deployed environment.

### Razorpay

For an approved Razorpay environment:

1. Configure `PAYMENT_PROVIDER=razorpay` and the non-secret `RAZORPAY_KEY_ID` for Cloud Functions.
2. Store `RAZORPAY_KEY_SECRET` and `RAZORPAY_WEBHOOK_SECRET` with Firebase Functions secret management.
3. Configure the webhook endpoint for the deployed `razorpayWebhook` function in `asia-south1`.
4. Subscribe to `payment.captured` and `payment.failed`.
5. Test provider order creation, callback verification, webhook handling, duplicate delivery, failure, and reservation release with Razorpay test credentials before considering live keys.

The server recomputes product prices and shipping from Firestore. Client-submitted totals are not accepted. Tracked stock is reserved transactionally with the pending order. Provider setup failure, payment failure, and eligible unpaid cancellation release the reservation idempotently. A browser callback cannot mark an order paid without HMAC verification; webhooks use the raw request body and `paymentEvents` for deduplication.

No live Razorpay transaction has been performed in this preview.

## Private digital files

Purchased files belong under `private-purchases/` and must be uploaded through a trusted owner-controlled Admin process. Direct client reads and writes are denied.

A successful request to create a download verifies the signed-in user, order ownership, successful payment, digital-item membership, and an approved private path. It returns a same-origin, 60-second, single-use ticket URL. The server consumes the ticket transactionally and streams the file with private no-store headers. Ticket documents and their Storage paths are not client-readable.

The public samples under `/samples` are separate from purchased files. No private purchased content is bundled in this repository.

## App Check and messaging

Set `NEXT_PUBLIC_FIREBASE_APPCHECK_SITE_KEY` to configure reCAPTCHA v3 in the browser. Set `REQUIRE_APP_CHECK=true` for supported callable Functions only after valid App Check tokens have been verified in the target environment.

The order-notification Function can send to a user's stored FCM tokens. Configure Cloud Messaging and token collection only with the required user permission; do not treat unread notification delivery as proof that push messaging is configured.

## Tests

```bash
npm run typecheck
npm test
npm run test:rules
npm run typecheck --prefix functions
npx playwright install chromium
npm run test:e2e
```

To use an existing Chromium binary:

```bash
PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium npm run test:e2e
```

To test an already running production server:

```bash
PLAYWRIGHT_BASE_URL=http://localhost:3000 npm run test:e2e
```

See `TESTING_REPORT.md` for the actual verification results and remaining integration limitations.

## Security rules and deployment preparation

The default-deny rules are in `firestore.rules` and `storage.rules`; composite indexes are in `firestore.indexes.json`. Do not weaken them to make a client query succeed. Add the required index or use an authorized server path instead.

Before any owner-approved production rollout:

1. Confirm ownership and reuse rights for all migrated text, covers, logos, samples, and brand assets.
2. Validate the seeded catalogue, price, language, availability, and unknown-inventory handling against current business records.
3. Configure real shipping zones/rules and disable preview PIN acceptance.
4. Verify administrative custom claims and least-privilege access for every role.
5. Verify Firebase rules tests and production browser workflows.
6. Configure App Check, secrets, Storage bucket, payment webhook, monitoring, backups, and alerting.
7. Run end-to-end Razorpay test-mode and private-download integration tests in a non-production project.
8. Review dependency advisories again and apply nonbreaking updates.
9. Set `NEXT_PUBLIC_SITE_URL` to the approved public origin and validate metadata, sitemap, robots, redirects, and image caching.
10. Prepare Firebase App Hosting for the Next.js server and deploy Firestore indexes/rules, Storage rules, and Functions only after approval.

Do not run a production deploy command from the preview environment. Saving a website preview version is not publishing.

## Research, design, and asset provenance

- `research/REVERSE_ENGINEERING_REPORT.md` — observed public routes, layouts, interactions, and migration decisions
- `research/ASSET_INVENTORY.md` — source mapping and rights caveat for every collected cover and brand asset
- `research/data/` — normalized structured source data
- `docs/DESIGN_SYSTEM.md` — editorial tokens and responsive rules
- `docs/FEATURE_SPECIFICATION.md` — storefront and administration behavior
- `docs/FIREBASE_ARCHITECTURE.md` — collections, authorization, transactions, and secret boundaries

Migrated public content is not represented as newly authored MagentaPress content. Newsreader and Roboto are loaded through `next/font/google`; Lucide provides interface icons. Production reuse rights for source-owned assets must be confirmed by the owner.
