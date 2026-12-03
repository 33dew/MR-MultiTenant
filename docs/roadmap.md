# Roadmap

Every task ends with `make lint` and `make test` passing and a code review by a different model than the one that wrote the code. Tests are written together with the code they cover.

## M0. Foundations — done

Docker, Makefile, Mailpit, Laravel 13 API skeleton, two React Router 8 apps, Pest, PHPStan max, Pint, Biome.

## M1. Backend core

- `stores` and `store_domains` migrations, models, factories.
- `CurrentStore`, `ResolveStoreFromDomain`, `ResolveStoreFromHeader`, `BelongsToStore`.
- `Money` value object and Eloquent cast.
- Scramble installed, spec served at `/docs/api`.
- Seeders for the three stores and the admin account.

Done when: an unknown domain gets `404`, a store-owned model never leaks another store's rows (feature tests for both), `GET /api/v1/store` returns the right store for each seeded host.

## M2. Catalogue API

- Products, `product_store`, categories, `category_product`, product images.
- Storefront endpoints: store, categories, products list and details.
- Admin endpoints: products, categories, images, stores.
- Catalogue seeders with products shared between stores.

Done when: a product assigned to two stores is listed in both and in no other; filters, search and pagination are covered by tests.

## M3. Authentication

- `Customer` model, registration and login; admin login for `User`.
- `EnsureTokenFor` middleware separating customer and admin tokens.
- Session cookie BFF in both React Router apps.

Done when: a customer token is rejected on admin routes and the other way round; logging in and out works in both apps.

## M4. Cart, checkout and orders

- Carts and items with totals.
- Checkout creating an order with snapshots, order number per store.
- Order status enum with allowed transitions.
- Queued order confirmation email, visible in Mailpit.
- Admin orders and customers endpoints, dashboard stats.

Done when: placing an order empties the cart, sends the email, and the order appears in the admin for its store and in the all-stores view.

## M5. Design system

- `DESIGN.md` based on the Stripe analysis from `awesome-design-md`: typography, spacing, radius, elevation, components. Accent colour chosen for 3D printing, not Stripe's violet.
- Tokens as Tailwind 4 `@theme` variables, shared by both apps.
- Per-store theme overrides (accent, logo) read from `GET /store`.

## M6. Storefront UI

- Store resolved by host on the server, theme applied per store.
- Home, category listing, product page, cart, checkout, order confirmation, account with orders.
- Main store home page built with `design-taste-frontend` (product kind, photographs).

## M7. Admin UI

- Login, store switcher (all stores / one store) kept in the session.
- Dashboard, products with image upload and store assignment, categories, orders with status changes, customers, stores.

## M8. Quality and delivery

- Playwright end-to-end tests: browse, add to cart, checkout, see the order in the admin.
- GitHub Actions: lint, static analysis, tests, type checks, build.

## Later

- Stripe Checkout and webhooks (`payments` table, `paid` transition from the webhook).
- Variants for material and colour.
- Per-store price overrides on `product_store`.
- Single sign-on across unrelated domains.
- Full-text search, image processing, deployment.

## Work split

| Thread | Scope | Starts |
|---|---|---|
| Backend | M1 → M2 → M3 (API) → M4 | now |
| Design | M5 | now, in parallel |
| Storefront | M3 (BFF) → M6 | after M2, using the generated types |
| Admin | M3 (BFF) → M7 | after M3 API |
| Tests | M8 | after M4 |
| Review | review of every finished task | after each task, on a different model |
