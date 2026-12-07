# Roadmap

Status: M0–M10 are done; the MVP is complete, redesigned and extended with media, legal pages, a newsletter, filters and SEO. Every task ended with `make lint` and `make test` passing and a code review. Tests were written together with the code they cover.

## M0. Foundations — done

Docker, Makefile, Mailpit, Laravel 13 API skeleton, two React Router 8 apps, Pest, PHPStan max, Pint, Biome.

## M1. Backend core — done

Built: `stores` with `store_domains`, `CurrentStore` with one store, all stores and unresolved states, the `BelongsToStore` global scope that fails closed, host and header resolvers, `Money` with its cast, Scramble at `/docs/api`, seeders for three stores.

- `stores` and `store_domains` migrations, models, factories.
- `CurrentStore`, `ResolveStoreFromDomain`, `ResolveStoreFromHeader`, `BelongsToStore`.
- `Money` value object and Eloquent cast.
- Scramble installed, spec served at `/docs/api`.
- Seeders for the three stores and the admin account.

Done when: an unknown domain gets `404`, a store-owned model never leaks another store's rows (feature tests for both), `GET /api/v1/store` returns the right store for each seeded host.

## M2. Catalogue API — done

Built: global products assigned through `product_store` with visibility and position, per-store category trees, images, storefront listing with filters, sorting, search and pagination, admin CRUD for products, categories and stores (`PATCH` updates), catalogue seeders with products shared between stores.

- Products, `product_store`, categories, `category_product`, product images.
- Storefront endpoints: store, categories, products list and details.
- Admin endpoints: products, categories, images, stores.
- Catalogue seeders with products shared between stores.

Done when: a product assigned to two stores is listed in both and in no other; filters, search and pagination are covered by tests.

## M3. Authentication — done

Built: separate Sanctum guards and abilities for `Customer` and `User`, timing-safe login with per-account lockout and IP rate limits, registration with a queued welcome mail, sealed-token cookie sessions (BFF) shared by both apps through `packages/session`.

- `Customer` model, registration and login; admin login for `User`.
- `EnsureTokenFor` middleware separating customer and admin tokens.
- Session cookie BFF in both React Router apps.

Done when: a customer token is rejected on admin routes and the other way round; logging in and out works in both apps.

## M4. Cart, checkout and orders — done

Built: carts with line problems (unavailable, insufficient stock), guest-to-customer cart merge, idempotent checkout with stock reservation and a store → cart → products lock order, gap-free order numbers per store and year, status transitions with restocking on cancel, queued confirmation mail, addresses, admin orders, customers and dashboard statistics. Later: `Idempotency-Key` on `POST /carts`, cart `version` checked at checkout, `reason` codes on every `409`.

- Carts and items with totals.
- Checkout creating an order with snapshots, order number per store.
- Order status enum with allowed transitions.
- Queued order confirmation email, visible in Mailpit.
- Admin orders and customers endpoints, dashboard stats.

Done when: placing an order empties the cart, sends the email, and the order appears in the admin for its store and in the all-stores view.

## M5. Design system — done

Built: `DESIGN.md`, Tailwind 4 tokens and React components in `packages/ui`, light and dark mode, per-store accent colours (violet rejected by the API and the UI) and logos.

- `DESIGN.md` inspired by Stripe's structure: typography, spacing, radius, elevation, components. Accent colour chosen for 3D printing, not Stripe's violet.
- Tokens as Tailwind 4 `@theme` variables, shared by both apps.
- Per-store theme overrides (accent, logo) read from `GET /store`.

## M6. Storefront UI — done

Built: host-resolved stores with their themes, home pages built from Puck blocks (`packages/blocks`) with a per-preset default layout, category, search and product pages, cart, checkout for guests and customers, order confirmation, account with orders and addresses, three presets (druk, auto, zabawki) in light and dark.

- Store resolved by host on the server, theme applied per store.
- Home, category listing, product page, cart, checkout, order confirmation, account with orders.
- Home pages rendered from the published page JSON, or a default layout per preset.

## M7. Admin UI — done

Built: login, session-kept store switcher, dashboard with a hand-written SVG revenue chart, products with image upload and store assignment, categories, orders with filters and status changes, customers, stores with domains and a theme preview, a styleguide page.

- Login, store switcher (all stores / one store) kept in the session.
- Dashboard, products with image upload and store assignment, categories, orders with status changes, customers, stores.

## M8. Quality and delivery — done

Built: Playwright end-to-end tests in `e2e/` run by `make e2e` in a Compose service (guest and customer checkout, admin order handling with restocking, store isolation), GitHub Actions jobs for the API, the web apps and the end-to-end tests, `make screenshots` for the README.

- Playwright end-to-end tests: browse, add to cart, checkout, see the order in the admin.
- GitHub Actions: lint, static analysis, tests, type checks, build.

## M9. Redesign and page builder — done

Built: a new design system (Archivo and IBM Plex Mono, tokens in `light-dark()`), store presets `druk`, `auto` and `zabawki`, every storefront and admin screen redesigned, store pages with drafts, publishing and a generation-keyed cache, `packages/blocks` shared by the Puck editor in the admin and the server-side render in the storefront, a batch `slugs[]` product filter, end-to-end tests for publishing and edit conflicts.

## M10. Media, legal, newsletter, filters and SEO — done

Built in two parallel threads, split by area:
- Media library with WebP variants, private originals, processing states and a picker used by products and blocks; a gallery block with a lightbox.
- Legal documents per store with dated versions, consent in checkout bound to the versions shown.
- Newsletter with double opt-in, one-click unsubscribe, rate limits and a CSV export.
- Price and availability filters with counts, kept in the URL and working without JavaScript.
- SEO per store: meta and Open Graph tags, JSON-LD, canonical redirects, sitemaps, `robots.txt`, `llms.txt`, slug redirects, product specification, FAQ and lead time.

## Later

- Stripe Checkout and webhooks (`payments` table, `paid` transition from the webhook).
- Variants for material and colour.
- Per-store price overrides on `product_store`.
- Single sign-on across unrelated domains.
- Real product photography instead of the generated placeholders.
- Concurrency tests on separate database connections (checkout, cart idempotency, store deletion), outside the per-test transaction.
- A transactional outbox for e-mails: the mail is written in the order's transaction and sent by a relay, so an unavailable queue delays it instead of dropping it.
- Page types other than the home page.
- Full-text search, deployment.
