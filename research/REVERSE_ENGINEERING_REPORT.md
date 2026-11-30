# MagentaPress Reverse-Engineering Report

Research date: 2026-11-24  
Reference: https://www.magentapress.in/

## Scope and method

The publicly accessible site was inspected with HTTP requests and a real Chromium browser at desktop and mobile widths. Rendered navigation, public product/category responses, public page content, images, forms and route definitions were reviewed. Guest add-to-cart and cart review were exercised. No credentials were bypassed, no account was accessed, no order was submitted and no payment was attempted.

The site is an AngularJS 1.x single-page application using UI-Router, RequireJS and a separate public API. The initial HTML shell is shared across routes. `robots.txt` only disallows `/admin/`. A request to `/sitemap.xml` returned the Angular application shell rather than an XML sitemap.

## URL inventory

The complete normalized inventory contains **108 URLs** in [`data/urls.json`](data/urls.json), including all 72 discovered book-detail URLs. External retailer, sample-media and social links are documented in the source data and asset inventory.

### Primary, catalogue and content routes

| URL | Observed purpose / state |
|---|---|
| `/` | Home: promotional carousel, two editorial features, popular products, free samples, Sri M introduction |
| `/shop/products` | Combined shop; 72 products observed |
| `/shop/books` | Books; 72 products, language and product-group facets, popular/price sorting |
| `/shop/books/latest-books` | Latest Books subcategory; 72 products observed |
| `/shop/audio-cds` | Audio CD category; public response returned zero products on research date |
| `/shop/dvds` | DVD category; public response returned zero products on research date |
| `/shop/usbs` | USB category; public response returned zero products on research date |
| `/shop/digital-downloads` | Digital-download category; public response returned zero products on research date |
| `/page/e-books` | External e-book edition/retailer information |
| `/page/about` | MagentaPress editorial and publishing mission |
| `/page/about-sri-m` | Long-form Sri M biography |
| `/page/wholesale-bulk-orders` | Wholesale and bulk-order information |
| `/page/contact-us` | Contact information |
| `/page/privacy-policy` | Privacy policy |
| `/page/terms-conditions` | Terms and conditions |
| `/page/shipping-and-delivery-policy` | Shipping and delivery policy |
| `/page/refund-cancellation-policy` | Refund and cancellation policy |
| `/bookstores` | Physical bookstore information |
| `/news`, `/news/:param1` | News list and detail route |
| `/testimonials` | Testimonials |
| `/enquiry` | Enquiry form |
| `/search?q=…` | Product search results |
| `/newsletter?MailAddress&Key` | Newsletter route discovered in route configuration |

### Commerce and account routes

| URL | Observed purpose / state |
|---|---|
| `/login` | Email/password login, registration and password recovery controls |
| `/checkout-login` | Authentication step within checkout; registration includes name, email, mobile, password and gender controls |
| `/viewcart` | Guest cart, quantity 1–10, remove, move to wishlist, totals, proceed to payment |
| `/shippingdetail` | Shipping-address checkout step; authenticated workflow not accessed |
| `/revieworder` | Order review step; authenticated workflow not accessed |
| `/makepayment` | Payment step; authenticated workflow not accessed |
| `/thankyou` | Order completion route; not exercised because no order was placed |
| `/myorders` | Redirects unauthenticated visitor to checkout login |
| `/mycancelledorders` | Cancelled-order history; visible account route |
| `/myreturns` | Return-order account route |
| `/mywishlist` | Redirects unauthenticated visitor to checkout login |
| `/mysettings` | Customer settings route |
| `/addressbook` | Saved-address route |
| `/resetpassword` | Password-reset route |

Product URLs use the original root-level slug and are preserved by the rebuild. See `data/products.json` for each `sourceUrl` and `slug`.

## Product and content model

- 72 physical-book records, all successfully read through the same public detail operation used by the rendered product pages.
- 15 languages: Assamese, Bengali, English, German, Gujarati, Hindi, Italian, Kannada, Malayalam, Marathi, Oriya, Punjabi, Spanish, Tamil and Telugu.
- Verified fields include title, root-level URL, product code, SKU, INR price, availability flag, language, author, series/style, category path, descriptions, shipping note and public images.
- `SelectedColors` supplies language-edition links. The rebuild treats these as independently manageable editions rather than visual color swatches.
- Source records generally did not expose stock quantity, ISBN, page count, binding or edition values. These remain null rather than being invented.
- Public sample media consists of one MP4 and two MP3 URLs. Public samples are separate from paid digital delivery.

Normalized data: `data/products.json`, `data/categories.json`, `data/languages.json`, `data/pages.json`. Original public response snapshots: `data/source-catalogue.json`, `data/source-product-details.json`.

## Verified workflows

### Discovery

