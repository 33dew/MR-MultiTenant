# MultiTenant

[![CI](https://github.com/33dew/MR-MultiTenant/actions/workflows/ci.yml/badge.svg)](https://github.com/33dew/MR-MultiTenant/actions/workflows/ci.yml)

A multi-storefront e-commerce platform. One owner runs a main 3D printing shop and smaller niche shops (car gadgets, toys) on their own domains. All of them share one Laravel API, one PostgreSQL database and one admin panel.

The problem it solves: niche shops sell partly the same products as the main shop. A separate install per shop would duplicate the catalogue, stock and customer accounts, and the owner would have to log in to several admin panels. Here products and stock are shared, while carts, orders, categories and themes belong to a store. The admin works across all stores or switches to one.

The shops do not differ only by colour. Each one has a theme preset that changes the radii, the heading style and the navigation, and a home page that the owner builds from blocks in a visual editor.

![Main store home page](docs/screenshots/storefront-home-light.webp)

## Screenshots

| | |
|---|---|
| ![Car gadgets store](docs/screenshots/storefront-niche-home.webp) | ![Toy store](docs/screenshots/storefront-toys-home.webp) |
| Car gadgets store: `auto` preset, dark hero | Toy store: `zabawki` preset |
| ![Main store, dark mode](docs/screenshots/storefront-home-dark.webp) | ![Page editor](docs/screenshots/admin-page-editor.webp) |
| Main store, dark mode | Home page editor (Puck) in the admin |
| ![Catalogue with filters](docs/screenshots/storefront-catalogue-filters.webp) | ![Product page](docs/screenshots/storefront-product.webp) |
| Catalogue filtered by availability, with counts | Product page |
| ![Cart](docs/screenshots/storefront-cart.webp) | ![Media library](docs/screenshots/admin-media.webp) |
| Cart | Media library shared by all stores |
| ![Checkout](docs/screenshots/storefront-checkout.webp) | ![Order confirmation](docs/screenshots/storefront-confirmation.webp) |
| Guest checkout | Order confirmation |
| ![Admin dashboard](docs/screenshots/admin-dashboard.webp) | ![Admin orders](docs/screenshots/admin-orders.webp) |
| Admin dashboard, all stores | Orders with filters |
| ![Admin product](docs/screenshots/admin-product.webp) | ![Admin store theme](docs/screenshots/admin-store-theme.webp) |
| Product with store assignment | Store settings with a preset and a live theme preview |
| ![Search result preview](docs/screenshots/admin-product-seo.webp) | |
| Product FAQ and a search result preview | |

<p>
  <img src="docs/screenshots/storefront-home-phone.webp" alt="Main store home page on a phone" width="260">
  <img src="docs/screenshots/storefront-product-phone.webp" alt="Product page on a phone" width="260">
</p>

Screenshots are generated from seed data with `make screenshots`. Product images are generated placeholders.

## Features

**Storefront** (one React Router app for every store, the store is resolved from the host)
- Per-store theme: a preset (`druk`, `auto`, `zabawki`) that sets radii, heading style and navigation, an accent colour for light and dark mode, and a logo.
- Home pages built from blocks (hero, category tiles, product grids, banners, link tiles, gallery with a keyboard-operated lightbox, newsletter), with a default layout per preset when no page is published.
- Category listings with sorting, pagination and filters for price and availability with counts per option. The filter state lives in the URL, so filters work without JavaScript and after a reload; on a phone they open in a panel.
- Product pages with stock status, lead time for made-to-order items, a specification table and a FAQ.
- Legal pages per store (terms, privacy and cookies, returns, delivery, contact) with dated versions. Checkout requires accepting the terms and the order stores the exact versions the customer saw.
- Newsletter with double opt-in, one-click unsubscribe (RFC 8058) and a stored consent text, from the footer, a block, checkout and registration.
- SEO per store: title template, canonical URLs, Open Graph and Twitter tags, JSON-LD (organisation, product with offer, breadcrumbs, item lists, FAQ), `sitemap.xml` split above 50,000 URLs, `robots.txt`, `llms.txt` and `llms-full.txt`, and `301` redirects after a product or category slug changes.
- Cart for guests and customers; a guest cart is merged into the customer's cart on sign-in.
- Checkout for guests and signed-in customers with saved addresses; the order confirmation is sent by e-mail.
- Customer account shared by all stores: order history per store, address book.

**Admin panel**
- Store switcher: all stores at once or one store, kept in the session.
- Dashboard with revenue, order counts and a daily revenue chart.
- Products with images, stock or made-to-order with a lead time, a specification, a FAQ, SEO fields with a search result preview, and assignment to stores and their categories.
- Media library shared by all stores: drag-and-drop upload, WebP variants, alt texts, a picker used by the product form and the page blocks, and a guard against deleting an image that is still used.
- Legal documents with scheduled versions, newsletter subscribers with a CSV export, SEO settings and a default share image per store.
- Per-store category trees, orders with status changes (cancelling returns stock), customers, stores with domains, presets and themes.
- Page editor (Puck) with a live preview in the edited store's preset and accent: drafts, publishing, unpublishing, an unsaved changes guard and conflict handling when two people edit one page.

**API** (`/api/v1`, documented with OpenAPI at `/docs/api`)
- Storefront endpoints scoped by the `X-Store-Domain` header, admin endpoints with an optional `X-Store-Id`.
- Separate token types for customers and staff (Sanctum), rate-limited login with lockout.
- Store pages: drafts with an optimistic version, publishing, a cached public endpoint for the published version.
- Validation and business rule errors in Polish or English. Conflicts are `409` with a stable `reason` code.

## Architecture

```mermaid
flowchart LR
    B[Browser] -->|druk3d / auto / zabawki| SF[Storefront SSR]
    B -->|admin| AD[Admin SSR]
    SF -->|Bearer token + X-Store-Domain| API[Laravel API]
    AD -->|Bearer token + optional X-Store-Id| API
    API --> PG[(PostgreSQL)]
    API --> RD[(Redis: cache, queue, sessions)]
    API -->|SMTP| MP[Mailpit]
```

| Layer | Technology |
|---|---|
| API | Laravel 13, PHP 8.5, PostgreSQL 18, Redis 8, Sanctum, Scramble |
| Storefront and admin | React Router 8 (framework mode, SSR), Tailwind CSS 4 |
| Shared packages | design tokens and components, page blocks (Puck), typed API client, BFF session helpers |
| Quality | Pest, PHPStan (Larastan, level max), Pint, Biome, TypeScript strict, Vitest, Playwright |
| Local infrastructure | Docker Compose, nginx, Mailpit |

The full design (data model, scoping rules, auth, API contract) is in [`docs/architecture.md`](docs/architecture.md). The UI design system is in [`docs/DESIGN.md`](docs/DESIGN.md).

## Technical decisions

**One database with a `store_id` column, enforced by a global scope.** There is one owner and the catalogue is shared, so separate databases or schemas would add cost without adding isolation. Store-owned models use a `BelongsToStore` trait. Every query is filtered by the current store, `store_id` is filled on create, and writing a row of another store throws. The current store is a request-scoped service with three states: one store, all stores (only the admin, only explicitly) or unresolved. Unresolved fails closed, so a query never runs unscoped by accident. Products are global and assigned to stores through `product_store`.

**Backend for frontend with server-side tokens.** Both React apps call the API from SSR loaders and actions. The Sanctum token lives in an encrypted httpOnly cookie on the app's own domain, so the browser never sees it. Shops on unrelated domains work without third-party cookies or CORS. Customer and staff tokens use separate guards, so a token of one kind is rejected on the other's routes.

**Money as integer minor units.** A `Money` value object and an Eloquent cast keep the amount in grosze together with the currency. There is no floating point, and adding amounts in different currencies throws.

**Order numbers and locks.** Numbers look like `AUTO-2026-000042`: gap-free per store and year, taken with `INSERT … ON CONFLICT DO UPDATE … RETURNING` inside the checkout transaction. Checkout locks the store row, then the cart, then the products in id order, and every other write that touches them (store deletion, cart changes, cancelling an order) takes locks in the same order. Concurrent checkouts therefore cannot oversell stock or deadlock. Checkout is idempotent: retrying with the same cart returns the existing order instead of placing a second one.

**Cart version and idempotency key.** Every change to a cart's lines increments its `version`. Checkout can send the version the customer saw, and a different version is a `409 cart_changed` checked under the cart lock. `POST /carts` accepts an `Idempotency-Key` header (a random UUID, stored only as a SHA-256 digest), so a retried request does not create a second cart.

**OpenAPI from the code, TypeScript types from the spec.** Scramble generates the spec from controllers, form requests and resources, with a few extensions for headers, conflict responses and checkout variants. `openapi-typescript` turns the spec into the types of the shared API client (`make api-types`). A test fails when a response is documented loosely, so the frontends do not drift from the API.

**One block configuration for the editor and the storefront.** `packages/blocks` holds the Puck configuration and the block components. The admin passes it to the editor, the storefront passes it to `Render` and imports nothing else from Puck, so the editor never reaches the shop's bundle. The admin loads the editor only in the browser, after hydration. Blocks are styled only with theme tokens, so the same block looks different in each preset. Block data (products, categories) is fetched on the server before rendering: the loader collects the sources from the page, fetches hand-picked products with a single `slugs[]` request and passes the results in. A failing source hides its block instead of failing the page. Links in blocks are limited to storefront paths and fragments.

**Pages as draft and published JSON.** A page keeps its draft and its published document, with the title snapshotted at publication. Saving a draft sends the version the editor loaded, and a different version is `409 page_changed`, also after the page was deleted and recreated, because deletion is soft and the version keeps growing. The API checks the document's structure and allows only known block types. The public endpoint reads through a cache keyed by a per-page generation. Publishing, unpublishing and deleting bump the generation after the commit, so a late cache write cannot bring back an unpublished page.

**Images: private originals, public variants.** An upload is checked for format, size, pixel count and whether it decodes at all. The original keeps its EXIF data (with a phone's GPS position, for example), so it goes to a private disk. A queued job writes WebP variants without metadata, and every public URL points to a variant. A media item is `processing`, `ready` or `failed`; only a ready one can be picked or published, and a failed one can be retried from the admin.

**Consent bound to a version.** Checkout sends the ids of the terms and privacy policy the customer was shown. Placing the order compares them with the current versions inside the transaction, and a newer version is `409 legal_acceptance_outdated`, so the form shows the new links instead of recording consent to a text nobody saw. Newsletter consent stores a server-side text with a version, not what the browser sent.

**A newsletter that does not reveal who subscribed.** The sign-up form, checkout and registration queue the same encrypted job and always get `204`. Everything that depends on the subscription's state runs in the worker, so neither the response nor its timing tells whether an address is on the list. Mails per address and store are rate-limited across all three entry points, and tokens are redacted from the nginx logs.

**SEO files per store, cached by version.** Each store has its own sitemap, `robots.txt` and `llms.txt`. The catalogue map is cached under a version key that is bumped after a product, category or SEO settings commit, and the files answer with an ETag and `304`. When indexing is turned off, `robots.txt` stops blocking the whole site so crawlers can see `noindex`. Old slugs are reserved for the product or category that used them, so a redirect cannot be taken over by another product.

## Tests and quality

- 525 API tests in Pest (feature tests on PostgreSQL, unit tests).
- 738 frontend unit tests in Vitest across both apps and the shared packages.
- 18 Playwright end-to-end scenarios on the running stack, among them:
  - guest checkout with the confirmation mail checked in Mailpit;
  - customer checkout to a saved address;
  - admin order handling with restocking on cancellation;
  - a product visible only in the store it was added to;
  - `404` for a product of another store;
  - an admin publishes a new hero heading that only the edited store shows;
  - a stale editor tab gets a conflict instead of overwriting the page, also after the page reloaded behind it;
  - an admin uploads a photo in the picker, puts it in the hero and the store shows it;
  - a newsletter sign-up confirmed from the mail, the CSV export, and a sign-up without JavaScript;
  - legal pages linked in the footer;
  - the availability filter surviving a reload, mobile filters without JavaScript, canonical redirects, a per-store sitemap and ETag revalidation.
- PHPStan at level max, Pint, Biome and strict TypeScript with no warnings.
- GitHub Actions runs three jobs:
  - API: Pint, PHPStan, tests;
  - Web: Biome, type checks, unit tests, production build;
  - E2E: builds the Docker stack on the runner and runs Playwright, with the report uploaded on failure.

## Getting started

Requirements: Docker with Compose v2 and GNU Make.

```bash
make init
```

`make init` creates the `.env` files, builds the images, installs Composer and pnpm dependencies, starts the stack, generates the app key, and migrates and seeds the database.

| Service | URL |
|---|---|
| Main store | http://multitenant.localhost |
| Niche stores | http://auto.multitenant.localhost, http://zabawki.multitenant.localhost |
| Admin | http://admin.multitenant.localhost |
| API and OpenAPI docs | http://api.multitenant.localhost, http://api.multitenant.localhost/docs/api |
| Mailpit | http://mail.multitenant.localhost |

`*.localhost` resolves to `127.0.0.1` in Chrome and Firefox. For Safari, add the hosts to `/etc/hosts`. The stack listens on port 80. Set `HTTP_PORT` in `.env` before `make init` to use another port.

### Demo accounts

| Role | E-mail | Password |
|---|---|---|
| Admin | `admin@multitenant.localhost` | `password` |
| Customer | `klient@multitenant.localhost` | `password` |

The seed data contains three stores, a catalogue where some products are sold in more than one store, and about 50 orders from the last 30 days.

### Commands

```bash
make help          # list all commands
make dev           # start the stack
make reload-db     # drop, migrate and seed the database
make shell         # shell in the PHP container
make test          # API tests, frontend unit tests and type checks
make e2e           # Playwright end-to-end tests (resets the dev database to seed data)
make screenshots   # regenerate docs/screenshots (resets the dev database to seed data)
make lint          # Pint, PHPStan, Biome, TypeScript
make fix           # auto-fix code style
make api-types     # regenerate API types after an API change
```

## Repository structure

```
apps/
  api/          Laravel REST API
  storefront/   customer-facing stores, resolved by domain
  admin/        admin panel with a per-store switcher
packages/
  ui/           design tokens, store presets and shared React components
  blocks/       page blocks: Puck configuration, block data loading
  api-client/   typed API client, types generated from the OpenAPI spec
  session/      shared BFF session: sealed token cookie, safe "next" redirects
e2e/            Playwright end-to-end tests and the screenshot script
docker/         images and service configuration
docs/           architecture, roadmap, design system, screenshots
```

## What's next

The MVP is complete ([roadmap](docs/roadmap.md)). Planned next:
- payments with Stripe Checkout and webhooks;
- product variants (material, colour) and per-store prices;
- more page types than the home page;
- single sign-on across the stores' domains;
- real product photography;
- concurrency tests on separate database connections;
- a transactional outbox for e-mails.
