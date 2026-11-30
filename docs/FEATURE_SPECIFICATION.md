# MagentaPress Feature Specification

## Product goal

A responsive publishing storefront and administration system for verified MagentaPress content. The primary customer loop is: discover a title → choose a language edition → add to cart → authenticate → enter a serviceable address → review server-calculated totals → pay through a configured gateway → view the order and any owned digital files.

## Storefront

- CMS-configurable home hero, featured titles, latest titles, categories, public samples, brand story, newsletter and footer.
- Real product snapshot containing 72 migrated books and 15 languages; categories with no verified products display an honest empty state.
- Search across normalized title, author, product code, series, language and ISBN fields; recent searches are stored only on the customer’s device.
- Catalogue filters for language, product type, availability and price; popular/newest/price sorting and incremental pagination.
- Product detail with images, edition links, verified metadata, stock/availability state, wishlist, cart, delivery estimate, returns copy and related titles.
- Responsive cart with quantity, removal, subtotal, configurable shipping and total. Browser-local persistence is used only in the explicitly labelled preview adapter.
- Checkout requires authentication to match the observed original workflow. Address, pincode serviceability, review and payment states are validated.

## Identity and customer center

Firebase Authentication email/password and Google providers, password reset, email verification and sign-out. Firestore customer documents contain no authentication secrets. Account sections: profile, orders, order detail/tracking, wishlist, addresses, payment history, digital library, cancellation/return requests and settings. Empty states are shown where no records exist.

## Administration

Role-aware admin layout with Super Admin, Admin, Product Manager, Order Manager and Content Manager permissions. Functionality includes:

- Sales/order/customer/product counts, pending orders, recent orders, revenue series and low-stock alerts.
- Product CRUD, publication, images, language editions, price/discount, SKU and inventory settings.
- Category CRUD/reordering, product assignment and SEO fields.
- Order search/filter/detail, validated fulfillment transitions, tracking, cancellation and return review.
- Customer search/detail, purchase history, addresses and account status; never passwords.
- Inventory adjustments with reason and append-only history.
- Shipping zones, pincode rules, rates, thresholds and delivery estimates.
- Homepage, banners, pages, navigation, footer, promotional content and SEO settings.
- Store, currency, tax, payment, notification and social settings.
- Audit records for privileged mutations.

The preview adapter persists admin edits in the current browser so interactions can be evaluated without credentials. Production mutations use authenticated server routes and Firebase custom claims.

## Digital products

Admin uploads validate extension, MIME and size. Private files are stored outside public sample paths. A successful paid order creates ownership records. Download requests verify the user and ownership before a Cloud Function creates a short-lived Storage signed URL and appends a download audit record. No private persistent file URL is exposed to the browser.

## Payments

The server creates an order/payment attempt from authoritative Firestore product and shipping data. The browser never supplies trusted prices. Webhooks verify provider signatures, use event IDs for idempotency and record pending/succeeded/failed/refunded states. Razorpay configuration is provided as an optional India-compatible adapter, but merchant eligibility and credentials remain owner inputs. Emulator payment is explicitly non-production and cannot be enabled by the production configuration guard.

## Non-functional requirements

- Next.js App Router, strict TypeScript, Tailwind, React Hook Form, Zod and Lucide.
- Firebase Authentication, Firestore, Storage, Functions, App Check, Analytics, Cloud Messaging and App Hosting configuration.
- Server-rendered public pages, canonical/OG metadata, Product/Breadcrumb/Organization JSON-LD, sitemap and robots.
- Keyboard-operable overlays, 44px touch targets, reduced-motion support and no zoom suppression.
- Unit tests for commerce rules and Playwright coverage for discovery, cart, authentication states, admin and responsive layouts.
- No production deployment or paid Firebase service is enabled by this delivery.
