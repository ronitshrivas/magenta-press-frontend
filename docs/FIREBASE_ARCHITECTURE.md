# Firebase Architecture

## Principles

Firebase is the only application backend. Next.js server components render public catalogue content; Firebase Admin SDK performs trusted reads/writes. Cloud Functions handle checkout, payments, inventory reservations, search-token maintenance and order notifications. Protected Next.js API routes use the Admin SDK for privileged administration and private-download ticket creation/consumption. The browser never supplies authoritative prices, roles or payment success.

## Collections

| Collection | Document ID | Important fields / ownership |
|---|---|---|
| `users` | Firebase UID | profile, status, timestamps; self-read and limited self-update |
| `products` | migrated numeric ID | title/slug, type, descriptions, language/series, image paths, status, search tokens |
| `productVariants` | product ID + language/SKU | productId, language, priceMinor, currency, inventory, availability |
| `categories` | slug | hierarchy, order, SEO, publication |
| `carts` | Firebase UID | server-managed item summary; private |
| `wishlists` | Firebase UID | product IDs; private |
| `addresses` | address ID | uid ownership, validated address fields |
| `orders` | generated order ID | uid, immutable item snapshots, totals, fulfillment/payment status, shipping address |
| `payments` | generated attempt ID | orderId, provider, amountMinor, status, provider reference; admin/server only |
| `paymentEvents` | provider + event ID | idempotent webhook receipt and processing result |
| `shippingZones` | zone ID | name, countries, pincodes, delivery estimate |
| `shippingRules` | rule ID | zoneId, minimum/maximum totals, rateMinor, free-shipping threshold |
| `downloads` | generated ticket ID | uid, orderId, productId, private storagePath, 60-second expiry and single-use timestamp; Admin SDK only |
| `pages` | slug | sanitized content, SEO and publication |
| `banners` | generated ID | home placement, image, title, order, active |
| `navigation` | menu ID | ordered links |
| `settings` | known singleton key | store/shipping/tax/notification public-safe settings |
| `adminUsers` | UID | display metadata only; custom claims remain authoritative |
| `notifications` | generated ID | uid/topic, type, read state |
| `inventoryLogs` | generated ID | productId, delta, resulting quantity, actor, reason |
| `auditLogs` | generated ID | actor, action, entity, safe metadata, timestamp |

Financial values are integer minor units. Timestamps use Firestore server timestamps. Soft deletion is used for products/categories referenced by orders. Public reads exclude drafts and deleted records.

## Authorization

Firestore rules default-deny. Users can read/update only permitted fields in their own profile and own addresses/wishlist. Notification owners can read their notifications and update only `readAt`. Orders, payments and download tickets cannot be written by clients; download tickets cannot be read by clients either, because they contain private Storage paths. Admin access requires custom claims; the frontend route guard is navigation convenience, not authorization. Storage public samples and product images are separate from private purchase paths, which deny all direct client access.

## Search

Firestore receives normalized prefix/token fields maintained by a Cloud Function on product writes. The local repository implements equivalent deterministic matching for emulator/preview tests. This is token/prefix search, not a claim of full-text relevance, typo tolerance or fuzzy matching.

## Transactions and consistency

- Checkout reads current published product records and public shipping settings, recomputes totals in integer minor units, reserves tracked stock, and creates the order/payment attempt in one transaction. Client cart prices are never accepted.
- Tracked inventory is decremented as a reservation when the pending order is created. Failed provider order creation, failed payment, or unpaid cancellation releases the reservation once; successful payment confirms the order without decrementing twice.
- Payment webhooks use `paymentEvents` as an idempotency guard.
- Inventory adjustments and logs are batched; order status transitions are validated server-side.
- Composite indexes are declared in `firestore.indexes.json`; lists use bounded pagination.

## Local and production modes

- `NEXT_PUBLIC_DATA_MODE=preview` enables the read-only migrated public snapshot plus browser-local cart/admin demonstration state. It is not represented as cloud persistence.
- `NEXT_PUBLIC_DATA_MODE=firebase` requires Firebase configuration and uses Authentication/Firestore. Emulator hosts are supported for local development.
- Production deployment requires `NEXT_PUBLIC_DATA_MODE=firebase`, App Check, configured gateway secrets, owner-confirmed shipping and explicit admin custom claims.

## Secret management

Only `NEXT_PUBLIC_FIREBASE_*` client configuration reaches the browser. Admin credentials, payment secrets, webhook secrets, email credentials and service-account values remain in server/Functions secret storage. No secret is committed to the repository.
