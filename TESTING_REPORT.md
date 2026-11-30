# MagentaPress Testing Report

Verified: 2026-11-24. This report distinguishes executed checks from integrations that still require owner-configured services.

## Final result summary

| Check | Result |
|---|---|
| Application strict TypeScript | Passed |
| Cloud Functions strict TypeScript | Passed |
| Unit tests | **8 passed** across 2 files |
| Firestore and Storage rules tests | **11 passed** across 2 files |
| Playwright workflows against production build | **4 passed** |
| Production build | Passed; 119 static pages generated, including all 72 product paths |
| Production responsive audit | **36 route/viewport checks passed** |
| Main app production dependency audit | **0 known vulnerabilities** |
| Cloud Functions production dependency audit | **0 known vulnerabilities** |

## Commands executed

```bash
npm run typecheck
npm test
npm run test:rules
npm run typecheck --prefix functions
npm run build
PLAYWRIGHT_BASE_URL=http://localhost:3001 npm run test:e2e
npm audit --omit=dev
npm audit --omit=dev --prefix functions
```

Browser tests used the installed system Chromium through `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium`. The Firestore and Storage tests ran in Firebase CLI emulators with Java 21.

## Unit coverage

`tests/unit/commerce.test.ts` verifies:

- Integer minor-unit cart arithmetic
- Base shipping and free-shipping thresholds
- Quantity and tracked-stock bounds
- Legal and backward order-state transitions
- PIN serviceability without assuming unknown production coverage
- Real product filtering, sorting, and deterministic search matching

`tests/unit/payment-security.test.ts` verifies:

- Razorpay callback HMAC against a fixed known test vector
- Matching-signature acceptance
- Invalid-signature rejection
- Safe rejection of differently sized signatures

## Emulator security-rule coverage

Eight Firestore tests verify:

- Published products are public while drafts are hidden
- Cross-user cart writes are denied
- Arbitrary client order writes are denied
- Order ownership is enforced
- Product-manager custom claims permit intended product writes
- Client payment writes are denied
- Self-assigned administrator roles are denied
- Notification owners can read and change only `readAt`; other users and field changes are denied
- Download-ticket documents remain server-only, including for the ticket owner and a client with an admin claim
- Explicit legacy `superAdmin` claims retain intended compatibility

Three Storage tests verify:

- Direct private-purchase reads are denied even for authenticated customers
- Valid administrator image uploads succeed
- Invalid MIME types and non-administrator uploads are denied
- Explicit legacy `superAdmin` claims retain intended compatibility

Expected negative-permission assertions can produce `PERMISSION_DENIED` emulator log lines; those lines indicate successful denial tests, not application failures.

## Browser workflows

Four Playwright tests passed against the final production build:

1. Home → catalogue → product → cart → registration → preview checkout → order detail.
2. Mobile navigation open/Escape close; search dialog, suggestions, and Escape close; Hindi filtering; horizontal-overflow assertion.
3. Preview sign-in → explicit local administrator activation → inventory interface.
4. Disabled preview Google sign-in and honest preview password-reset error, with no false inbox-success state.

The preview workflows intentionally exercise browser-local behavior, not cloud persistence or real payments.

## Production responsive and runtime audit

The final production build was checked at **375, 768, 1024, and 1440 pixels** on:

- Home
- Books catalogue
- Product detail
- Samples
- Login
- About content page
- Cart
- Account signed-out state
- Admin restricted state

All 36 checks reported:

- HTTP 200 for the requested route
- No horizontal document or body overflow
- No browser console errors or uncaught page errors
- No 404 responses
- No broken loaded images

The mobile navigation control was visible at 375 pixels and hidden at 768, 1024, and 1440 pixels. The mobile catalogue uses compact previous/next pagination to avoid overflow. Full-page screenshots may show unloaded lazy-image placeholders below the initially visited viewport; the runtime audit separately checked loaded images for failures.

## Security corrections verified in this pass

- Preview social sign-in cannot navigate as though authentication succeeded.
- Preview reset throws an unavailable-action error and never claims an email was sent.
- Reset validation no longer requires the hidden password field.
- Notification reads no longer reference update-only request data.
- Download-ticket Storage paths are inaccessible to browser clients.
- Optional legacy custom claims use safe map access.
- Razorpay configuration is validated before inventory is reserved.
- Component CSS layering no longer overrides responsive Tailwind visibility utilities.
- Production dependency overrides remove the reported gRPC and UUID advisories without a breaking Firebase major upgrade.

## Dependency audit scope

`npm audit --omit=dev` returned zero known vulnerabilities for both the main app and Cloud Functions after the locked overrides were applied.

At the time of verification, the main app's full development audit still reported moderate advisories in the Firebase CLI toolchain, including OpenTelemetry/glob/minimatch/re2 dependency paths. These are development-only dependencies, not included in the production audit result. Reassess them before deployment and apply compatible CLI updates when available; do not use a breaking forced audit fix merely to suppress the report.

## Explicit limitations and remaining owner-environment tests

The following were **not** represented as successful integrations:

- No live Firebase project was created or configured.
- No live Authentication, Firestore, Storage, App Check, Analytics, Remote Config, or Cloud Messaging flow was tested.
- No real or Razorpay test-mode transaction was performed.
- No live Razorpay webhook delivery or duplicate-provider-event test was performed.
- No full callable-Functions checkout integration run was performed against the Auth/Firestore/Functions emulators.
- No real private purchased file was uploaded or downloaded from a cloud bucket.
- No paid Firebase service was enabled.
- No production deployment or public publishing was performed.

Before production approval, run owner-environment integration tests for authoritative price manipulation attempts, inventory reservation and every release path, invalid and valid Razorpay signatures, captured/failed/duplicate webhooks, cross-user order and download access, single-use ticket expiry, App Check enforcement, and administrative custom-claim refresh behavior.