1. Header exposes Home, About Us, About Sri M, login/join, search and cart.
2. A second navigation row exposes product types, e-books and bookstores.
3. Catalogue supports language and product-group filters, popular and ascending/descending price sorting.
4. Product details expose language editions, author, language, product code, price, currency, purchase controls, wishlist and description.
5. Search accepts title-like queries; account-only searches or authenticated history were not inspected.

### Guest cart (executed)

1. Opened `/apprenticed-to-a-himalayan-master-punjabi-ahmp`.
2. Activated the actual add-to-cart link (`vm.addToCartSelected('add')`).
3. Visible success message appeared and header count changed from 0 to 1.
4. Cart showed one ₹500 book, quantity selection, ₹90 shipping and ₹590 total.
5. Proceeding opened `/checkout-login`.

The ₹90 amount is one observed transaction state, not a universal shipping tariff. The rebuild uses configurable shipping zones/rules.

### Authentication and checkout

The visible checkout sequence is **Login/Register → Shipping address → Review order → Make payment**. Login, registration and password recovery are present. Authenticated address entry, order review, payment confirmation, digital delivery, cancellation and return submission were not executed.

## Payment observations

The footer image publicly displays Visa, Mastercard, American Express and PayPal marks. The public payment route loads Citrus and PayPal browser dependencies. This does not prove that either integration is currently operational. Actual gateway names, merchant eligibility, credentials, payment success, failure, refund and webhook behavior remain unverified.

The rebuild therefore ships a disabled-by-default server-side gateway adapter, webhook verification and an explicitly labelled emulator-only test provider. No real payment is claimed or enabled without owner credentials.

## Shipping, returns and overseas orders

- Product records contain delivery/return notes; these are not fully consistent between products. One inspected record states 4–5 business days within India, while another contains generic dispatch/return text.
- Cart displayed ₹90 shipping for the tested single-book cart.
- Cart displays a notice asking overseas buyers to email `info@magentapress.in` for purchase options.
- Pincode markup exists on the product page, but the field was hidden in the inspected state and was not recorded as a successful serviceability test.
- Shipping zones, serviceable pincodes, thresholds and rates must be confirmed by the owner and are configurable in the admin model.

## Design observations

- Original brand mark is predominantly magenta (sampled logo color approximately `#E72B75`). Interface also uses orange purchase CTAs, dark grey buttons, pale blue catalogue backgrounds and photographic mountain banners.
- Roboto and Roboto Condensed are requested from Google Fonts; inherited description markup also references Merriweather.
- Desktop uses boxed navigation, promotional carousels, large editorial feature panels and product grids. Mobile uses two-column products and fixed sort/filter bars.
- Observed desktop/mobile page width matched the viewport for captured key pages, but fixed mobile sort/filter UI obscures product content and long titles are truncated.
- Multiple pages incorrectly resolve the document title to “Magentapress - Social Media.” Product-title apostrophes produce Angular parser errors on the home carousel. Google/Facebook third-party resources produced console/network errors during inspection.
- The original shell disables viewport zoom, an accessibility defect that is deliberately not carried over.

## Screenshot inventory

- `page-screenshots/home-desktop-full.png`
- `page-screenshots/books-desktop-full.png`, `product-desktop-full.png`, `audio-cds-desktop-full.png`
- `page-screenshots/cart-with-item-desktop.png`, `add-to-cart-state.png`, `checkout-login-desktop.png`
- `page-screenshots/` additionally contains desktop captures for about, Sri M, e-books, bookstores, news, enquiry, testimonials, wholesale, contact, all policy pages, login, account redirect states, search, all-products, latest-books, DVDs, USBs and digital downloads.
- `mobile-screenshots/` contains home, books, product, cart, checkout-login and about captures.
- `screenshots/product-before-cart.png` records the visible purchase panel.

These screenshots are research records, not the new application’s visual design.

## Unknown or inaccessible features

- Authenticated profile editing, addresses, orders, tracking, returns, cancellations and digital library behavior.
- Actual stock quantities and overselling behavior.
- Current payment providers, merchant configuration, transaction states and refunds.
- Shipping-rate logic beyond the single observed cart state; serviceable pincode list.
- Admin workflows and authorization policy.
- Whether zero-product public categories are intentionally retired or temporarily unavailable.

## Rebuild recommendations

1. Preserve root product URLs, brand color, verified content, public samples and all 72 product/edition mappings.
2. Use server-rendered metadata, unique titles, canonical URLs and structured data.
3. Replace ambiguous “color” edition controls with explicit language-edition selectors.
4. Keep all money in minor units and recalculate prices, discounts, shipping and stock server-side.
5. Separate availability from stock quantity; require owner inventory values before enabling tracked inventory.
6. Use accessible filters, readable titles, non-obstructive mobile controls and visible keyboard focus.
7. Make payment, shipping, CMS, roles and digital delivery real Firebase-backed operations; disable unavailable integrations honestly.
8. Treat original public assets as reference material until the owner confirms reuse rights.
