# Architecture

## Overview

One owner, one API, one database, many storefronts. The main 3D printing store hosts the admin panel and the API; niche stores (car gadgets, toys, …) are separate storefronts on their own domains, served by the same storefront application.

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

## Key decisions

| Decision | Choice | Why |
|---|---|---|
| Tenancy model | Multi-storefront, single database, `store_id` on store-owned data | One owner and shared catalogue; separate schemas or databases add cost without isolation benefits here |
| Store resolution | By host, through a `store_domains` table | A store can have a production domain and a local subdomain at the same time |
| Store scoping | Global Eloquent scope driven by a `CurrentStore` service | Scoping cannot be forgotten in a single query; admin "all stores" view is an explicit mode, an unresolved context fails closed |
| Catalogue | Global products, assigned to stores through `product_store` | One product can be sold in the main store and a niche store without duplication |
| Categories | Per store | Each niche store has its own navigation |
| Customers | One global account, carts and orders per store | Same company, one identity, order history across stores |
| Admins vs customers | Separate models (`User` for staff, `Customer` for shoppers) | Different lifecycles, fields and permissions |
| Auth | Sanctum personal access tokens, kept by the SSR server in an encrypted httpOnly cookie (BFF) | Works across unrelated production domains; the browser never sees the token |
| Money | Integer minor units with a `Money` value object and cast | No floating point errors; currency travels with the amount |
| API contract | OpenAPI generated from the code (Scramble), TypeScript types generated from the spec | The contract cannot drift from the implementation; frontends get typed clients |
| Stock | `stock_quantity` nullable, `null` means made to order | Printed products are often produced on demand |
| Shipping | One flat rate per currency in `config/shop.php` (PLN 14.99 by default), not per store | One owner ships every store from the same workshop with the same carrier, so the cost does not depend on the storefront; a per-store override can be added later without changing the checkout |

## Data model

```mermaid
erDiagram
    stores ||--o{ store_domains : has
    stores ||--o{ categories : has
    stores ||--o{ carts : has
    stores ||--o{ orders : has
    stores ||--o{ store_pages : has
    stores ||--o{ legal_documents : has
    legal_documents ||--o{ orders : accepted_in
    stores ||--o{ newsletter_subscriptions : has
    newsletter_subscriptions ||--o{ newsletter_consent_events : records
    stores }o--o{ products : product_store
    categories }o--o{ products : category_product
    categories ||--o{ categories : parent
    products ||--o{ product_images : has
    media ||--o{ product_images : shown_as
    store_pages }o--o{ media : store_page_media
    customers ||--o{ addresses : has
    customers ||--o{ carts : owns
    customers ||--o{ orders : places
    carts ||--o{ cart_items : contains
    orders ||--o{ order_items : contains
    products ||--o{ cart_items : in
    products ||--o{ order_items : in
```

### Stores

| Table | Columns |
|---|---|
| `stores` | `id`, `slug` unique, `name`, `is_primary` (exactly one), `is_active`, `currency` (default `PLN`), `locale`, `order_number_prefix` unique, `theme` jsonb (`accent`, `accent_dark` as `#rrggbb`, never violet or lavender: HSL hue 236–320° with saturation above 0.12 is a `422`, the same rule as `storeThemeStyle` in `packages/ui`; `preset`, one of `druk`, `auto`, `zabawki`, `druk` when missing; `logo_path`), timestamps |
| `store_domains` | `id`, `store_id`, `host` unique, `is_primary`, timestamps |
| `store_seo_settings` | `id`, `store_id` unique (cascade), `title_template` nullable (must contain `{title}`, may contain `{store}`), `meta_description`, `og_image_media_id` nullable (media library, restrict on delete), `is_indexable` (default true), organization for JSON-LD: `organization_name`, `vat_id` (10 digits), `street_address`, `postal_code`, `city`, `country_code`, `email`, `phone`, `social_links` jsonb (https URLs, up to 10), timestamps; a missing row means the defaults |

### Pages

| Table | Columns |
|---|---|
| `store_pages` | `id`, `store_id` (cascade on delete), `slug` (unique per store), `title`, `draft` jsonb (Puck document), `version` (starts at 1, grows with every saved draft), `published` jsonb nullable (copy of the draft at publication), `published_title` nullable (title at publication), `published_version` nullable, `published_at` nullable, `deleted_at` (soft delete), timestamps |

### Legal documents

| Table | Columns |
|---|---|
| `legal_documents` | `id`, `store_id` (cascade), `type` (`terms`, `privacy`, `cookies`, `returns`, `shipping`, `contact`, `CHECK`), `version` (from 1, unique per store and type), `title`, `body` (Markdown), `effective_from` (date), `is_template`, timestamps; unique (`id`, `store_id`) for the order foreign keys. A row is never updated: every change is a new version |
| `orders` (added) | `accepted_terms_id`, `accepted_privacy_id` nullable; foreign keys (`accepted_*_id`, `store_id`) → `legal_documents` (`id`, `store_id`), restrict on delete, so an order can only point at a version of its own store and an accepted version cannot disappear |

### Newsletter

| Table | Columns |
|---|---|
| `newsletter_subscriptions` | `id`, `store_id` (cascade), `email` (lowercase, unique per store), `status` (`pending`, `confirmed`, `unsubscribed`, `CHECK`), `source` (`form`, `checkout`, `registration`, `CHECK`), `confirm_token_hash` (SHA-256 of the confirmation token, unique, used for lookups), `confirm_token` (the same token encrypted with `APP_KEY`, so a repeated request can resend a link that is still valid; hidden from serialization), `confirm_token_expires_at`, `requested_at`, `confirmed_at`, `unsubscribed_at`, timestamps; index (`store_id`, `status`, `id`) for the admin list |
| `newsletter_consent_events` | `id`, `newsletter_subscription_id` (cascade), `request_event_id` nullable (cascade, self-reference: the `requested` event a `confirmed` event answers), `type` (`requested`, `confirmed`, `unsubscribed`, `CHECK`), `consent_version` (the server-side version of the consent text), `consent_text` (the exact text the person agreed to), `ip_address`, `created_at`. Append-only: the consent trail of a subscription, one row per request, confirmation and unsubscription |

### Catalogue

| Table | Columns |
|---|---|
| `products` | `id`, `name`, `slug` unique, `sku` unique, `description`, `status` (`draft`, `active`, `archived`), `price` (minor units, indexed for the price filter), `currency` (default `PLN`), `stock_quantity` nullable, `lead_time_days` nullable (working days to dispatch a made-to-order product, 1–365), `meta_title`, `meta_description` nullable, `specs` jsonb (`[{label, value}]`, up to 30, labels distinct), `faq` jsonb (`[{question, answer}]`, up to 20, questions distinct), timestamps, soft deletes |
| `product_store` | `product_id`, `store_id`, `is_visible`, `position`; primary key on both ids |
| `categories` | `id`, `store_id`, `parent_id` nullable, `name`, `slug` unique per store, `position`, `description`, `meta_title`, `meta_description` nullable, timestamps; foreign key (`parent_id`, `store_id`) → (`id`, `store_id`), so a parent always belongs to the same store |
| `category_product` | `category_id`, `product_id`; primary key on both ids |
| `product_slug_redirects` | `id`, `product_id` (cascade), `slug` unique, timestamps: former slugs of a product |
| `category_slug_redirects` | `id`, `store_id`, `category_id`, `slug`, timestamps; unique (`store_id`, `slug`), foreign key (`category_id`, `store_id`) → (`id`, `store_id`) cascade |
| `product_images` | `id`, `product_id`, `media_id` (restrict on delete), `position`, timestamps; unique (`product_id`, `media_id`) |

### Media

| Table | Columns |
|---|---|
| `media` | `id`, `disk`, `path` unique (`media/{uuid}/original.{ext}`), `original_name`, `mime_type`, `size`, `width`, `height`, `alt` (default `''`), `focal_x`, `focal_y` (0–100, both or neither, `CHECK`), `variants` jsonb (`[{width, height, path}]`), `status` (`processing`, `ready`, `failed`, `CHECK`; `ready` requires at least one variant, `CHECK`), timestamps. `disk` is the private disk of the original; variants always live on the public disk |
| `store_page_media` | `store_page_id`, `media_id` (both cascade), `in_draft`, `in_published`; primary key on both ids |

### Customers and staff

| Table | Columns |
|---|---|
| `users` | staff accounts for the admin panel |
| `customers` | `id`, `email` unique, `password`, `first_name`, `last_name`, `phone` nullable, `registered_store_id`, `email_verified_at`, timestamps |
| `addresses` | `id`, `customer_id`, `full_name`, `street`, `city`, `postal_code`, `country_code`, `is_default`, timestamps |
| `personal_access_tokens` | Sanctum, polymorphic: tokens belong to a `User` or a `Customer` |

### Carts and orders

| Table | Columns |
|---|---|
| `carts` | `id` uuid, `store_id`, `customer_id` nullable, `idempotency_key` nullable (SHA-256 of the `Idempotency-Key` header, hidden; partial unique index on `store_id` + `idempotency_key` for open carts), `version` (starts at 1), `expires_at` (indexed), `checked_out_at` nullable, timestamps |
| `cart_items` | `id`, `cart_id`, `product_id`, `quantity`, timestamps; unique on `cart_id` + `product_id` |
| `orders` | `id`, `number` unique (store prefix + year + sequence, e.g. `AUTO-2026-000042`), `store_id` (restrict on delete), `customer_id` nullable, `cart_id` uuid unique nullable (idempotency key, no foreign key so pruning carts keeps it), `email`, `status` (check constraint), `currency`, `subtotal`, `shipping_total`, `total`, `shipping_address` jsonb, `placed_at`, `paid_at` nullable, timestamps |
| `order_items` | `id`, `order_id`, `product_id` nullable (set null on delete), `name`, `sku`, `currency`, `unit_price`, `quantity`, `total`, `stock_reserved` |
| `order_number_sequences` | `store_id`, `year`, `last_number`; primary key on `store_id` + `year` |

Order statuses: `pending` → `paid` → `processing` → `shipped` → `completed`, and `cancelled` from `pending`, `paid` or `processing`. Transitions live in one place, an enum with a `canTransitionTo()` method.

Order items and addresses are snapshots: editing or deleting a product never changes a placed order.

## Carts, checkout and orders

- Carts are store-owned and addressed by a random uuid. A guest cart is reachable with its id alone; a cart with `customer_id` only with that customer's token. Cart routes run `AuthenticateCustomerIfPresent`: no `Authorization` header means a guest, any present header without a valid customer token is a `401` (never a silent guest), a token without the `customer` ability a `403`. The middleware has priority over `SubstituteBindings`, and `Cart::resolveRouteBindingQuery` returns only open carts (not expired, not checked out) the caller may see, so everything else is a `404`.
- `POST /carts` for a signed in customer returns their latest open cart in this store (`200`) instead of creating another; a guest gets a new one (`201`) unless the request carries an `Idempotency-Key` header: the same key in the same store returns the same open cart (`200`), so a retried request after a lost response does not leave orphan carts. The key must be a random UUID, because whoever sends it gets the cart, just like with the cart id; only its SHA-256 digest is stored. The lookup takes a shared lock on the store row first (the store → cart order of checkout and store deletion), then an advisory lock on store + digest, then locks the open cart row, and a partial unique index on open carts (`store_id`, `idempotency_key` where not checked out) backs it up; once the cart is checked out or expired the key opens a new cart. The key is a header, not a body field, because it describes the request rather than the cart (the convention of Stripe and the IETF `Idempotency-Key` draft), it is never returned, and it is ignored for a customer, who already gets their single open cart. Every cart has a `version` that grows with each change of its lines. Every change extends `expires_at` (30 days, `shop.cart.lifetime_days`); the scheduler runs `model:prune` for `Cart` daily, outside the store scope.
- Totals are never stored. `CartPricing` loads the products (with trashed ones) and the ids visible in the store and builds a `CartSummary`: lines with the current price, a `problem` (`unavailable` or `insufficient_stock`) for lines that cannot be bought any more, and the subtotal, shipping and total of the available lines. An `unavailable` line keeps only `product_id`, `name` and `quantity` (`product`, `unit_price` and `total` are `null`), so a product that left the store does not leak its live price or images. Shipping is charged when at least one line can be bought, even if it is free. The same summary feeds the cart response and the checkout.
- Adding or changing a line locks the cart row and accepts the product only when it is active, visible in this store and priced in the store currency. The quantity per line is 1–99 and, for tracked stock, at most `stock_quantity`; made to order products have only the per-line cap.
- `POST /checkout` (`PlaceOrder`, one transaction):
  1. takes a shared lock on the store row, then locks the cart row (store → cart → products is the lock order everywhere, so checkout cannot deadlock with deleting the store or changing it), and looks up an order with the same `cart_id`. If one exists, it returns that order with `200` (same response, no second mail); this makes retries and double clicks safe, and the unique `orders.cart_id` backs it up. A customer order is replayed only to its customer (`404` otherwise), a guest order only to a retry with the same email (`409` otherwise), so a leaked cart id alone does not reveal the buyer's address. A checkout of an already checked out cart without such an order is a `409` `cart_checked_out`, and a `cart_version` other than the locked cart's `version` is a `409` `cart_changed`, checked under the same lock, so a client that showed an older summary never places an order for different lines;
  2. rejects an empty cart (`422` on `cart_id`) and lines with a problem (`422` on `items.{product_id}`, the value is the problem code);
  3. locks the product rows in id order, so two checkouts never deadlock, and decrements tracked stock; `order_items.stock_reserved` records which lines did;
  4. takes the next number (prefix from the locked store row) with `INSERT … ON CONFLICT (store_id, year) DO UPDATE SET last_number = last_number + 1 RETURNING last_number`. The row lock is held until commit, so numbers are gap-free per store and year and race-safe;
  5. snapshots items and the address, ties a guest cart to the customer who checks it out, empties the cart and marks it checked out.

  A guest must give `email` and `shipping_address`; the checkout and address requests read their fields from the body only; a customer may use `address_id` (their own address, otherwise `422`) and defaults to the account email. After the commit the `OrderConfirmation` mail is queued with a snapshot (number, lines and totals formatted with `NumberFormatter` in the store locale, address, store name and URL); customer-supplied text in Markdown mails is escaped, so an address cannot add links or images to a store-branded mail; a queue failure is reported and does not fail the checkout. Checkout is limited to 10 requests per minute per IP.
- Statuses: `OrderStatus::canTransitionTo()` is the only source of allowed transitions; the admin response lists them as `allowed_transitions`. `ChangeOrderStatus` locks the order, answers `409` to an invalid transition, sets `paid_at` on `paid`, and on `cancelled` locks the products and returns the reserved stock (only lines with `stock_reserved`, only products that still track stock).
- Revenue counts orders in `paid`, `processing`, `shipped` and `completed`. The dashboard groups money by currency (`sales`, `daily[].revenue` are lists), so stores in different currencies are never summed together; with PLN only every list has one entry.
- A store with orders cannot be deleted and cannot change its `order_number_prefix` (`409`): numbers are globally unique, and a prefix freed by one store and reused by another would collide with existing numbers forever. Both checks run under the store row lock that checkout also takes. Without orders, deleting a store removes its carts and number sequences.
- Amounts on orders are `bigint`, so a valid cart (price up to 1,000,000.00 × 99) never overflows. Stores accept only `PLN` for now, because product prices are entered in PLN; a store in another currency would list products nobody can buy.

## Store pages and theme presets

Niche stores differ in more than the accent colour. Every store has a **theme preset** (`theme.preset`: `druk`, `auto` or `zabawki`, radii and heading style, `druk` by default) and a **home page built in Puck** from blocks shared by the admin editor and the storefront renderer (`packages/blocks`).

- A page is a Puck document `{root: {props}, content: [{type, props}]}`, stored by `PageData` (a value object with its own cast). Empty objects stay objects on the way back (`"props": {}`), so Puck reads exactly what it saved. Zones and slots are not used; `data` accepts only `root` and `content`.
- Validation (`SavePageRequest`): `content` is a list of at most 50 blocks (`shop.pages.max_blocks`), every block has only `type` and `props`, `type` is on the whitelist (`PageBlockType` enum), `props` is an object with a string `id` unique on the page, `root.props` is an object, and the whole document is at most 256 KB of JSON (`shop.pages.max_bytes`). Block props are not validated in the API: the renderer owns them and ignores what it does not know.
- Optimistic locking: `version` grows with every saved draft. `PUT …/pages/{slug}` sends the version the editor loaded (`0` creates the page) and `POST …/publish` the version it publishes; any other version is a `409` `page_changed` (also when the page was deleted or created in the meantime, and for a publish of a page that no longer exists), so a second tab never overwrites or publishes a draft its user has not seen. Deleting a page is a soft delete that keeps the row as a tombstone: creating the slug again restores it with the next version, so an editor still open on the old page cannot overwrite the new one with a version number that started over. Writes take a transaction advisory lock per store and slug (`store_pages:{store_id}:{slug}`).
- Publishing copies the draft into `published` with its title (`published_title`) and `version` (`published_version`), so a title changed only in the draft never reaches the storefront; `has_unpublished_changes` in the admin response is `published_version !== version`. `DELETE …/publish` withdraws the page from the storefront and keeps the draft, `DELETE …/pages/{slug}` removes the page.
- The storefront reads only the published copy through `PublishedPages` (cache-aside in Redis, one hour, `shop.pages.cache_ttl`); a page that is not published is cached as missing, so unknown slugs do not hit the database either. Each store and slug has a generation counter (`store_pages:generation:{store_id}:{slug}`) and the value lives under `store_pages:published:{store_id}:{slug}:{generation}`. Publishing, withdrawing, deleting and the page seeder only increment the generation after the commit; they never write page data. A reader that loaded the row before a change can only fill the key of the old generation, which nobody reads any more, so a delayed write can never bring back a withdrawn page.
- Admin page routes take the store from the path, not from the switcher: `ScopeToRouteStore` runs the request as `{store}`, so the global scope still guards every query and `ResolveStoreFromHeader` is removed from these routes, so a stale or unknown `X-Store-Id` from the switcher is ignored (and not documented) there.

### Blocks

The whitelist in `App\Enums\PageBlockType` and the block config in `packages/blocks` must list the same names. Props of the seeded pages (`PageSeeder`) follow this contract; links are storefront paths, categories and products are referenced by slug, so a page survives a reseed and reads the same data as the storefront API. Every block also has the Puck `id`.

| Type | Props |
|---|---|
| `Hero` | `eyebrow`, `title`, `lead`, `primaryLabel`, `primaryHref`, `secondaryLabel`, `secondaryHref`, `imageId` (media id or `null`: placeholder), `imageAlt` (empty: the media alt), `tone` (`light`, `dark`) |
| `UspBar` | `items[]`: `title`, `text` |
| `CategoryTiles` | `title`, `items[]`: `category` (slug), `description`; `linkLabel`, `linkHref` |
| `ProductGrid` | `title`, `source` (`newest`, `category`, `manual`), `category` (slug, for `category`), `products[]`: `product` (slug, for `manual`), `limit` (1–12), `linkLabel`, `linkHref` |
| `Banner` | `eyebrow`, `title`, `text`, `ctaLabel`, `ctaHref`, `imageId` (optional side photo), `imageAlt`, `tone` (`accent`, `dark`, `soft`) |
| `MadeToOrder` | `eyebrow`, `title`, `text`, `steps[]`: `label`, `title`, `text` |
| `TextImage` | `eyebrow`, `title`, `text`, `imageId`, `imageAlt`, `imageSide` (`left`, `right`), `items[]`: `label`, `title`, `text` |
| `LinkTiles` | `title`, `items[]`: `label`, `text`, `href` |
| `Gallery` | `title`, `layout` (`grid`, `carousel`), `items[]`: `imageId`, `alt` (empty: the media alt), `caption` |
| `Newsletter` | `eyebrow`, `title`, `text`, `buttonLabel`, `tone` (`accent`, `dark`, `soft`); renders a plain `<form method="post" action="/newsletter">` |

Empty strings mean "not shown"; a category or product slug that no longer exists in the store is skipped by the renderer, and so is a media id that is not in the library (or not used by the published page). A prop named `imageId` or ending in `ImageId`, at any depth, holds a media id: `PageData::mediaIds()` in PHP and `isMediaField()` in `packages/blocks` use the same rule, so the usage index, the loader and the admin picker agree without a list of fields.

Storefront rendering:

- The home loader reads `GET /pages/home`; a `404` (no page or not published) falls back to the default layout of the store's preset (`defaultHomePage(preset)` in `packages/blocks`), which matches the designed home of that preset.
- Blocks never fetch in the browser. The loader walks the page (`collectBlockSources`), fetches every category and product source once on the server (categories from the tree, products by slug, newest, or per category with the largest requested limit, images in one `GET /media?ids[]=` of up to 100 ids), and passes ready data to `<Render>` through Puck metadata.
- Images render as `<img>` with `srcset` from the variants, `sizes` per block, `width` and `height` of the original (no layout shift) and `object-position` from the focal point. The hero image loads eagerly with `fetchpriority="high"`, every other image lazily. A gallery thumbnail is a link to the largest variant, so it works without JavaScript; with it, the link opens a lightbox (`Dialog` from `packages/ui`: native `<dialog>`, focus trap, Escape and a backdrop click close it, arrows move between photos, focus returns to the thumbnail). The carousel layout is a scroll-snap row with previous and next buttons.
- The storefront imports only `Render` and the config; the Puck editor and its CSS are loaded by the admin alone.
- Blocks are styled with the theme tokens only, so the same page reads correctly in every preset and in dark mode.

Admin editor (`/pages`, then `/pages/{store}/{slug}`):

- The Puck editor is a `.client` module loaded with `React.lazy` after hydration, so neither the server bundle nor the first paint carries it; the server renders a placeholder. The config is `blockConfig` from `packages/blocks` with the category and product slug fields replaced by selects built from the admin API (the store's category tree and its active, visible products).
- Image fields (see the naming rule above) are replaced by a custom field with the media picker; the editor keeps a cache of the thumbnails it already knows (seeded from the preview data) and loads a missing one by id.
- The preview runs in Puck's iframe with the store's `data-preset`, `data-brand` and accent variables on its root, so it reads like the storefront. Its data comes from the BFF: the loader and a `…/preview` resource route walk the page with `collectBlockSources` and fetch the same public endpoints as the storefront home (`X-Store-Domain` of the store's primary domain); images come from the admin media API instead, because a draft may use photos that no published page uses yet; the editor posts the sources as JSON to the resource route only when they change, without revalidating the editor loader, and a failed preview shows a warning and keeps the last data and the draft.
- Save and publish post JSON to the route action, which validates the document (an object with a `content` list of known blocks with unique ids; an empty list is a valid page) and answers `422` instead of normalising a malformed body into an empty page. The editor sends the version of its own snapshot, not of the latest loader data: it moves only with a confirmed save or publish and with „Wczytaj aktualną wersję”, so a revalidation after another action cannot make a stale tab look current. Publishing with unsaved changes saves the draft first and publishes the version it got back. A `409 page_changed` keeps the local changes on screen and offers to load the current version. Unsaved changes block in-app navigation (`useBlocker`) and warn on `beforeunload`.

## Store scoping

- `CurrentStore` is a request-scoped service with three states: one store, all stores (explicit, admin only) or unresolved. `runAs(Store)` and `runAcrossAllStores()` switch it for a callback, e.g. in queued jobs, seeders and commands.
- `ResolveStoreFromDomain` middleware (storefront routes) reads `X-Store-Domain`, finds the `store_domains` row, and fails with `404` for an unknown or inactive store.
- `ResolveStoreFromHeader` middleware (admin routes) reads the optional `X-Store-Id`; without the header the admin works across all stores, an empty, malformed or unknown id is a `404`.
- Both resolvers have priority over `SubstituteBindings`, so route model binding is already scoped to the store.
- `BelongsToStore` trait on store-owned models:
  - adds a global scope: `where store_id = current` for one store, no condition in the all-stores mode, `StoreNotResolvedException` when unresolved;
  - fills `store_id` on create and rejects a row for another store;
  - rejects moving a row to another store and updating or deleting a model that belongs to another store than the current one.
- Bulk writes (`insert`, `upsert`) skip model events, and PostgreSQL `ON CONFLICT` ignores the scope. Store-owned models use them only with an explicit `store_id` and a conflict key containing it.
- Queued jobs carry the store id and record ids, not serialized store-owned models, and query inside `runAs()`.
- Exactly one primary store, always active: the partial unique index prevents two, and `SaveStore` / `DeleteStore` move the flag in a locked transaction, make the first store primary and answer `409` to deleting, demoting or deactivating the current primary.
- Products are scoped through `product_store` with a dedicated `visibleIn(Store)` scope, because they are not owned by one store.

## Authentication

- Admin: `POST /api/v1/admin/auth/login` returns a token whose tokenable is a `User`, named `admin`, with the `admin` ability, valid for 12 hours.
- Customer: `POST /api/v1/auth/register` and `POST /api/v1/auth/login` return a token whose tokenable is a `Customer`, named `storefront:{store slug}`, with the `customer` ability, valid for 30 days. Lifetimes are set in `config/auth.php` (`token_lifetime`); the `scheduler` container runs `schedule:work`, which prunes expired tokens daily.
- Token separation: two Sanctum guards, `admin` (provider `users`) and `customer` (provider `customers`). Sanctum accepts a token only when its tokenable matches the guard's provider, so a customer token is a `401` on admin routes and the other way round; `CheckAbilities` additionally requires the matching ability (`403`). Session authentication is off (`sanctum.guard` is empty).
- All admin routes except `auth/login` sit behind `auth:admin`, which runs before the store is resolved, so an anonymous request never learns whether a store id exists. Both logout routes (`POST /auth/logout`, `POST /admin/auth/logout`) need only the token, so a stale store header cannot block revoking it.
- Login answers one generic `422` (`auth.failed`) for an unknown email and a wrong password, and checks a dummy hash when the account does not exist so the timing is the same. Every attempt is counted before the password check (atomic increment), five attempts per account and IP lock the login for a minute (`429` with `Retry-After`), and a successful login resets the counter and rehashes an outdated password hash; on top of that `auth/*` routes allow 30 requests per minute per IP and registration 10 per hour per IP. The dummy hash is generated once for the active hashing settings and cached.
- Client IP: the API trusts `X-Forwarded-For` only from private networks (nginx and the SSR containers). nginx, as the first hop, overwrites `X-Forwarded-For` with the connection address, and the BFF forwards that header on its API calls, otherwise all shoppers share the SSR server's rate-limit bucket. A forged header from a public address is ignored.
- Passwords use `Password::defaults()`: at least 8 characters locally, 10 with mixed case, numbers and a breach check in production, at most 72 bytes and no null bytes (bcrypt limits). Registration hashes the password explicitly, so a hash-shaped password is stored as a password. Credentials are read from the request body only, never from the query string. Emails are stored in lower case.
- Registration creates the customer and its token in one transaction and ties the customer to the store it came from (`registered_store_id`); a duplicate email, including one from a concurrent request, is a `422`. After the commit it queues a `CustomerWelcome` mailable with a snapshot of the store name, locale and URL (no models), so the mail survives store changes. A failure to queue the mail is reported and does not fail the registration.
- Both React Router apps keep the token in their own encrypted session cookie (`createCookieSessionStorage`) and call the API from loaders and actions. The browser talks only to its own domain.

## Media library

One global library for every store (`App\Media`), the same as products: a photo can show on a product and on pages of several stores.

- Upload (`UploadMedia`): up to 20 files per request (`shop.media.max_files`), each at most 10 MB (`SHOP_MEDIA_MAX_KILOBYTES`). The type is checked from the content, not the name: `File::image()` limits the guessed MIME type to JPEG, PNG, WebP and AVIF, and `RasterImage` reads the header with `getimagesize`, rejects anything else (an SVG or a text file renamed to `.png`), images larger than 8000 px on a side or 40 megapixels in total (`shop.media.max_pixels`, the budget that fits the 512 MiB memory limit of a worker), and files that do not decode (a truncated JPEG: `ImageDecoder` decodes with `gd.jpeg_ignore_warning` off). The original is stored on the private `local` disk as `media/{uuid}/original.{ext}` with the extension guessed from the content; it keeps its EXIF data (GPS included) and is never served. A failure inside the transaction removes the files it already wrote.
- Variants: `ProcessMedia` (queued, 3 tries with backoff) decodes the original with intervention/image (GD driver, EXIF orientation applied, animation ignored, metadata stripped), checks the pixel budget again before decoding, and writes WebP copies 400, 800 and 1600 px wide (`shop.media.widths`, quality 80) to the public disk, only those smaller than the original plus the original width when it fits under the largest one. It scales one image down in place from the largest width to the smallest instead of cloning the full raster for each width. A new upload is `processing`; the job marks it `ready`. When the dispatch fails (`MediaProcessing::start` reports it) or the last try fails (`failed()`), the image is `failed`, and `POST /admin/media/{media}/retry` (`RetryMediaProcessing`, `409` `media_not_failed` for any other status) sends it back to processing. Every `url` the API returns is the largest variant (`null` until there is one), never the original. A reprocess removes variants that are no longer produced; if the row was deleted in the meantime, the new files are removed too.
- Only `ready` images can be used: attaching to a product (`422` `media_ids`), the store's sharing image (`422`) and publishing a page that uses an image without variants (`422` on `data`) are refused, the storefront endpoint returns only ready images, and the admin picker cannot select the others.
- Usage: products point at media through `product_images.media_id` (restrict), store SEO settings through `store_seo_settings.og_image_media_id` (restrict), pages through `store_page_media`, which `PageMediaUsage` rebuilds from `PageData::mediaIds()` of the draft and of the published copy on every page save and delete (a soft-deleted page keeps no usage). Media rows are locked `FOR SHARE` while the index is written, so they cannot be deleted halfway. A page draft may use at most 100 different images (`shop.pages.max_media`, `MAX_PAGE_MEDIA` in `packages/blocks`): `SavePageRequest` answers `422` on `data` above it, and the editor counts the images on every change (`exceedsMediaLimit`), shows a warning and disables saving and publishing, so the loader's single `GET /media?ids[]=` of up to 100 ids always covers the page.
- Delete (`DeleteMedia`): locks the row `FOR UPDATE`, and answers `409` `media_in_use` when a product that is not deleted shows it, a store uses it as its sharing image or a published page uses it; a draft alone does not block (the block then falls back to its placeholder). The images of soft-deleted products are detached, and the files go after the commit.
- The storefront endpoint returns only media used by a published page of the current store, so it does not expose the whole library of every store.

Admin (`/media` and the `MediaPicker`):

- `/media` is the library page: search, a grid of thumbnails with pagination (an image without variants shows its status instead), and a side panel for the selected photo (`?id=`) with the alt text, the focal point (click on the preview or type the percentages), the status, the variants, „Ponów przetwarzanie” for a failed image and the delete button with confirmation; a `409` shows the list of places that use the photo. While an image is processing the page revalidates every 2 seconds. Every action is a form that works without JavaScript; with it, uploads go through the drag-and-drop uploader with a progress bar.
- Uploads stay under the 24 MB body limit of nginx: the uploader sends every file in its own request, three at a time, with one progress bar for all bytes, and keeps the files that went through when another fails; the BFF splits a form upload (without JavaScript, or on the product form) into requests of at most 20 MiB (`uploadBatches`).
- `MediaPicker` is a modal (`Dialog`): search with debounce, „Wczytaj więcej” paging, the uploader (new photos are selected as soon as they are processed: the picker polls the processing ones by id every 2 seconds), single or multiple selection of ready images only (`aria-pressed` tiles), and a details panel to edit the alt text. It talks to BFF resource routes (`/media/api`, `/media/api/{id}`, same-origin only for writes), so the browser never sees the admin token.
- The product form attaches photos through the picker (`attach-images`); without JavaScript it falls back to a multipart upload that adds the files to the library and attaches them. Removing a photo from a product only detaches it.

## Listing filters and SEO

Filters (`StorefrontCatalogue::listing()`): `ProductFilters` carries the category, search, price range and availability. Availability is a SQL `CASE` on `stock_quantity` (`ProductAvailability::sqlExpression()`), so the filter, the facets and the resource agree. Each facet runs the same query with every filter except its own (`Facet` enum), so ticking "na zamówienie" still shows how many products are in stock. Category counts use a recursive CTE over the store's categories, so a parent counts the products of its subcategories once.

Storefront listings (`/katalog`, `/c/{slug}`, `/szukaj`) keep the filters in the URL with Polish parameters (`dostepnosc=w-magazynie|na-zamowienie|niedostepne`, `cena-od`, `cena-do` in złoty). The panel is a GET form: without JavaScript it submits with „Zastosuj”, with JavaScript a checkbox submits right away and the page navigates without a full reload. The checkboxes and price fields are controlled and resync when the URL filters change, so the form keeps its DOM node and the focus after an auto-submit. On mobile the „Filtry” button is the `<summary>` of a `<details>`: without JavaScript it unfolds the form inline, with JavaScript the click opens the same form in a modal `<dialog>`. Active filters show as removable chips with „Wyczyść filtry”; chip links are built from the parsed filters (a reversed price range is already swapped), not from the raw query. Subcategory links on a category page carry the active filters and drop the page number, matching the counts they show. An empty result offers clearing the filters, and a page past the end redirects to the last page (to the first for an empty result).

Meta (`app/seo/meta.ts`): every route builds its tags with `pageMeta()`: the title through the store's template (default `{title} · {store}`, the home page uses the bare store name), description (falls back to the store description), absolute canonical on the store's primary domain, Open Graph and Twitter cards (image falls back to the store's sharing image from the media library, with `og:image:width`, `og:image:height` and `og:image:alt`, then to its logo) and `robots`. Cart, checkout, account, auth and search pages are `noindex`; a store with indexing off is `noindex, nofollow` everywhere. Filtered or re-sorted listings are `noindex, follow` with the canonical on the clean listing; paginated pages keep a canonical to themselves (`?strona=2`). Canonicals are built from `CATALOGUE_PATH` and `categoryHref()`, never from the request path, and a non-canonical spelling (`/KATALOG/`, `/c/lampki/`, `/k%61talog`) answers `301` to the canonical path with the query kept. The title template is formatted by `formatPageTitle()` from `packages/ui`, which the admin search preview uses too.

JSON-LD (`app/seo/json-ld.ts`, one `@graph` per page, `<` `>` `&` U+2028 U+2029 escaped so text cannot close the script): Organization and WebSite with a SearchAction on the home page; Product with Offer (`InStock`, `OutOfStock`, made to order as `PreOrder` with `deliveryLeadTime`, since schema.org has no "made to order"), specification as `additionalProperty`, BreadcrumbList and FAQPage on a product; BreadcrumbList and CollectionPage with an ItemList on a category.

Site files are storefront resource routes, per host: `/robots.txt` (private paths disallowed and the sitemap; with indexing off only the private paths, so crawlers can still fetch the pages and see their `noindex`), `/sitemap.xml` (home, `/katalog`, categories, products and the legal documents in force with `lastmod`, the `effective_from` of the version for documents), `/llms.txt` (store summary, categories, key pages, links to the legal documents under „Zakupy i zasady”, per llmstxt.org) and `/llms-full.txt` (the same plus products with price, availability and summary). Above 50 000 URLs `/sitemap.xml` becomes a sitemap index of `/sitemaps/pages.xml` and `/sitemaps/products-{n}.xml`, one file per API page. `/llms-full.txt` reads the products page by page and stops at 512 KiB, with a note that the list is cut and a link to the sitemap. They read `GET /sitemap`, `GET /sitemap/products/{page}` and `GET /legal`; the files are served with `Cache-Control: public, no-cache` and an `ETag` (a matching `If-None-Match` gets `304`), so a hidden product disappears on the next request. Sitemap and llms files answer `404` for a store with indexing off, and so does the API.

The API keeps the catalogue map in Redis under a version key (`catalogue_map:version`). `CatalogueMapObserver` on `Product`, `Category` and `StoreSeoSettings` bumps the version after the commit (`DB::afterCommit`), so a hidden, archived or deleted product, a changed store assignment, a renamed category or a switched-off index leaves the map at once; the old keys simply expire. Store assignments go through `SaveProduct`, which saves the product, so they bump the version too. The map summary holds the categories and product counts only; products are read in pages of `shop.seo.sitemap_page_size` (`SHOP_SITEMAP_PAGE_SIZE`, default 5000) with the columns the map needs and a cursor.

Renamed slugs: saving a product or category with a new slug remembers the old one. A former slug stays reserved for its owner: validation refuses it for another product (or another category of the same store), and the owner taking it back drops only its own redirect. When a product or category is not found, the storefront asks `/redirects/...` and answers `301` to the current URL with `Cache-Control: no-store`, so the browser does not cache a move that may be undone.

Admin: the product form edits the lead time (inside "na zamówienie"), the specification and the questions (rows added and removed with JavaScript, one blank row always present without it), and the search title and description with a live search result preview that applies the title template of the store in scope (`title_template` comes with `GET /stores`). The category form adds the description (shown above the listing) and the same preview. `/stores/{id}/seo` edits the store settings; the sharing image comes from the `MediaPicker` (a warning below 1200 px), and the library refuses to delete an image a store shares (`409` `media_in_use`, listed as the store's sharing image).

## Legal documents

Every store has its own terms, privacy policy, cookie policy, returns and complaints, delivery and payments, and contact page (`App\Legal`).

- Versions: `PublishLegalDocument` takes the version the editor loaded (`0` for the first one) under a transaction advisory lock per store and type; any other number is a `409` `legal_document_changed`. A new version takes effect on `effective_from`, which cannot be earlier than today or than the date of a version already announced, so versions and dates go in the same order. "Today" is the calendar day in `Europe/Warsaw` (`shop.legal.timezone`), not UTC, so a version dated tomorrow does not appear an hour or two early.
- The version in force is the newest one with `effective_from` up to today; the "upcoming" one is the announced version with the earliest `effective_from` (the highest version on a tie). The storefront shows the version in force and, when there is one, the announced text with its date, which is how a change of terms is announced in advance.
- Markdown is rendered by the API (`LegalMarkdown`, league/commonmark with GitHub tables): raw HTML is escaped, `javascript:` and other unsafe links are dropped. Clients receive `html` and insert it through `RichText` in `packages/ui`, the only place with `dangerouslySetInnerHTML` for documents; the `rich-text` utility styles it in every preset.
- Checkout: when the store has terms or a privacy policy in force, `accept_terms: true` is required (`422` otherwise, read from the body only, never the query string), together with `accepted_terms_id` and `accepted_privacy_id`: the versions the customer saw. `PlaceOrder` compares them with the versions in force inside the order transaction and answers `409` `legal_acceptance_outdated` when one changed in the meantime, so an order never records a version the customer did not see. The storefront form shows one required checkbox with links to both documents (opened in a new tab, so the form stays) and sends their ids as hidden fields; after a `409` the loaders revalidate, the links point at the new versions and the checkbox comes back unchecked with a message. The admin order view lists the accepted versions with links to their text.
- Cookies: the storefront only sets cookies needed to provide what the customer asks for (session, cart, flash message, order confirmation), all `httpOnly` and host-only. Such cookies do not need consent, so the store shows **no cookie banner**; the seeded cookie policy lists them. A store that adds analytics or marketing cookies must add a consent banner first.
- Seed data: `LegalDocumentSeeder` gives every store all six documents as version 1, marked `is_template`, from Polish templates in `database/seeders/legal/*.md` with the store name and domain filled in and the rest marked `[UZUPEŁNIJ]`. The admin shows them as "Szablon do uzupełnienia" until a new version is published.

Storefront paths: `/regulamin`, `/polityka-prywatnosci`, `/polityka-cookies`, `/zwroty-i-reklamacje`, `/dostawa-i-platnosci`, `/kontakt` (one route module registered six times). The store layout loads the list of documents in force for the footer ("Informacje"); a failure there leaves the footer without the links instead of failing the page.

Admin: `/legal` lists the documents of the selected store with the version in force, the announced one and the state (missing, template, filled in); `/legal/{store}/{type}` is the editor: title, effective date (`min` set to the earliest allowed date), Markdown body, a preview rendered by the API (`Podgląd`, works without JavaScript and keeps the typed text), the history of versions with each old text under `?wersja=`, and the `409` message that keeps the text in the form.

## Newsletter

Every store has its own subscriber list with double opt-in (`App\Newsletter`). One address can subscribe to several stores; each subscription is separate.

- Request: every valid request that is not a bot (form, checkout, registration) goes through `NewsletterOptIn`, which only queues an encrypted `ProcessNewsletterRequest` job, the same for every address, and reports a failed dispatch instead of failing. The worker runs `RequestSubscription` as the job's store (`CurrentStore::runAs`, a worker has no request to resolve it from): an existing row is locked `FOR UPDATE` before its status is read (a transaction advisory lock per store and address guards only the creation of a new row), so a request racing a confirmation cannot attach a new token to a confirmed subscription. A confirmed address is left alone and gets no mail. A pending one whose token is still valid and was requested with the current consent version gets the same link again; otherwise the address becomes `pending` with a new random token (48 characters, valid for 48 hours, `shop.newsletter.confirm_ttl_hours`), a `requested` event with the consent version, its text and the IP, and a queued confirmation mail with `/newsletter/potwierdz?token=…`.
- Anti-enumeration: `POST /newsletter/subscriptions` answers `204` with no body for a new, pending and confirmed address alike, takes the same time for each (all work happens in the worker) and stays `204` when the queue is down; a filled honeypot (`website`) is dropped silently. Only a malformed address or a missing consent is a `422`. The `newsletter` limiter allows 5 requests a minute per IP; the confirmation mail itself is limited in the worker to 5 an hour per store and address (`shop.newsletter.confirmation_mails_per_hour`), whatever the entry point, so it cannot be used to flood a mailbox. The token endpoints have their own limiter (20 a minute per IP).
- Confirmation (`ConfirmSubscription`): the token must belong to the store of the request and not be expired, checked before anything else (`404` otherwise, one message for all cases). It sets `confirmed`, clears the stored token and writes a `confirmed` event that points at the `requested` event it answers (`request_event_id`) with that request's consent version and text, then queues a welcome mail. Confirming again with the same link is a `200` without a second mail. Responses carry only `status`, never the address. `POST /newsletter/consent` returns the consent text of the request behind a token, which the confirmation page shows above the button.
- Unsubscribe (`Unsubscribe`): the token is `{id}.{HMAC-SHA256(id|store_id|email, APP_KEY)}`, stateless and stable, checked with `hash_equals` against a subscription of the store of the request. It is idempotent, clears a pending confirmation token and records an `unsubscribed` event. Every newsletter mail must carry it; the welcome mail does, in the footer and in `List-Unsubscribe: <…/newsletter/wypisz/jednym-kliknieciem?token=…>` with `List-Unsubscribe-Post: List-Unsubscribe=One-Click` (RFC 8058).
- Consent: the server decides what was agreed to. Clients send only `consent: true`; the text comes from `NewsletterConsent::current()` (`shop.newsletter.consent_version` and `newsletter.consent.{version}` in `lang/`, the same text as `NEWSLETTER_CONSENT_TEXT` in `packages/blocks` shown next to every form). The confirmation mail quotes it. Because a confirmation is tied to its request, the CSV export pairs each subscription's latest request with its own confirmation, so a cycle of unsubscribe and sign-up again never mixes dates or texts of two cycles. The IP is the client's (`X-Forwarded-For` from the BFF, trusted proxies only).
- Mails in the queue are encrypted (`ShouldBeEncrypted`), so the Redis payload holds no address or token in clear. nginx logs with a `redacted` format that replaces the query string of any URL (and referrer) carrying `token=` with `?[redacted]`.
- Checkout and registration accept an optional `newsletter_consent` (boolean); when `true`, the subscription is requested after the order or the account is created, with source `checkout` or `registration`, through the same `NewsletterOptIn` and limits as the form. A failure there is reported and does not fail the order or the registration. The storefront checkboxes are unchecked by default.

Storefront:

- The footer form and the `Newsletter` block work without JavaScript: both post to `/newsletter`, whose action calls the API and redirects back to the page in `Referer` (same origin only, otherwise `/newsletter`) with a flash message; an invalid address renders `/newsletter` with the error and the typed address. With JavaScript, the footer submits through a fetcher with `inline=1` and shows the result in place.
- `/newsletter/potwierdz` and `/newsletter/wypisz` show a button that posts the token, because mail scanners open GET links and would confirm or unsubscribe on their own. Both are `noindex` and send `Referrer-Policy: no-referrer`, so the token does not leak.
- `/newsletter/wypisz/jednym-kliknieciem` is a resource route for mail clients: `POST` with the form field `List-Unsubscribe=One-Click` unsubscribes (`200`, `404` for a bad token, `400` without the field), `GET` redirects to the page with the button, other methods get `405`.

Admin: `/newsletter` lists the subscribers of the selected store with status tabs (with counts), search by address and pagination; `Eksportuj CSV` downloads `/newsletter/{store}/export` with the same filters, streamed from the API. The CSV (UTF-8 with BOM for spreadsheets) has `email`, `status`, `source`, the three dates, the consent version and text and the request and confirmation IPs; a cell starting with `=`, `+`, `-`, `@`, tab or carriage return gets a leading `'` so a spreadsheet does not run it as a formula.

## API contract

Base path `/api/v1`. JSON only. Laravel API Resources, standard Laravel validation errors (`422` with `message` and `errors`), `409` with `message` and a stable `reason` code for a request that breaks a business rule (`primary_store_required`, `store_has_orders`, `category_has_children`, `invalid_order_transition`, `cart_checked_out`, `cart_changed`, `page_changed`, `media_in_use`, `media_not_failed`, `legal_document_changed`, `legal_acceptance_outdated`), so clients branch on the code and show the translated message, paginated lists with `data`, `links` and `meta`. Creating endpoints answer `201`. Every status an endpoint can return is in the spec: controllers return the status as a literal in each branch (so Scramble infers both `200` and `201`), and `@throws` on the controller method documents `404` and `409` raised inside actions, `MiddlewareResponsesTransformer` adds `400` (no store selected) and the `401`/`403` of the optional customer token, and `CheckoutRequestVariants` splits the checkout body into `GuestCheckoutRequest` and `CustomerCheckoutRequest`; `ApiDocsTest` fails when a successful response is typed as a bare string. Stores and categories are short lists and are not paginated. Updates are `PATCH` with only the fields that change; `PUT` is not routed (`405`). The one exception is the page draft, which the editor always replaces as a whole document, so it is a `PUT`.

Language of messages (validation errors, `409` messages, `auth.failed`):

- storefront: the language of the resolved store's `locale` (`ResolveStoreFromDomain` sets it; a regional `pl-PL` uses the `pl` translations), because the language is part of the store, the same as for its emails; `Accept-Language` is ignored, so a page and its error messages are never in two languages;
- admin: always Polish (`shop.admin_locale`, set by `UseAdminLocale` before authentication), because the panel UI is Polish only and browsers often prefer English on a Polish user's machine;
- anything else (e.g. customer logout) uses `APP_LOCALE`.
- `401` answers with the translated `errors.unauthenticated` and the login lock with `auth.throttle` (`Retry-After` stays).

Translations live in `lang/{pl,en}`: `validation.php` (Polish rules and field names in Polish, English falls back to the framework), `auth.php`, `passwords.php`, `pagination.php`, and `errors.php` for domain messages (conflicts, cart, address and category rules). Messages built in code go through `__()` or `ValidationMessage::for()`, which also translates the field name; error keys in `errors` stay the field names, only the texts change.

Money is `{"amount": <minor units>, "currency": "PLN"}`. Product `availability` is `in_stock`, `out_of_stock` or `made_to_order` (`stock_quantity` is `null`).

Image variants are stored on the `public` disk and originals on the private `local` disk. Nginx serves `storage/app/public` under `/storage/` through an `alias` (the directory is mounted read-only into the nginx container), so no `storage:link` symlink is needed. Every image is a row of the media library (see [Media library](#media-library)).

### Storefront (header `X-Store-Domain` required)

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/store` | — | Current store: name, `is_primary` (the main store or a niche one), currency, locale, `theme` (`accent`, `accent_dark`, `preset`), `logo_url`, `url` (origin of the primary domain), `seo` (settings, `og_image` and organization, defaults when not set) |
| GET | `/pages/{slug}` | — | Published page of the store: `slug`, `title`, `published` (Puck document), `published_at`; `404` when the page does not exist or is not published. Served from Redis |
| GET | `/categories` | — | Category tree of the store |
| GET | `/products` | — | Active products visible in the store; `category` (slug, includes subcategories), `search` (name or SKU), `sort` (`position`, `newest`, `price`, `-price`, `name`), `page`, `per_page` (max 48), `slugs[]` (up to 48 slugs in one request; slugs that are missing or not visible are skipped, `per_page` defaults to their number), `price_min`, `price_max` (minor units, inclusive), `availability[]` (`in_stock`, `made_to_order`, `out_of_stock`); only the main image. `meta.facets` holds counts per availability, the price range and product counts per category (subcategories included), each computed with every filter except its own |
| GET | `/sitemap` | — | Catalogue map summary for `sitemap.xml` and `llms.txt`: categories (`slug`, `name`, `parent_slug`, `description`, `updated_at`), `products` (`total`, `made_to_order`, `per_page`, `last_page`) and `updated_at`; `404` when the store is not indexable; cached per store until a product, category or SEO setting changes |
| GET | `/sitemap/products/{page}` | — | One page of visible active products (`slug`, `name`, `summary`, `price`, `availability`, `lead_time_days`, `updated_at`) in store order; `404` past the last page or when the store is not indexable |
| GET | `/redirects/products/{slug}`, `/redirects/categories/{slug}` | — | Current slug for a former one (`{slug}`), `404` when there is none or the product is not visible in the store |
| GET | `/products/{slug}` | — | Product details with images |
| GET | `/legal` | — | Documents in force in the store (`type`, `title`, `version`, `effective_from`), in a fixed order |
| GET | `/legal/{type}` | — | The version in force with `html` and `upcoming` (the announced version with its `html`, or `null`); `404` when nothing is in force yet |
| POST | `/newsletter/subscriptions` | — | `email`, `consent` (`true`), honeypot `website`; always `204`, the same for every address |
| POST | `/newsletter/consent` | — | `token`; the consent behind a pending confirmation (`version`, `text`), `404` for an unknown, expired or foreign token |
| POST | `/newsletter/confirm`, `/newsletter/unsubscribe` | — | `token`; the subscription `status` (no address), `404` for an unknown, expired or foreign token |
| GET | `/media` | — | `ids[]` (1–100): ready media used by a published page of this store (`url`, `alt`, `width`, `height`, `focal_point`, `variants`); other ids are skipped |
| POST | `/carts` | optional | Create a cart (`201`), or return the customer's open cart or the open cart of the same `Idempotency-Key` header (`200`) |
| GET | `/carts/{cart}` | optional | Cart with lines (`product`, `quantity`, `unit_price`, `total`, `is_available`, `problem`), `items_count`, `subtotal`, `shipping`, `total`, `version`, `expires_at` |
| POST | `/carts/{cart}/items` | optional | Add `quantity` of `product_id` to the line; returns the cart |
| PATCH | `/carts/{cart}/items/{product}` | optional | Set the quantity; returns the cart |
| DELETE | `/carts/{cart}/items/{product}` | optional | Remove the line; returns the cart |
| POST | `/checkout` | optional | `cart_id`, `email`, `address_id` or `shipping_address`, optional `cart_version`, `accept_terms` (required `true` when the store has terms or a privacy policy in force) with `accepted_terms_id` and `accepted_privacy_id`, optional `newsletter_consent` (boolean); `201` with the order, `200` with the same order on a retry, `409` `cart_changed` when `cart_version` is not the current version, `409` `legal_acceptance_outdated` when an accepted document is no longer in force |
| POST | `/auth/register` | — | Create a customer account; optional `newsletter_consent` |
| POST | `/auth/login` | — | Customer token |
| POST | `/auth/logout` | customer | Revoke the token |
| GET | `/me` | customer | Profile |
| GET, POST | `/me/addresses` | customer | Saved addresses; the first one becomes the default, `is_default: true` moves the default |
| PATCH, DELETE | `/me/addresses/{address}` | customer | Edit or delete; deleting the default promotes the newest remaining address, unsetting it directly is a `422` |
| GET | `/me/orders` | customer | Orders of the customer in this store, newest first; `page`, `per_page` (default 20, max 100) |
| GET | `/me/orders/{number}` | customer | Order details |

### Admin (prefix `/admin`, admin token, optional `X-Store-Id`)

Admin routes live in `routes/api/admin.php`, loaded by one group in `routes/api.php`; M3 adds the admin token middleware to that group. Category routes require `X-Store-Id` and answer `400` without it. With `X-Store-Id`, the product list and the single product routes (including images) only see products assigned to that store; stores ignore the header. Product payloads carry the full set of `category_ids` across stores; each category must belong to a store the product is assigned to. Create and update use separate Form Requests, so the spec shows all fields of an update as optional. Resources return real types (e.g. `is_visible` boolean and `position` integer on a product's stores, typed dashboard items), and `ApiDocsTest` checks the ones Scramble cannot infer on its own. Route ids are numeric; anything else is a `404`.

Writes that guard an invariant are serialised: store writes take a PostgreSQL advisory lock (`stores`), category writes a per-store lock (`categories:{store_id}`, covers cycles in the tree and deleting a category that just got a child), product writes lock the product row and recheck the category assignment inside the transaction.

| Method | Path | Purpose |
|---|---|---|
| POST | `/auth/login` | Admin token |
| POST | `/auth/logout` | Revoke the token |
| GET | `/me` | Current admin |
| GET | `/dashboard` | `days` (1–365, default 30): order count, `sales` per currency (revenue, paid orders, average order value), `orders_by_status`, top 5 products, `daily` series with empty days filled; per store or across all |
| GET, POST, PATCH, DELETE | `/stores`, `/stores/{store}` | Stores with their domains; `theme.preset` is validated against the presets; `GET` adds the `title_template` of the SEO settings |
| GET, PATCH | `/stores/{store}/seo` | SEO settings of the store (title template, description, `og_image_media_id`, indexing, `organization`); `og_image` is the narrowest variant at least 1200 px wide, else the largest one, else the original (`id`, `url`, `width`, `height`, `alt`) |
| GET | `/stores/{store}/pages` | Pages of the store without documents: `slug`, `title`, `version`, `is_published`, `has_unpublished_changes`, `published_at` |
| GET, PUT, DELETE | `/stores/{store}/pages/{slug}` | Page with `draft`, `published`, `version` and `published_version`; `PUT` saves the draft (`title`, `version`, `data`), `201` when it creates the page, `409` `page_changed` on a stale version |
| POST, DELETE | `/stores/{store}/pages/{slug}/publish` | Publish the draft of the given `version` (`409` `page_changed` otherwise) or withdraw the page from the storefront |
| GET, POST, PATCH, DELETE | `/products`, `/products/{product}` | Products with store assignment |
| POST, DELETE | `/products/{product}/images`, `/products/{product}/images/{image}` | Attach library images (`media_ids`, 1–20, already attached ones are skipped, `201` with the new images) and detach one (the media stays in the library) |
| GET | `/stores/{store}/legal` | Every document type of the store with `current` and `upcoming` versions |
| GET, POST | `/stores/{store}/legal/{type}` | History (`current_version`, `latest` with `body` and `html`, `versions`); `POST` publishes a new version (`title`, `body`, `effective_from`, `version`), `201`, `409` `legal_document_changed` on a stale version |
| GET | `/stores/{store}/legal/{type}/versions/{version}` | One version with its text |
| POST | `/legal/preview` | Markdown `body` rendered to safe `html`, without saving |
| GET | `/stores/{store}/newsletter/subscriptions` | Subscribers of the store, newest first: `status`, `search` (address), `page` (50 per page); `counts` per status (with the search, without the status filter) |
| GET | `/stores/{store}/newsletter/subscriptions/export` | The same filters as a streamed CSV download |
| GET, POST | `/media` | Library, newest first: `search` (file name or alt), `ids[]`, `page`, `per_page` (default 40, max 100); multipart upload of `files[]` (`201`) |
| POST | `/media/{media}/retry` | Send a `failed` image back to processing; `409` `media_not_failed` otherwise |
| GET, PATCH, DELETE | `/media/{media}` | One image; `PATCH` changes `alt` and `focal_point` (`{x, y}` in % or `null`); `DELETE` answers `409` `media_in_use` with the products and published pages that use it |
| GET, POST, PATCH, DELETE | `/categories`, `/categories/{category}` | Categories of the selected store |
| GET | `/orders`, `/orders/{order}` | Orders, newest first; filters `status`, `date_from`, `date_to` (`Y-m-d`, on `placed_at`), `search` (number or email), `customer_id`, store via `X-Store-Id` |
| PATCH | `/orders/{order}/status` | Status transition, `409` when not allowed |
| GET | `/customers`, `/customers/{customer}` | Customers with `orders_count`; `search` on email and name. With `X-Store-Id` the list keeps customers who ordered in or registered at that store, and counts and recent orders are limited to it |

The OpenAPI spec is generated by Scramble: the UI is served at `/docs/api`, the JSON spec at `/docs/api.json`, which `make api-types` turns into TypeScript types in `packages/api-client` (`src/schema.d.ts`, committed). Both are available only in the local environment or behind the `viewApiDocs` gate.

The frontends call the API only from loaders and actions on the SSR server, through a thin `openapi-fetch` client whose base URL comes from `API_URL`; `unwrap()` turns an error response into `ApiError` (status, message, validation errors, `Retry-After`) and a network failure into `ApiUnavailableError`.

Headers are set once per request, not per call. `createApiClient({ scope })` sends the scope header on every request and removes it from the generated types, so a call cannot forget it; `headers` adds the rest (token, `X-Forwarded-For`). Each app builds its client in one function (`storefrontApi()`, `adminApi()`), which also forwards the browser's `X-Forwarded-For` from nginx.

- Storefront: a root middleware resolves the store by host and puts a client bound to `X-Store-Domain`, the store and a memoised category tree into the router context; loaders read them from there.
- Admin: a layout middleware reads the session cookie, loads the store list, drops a stored store id that no longer exists, and builds the client through `adminApi()` with `X-Store-Id` when one store is selected. The store switcher posts to `/store-scope`, which keeps the choice in its own signed `admin_store` cookie, so a flash message written by another tab cannot roll the choice back. Category routes send `X-Store-Id` explicitly and check a hidden `store_id`; on a mismatch they save nothing and redirect with a message, so a form opened for one store cannot write to another after the switcher changes.
- Admin login (BFF): `/login` posts to `POST /admin/auth/login` and keeps the token in the `admin_session` cookie (httpOnly, `sameSite=lax`, `secure` and the `__Host-` prefix in production, signed with `SESSION_SECRET`, the token itself sealed with AES-256-GCM). Without a session every panel route redirects to `/login?next=…`; an API 401 destroys the session and does the same. `/logout` revokes the token with `POST /admin/auth/logout` and destroys the session; if the API cannot revoke it (other than a 401), the session stays and the panel shows an error. `adminApi()` adds `Authorization: Bearer`.
- Customer login (BFF): the storefront has `/logowanie`, `/rejestracja`, `/wyloguj` and `/konto`. The root middleware reads the `shop_session` cookie (host-only, `__Host-` in production), opens the token only for the host it was sealed for (the host is the AES-GCM associated data, so a session planted from a sibling store domain is rejected), passes it to `storefrontApi()` and writes the cookie only when the token changes; an API 401 destroys it and redirects to `/logowanie?next=…`. Flash messages live in a separate short-lived `shop_flash` cookie, so reading one never rewrites the auth cookie. Responses that depend on the session get `Cache-Control: private, no-store`. Logout revokes the token with `POST /auth/logout`, needs a same-origin request (resource routes skip React Router's CSRF check) and works without loading the store, so it still works for a deactivated store; when the API cannot revoke the token the session stays. The account layout loads `GET /me`; its sections are the profile, orders (`/konto/zamowienia`, details by number) and addresses (`/konto/adresy`, add, edit, delete, make default).
- Storefront cart (BFF): the cart uuid lives in a signed `shop_cart` cookie (httpOnly, host-only, `__Host-` in production) as `{id, host}`, and a cookie whose host differs from the request is ignored. The cart is created lazily by the first add (`POST /carts`); a `404` from any cart call (expired, checked out, or a customer cart seen without its token) clears the cookie, and an add retries once on a fresh cart. The root middleware puts a `CartSession` into the router context: `current()` is memoised per request (the header counter and the cart page share one `GET`), every change remembers the returned cart, and the middleware writes the cookie only when the id changes. `/koszyk` takes `add`, `update` and `remove` from fetchers (product page, product cards, cart lines), so adding never navigates. Lines with a `problem` are marked, struck out of the total and block the checkout button; `insufficient_stock` offers setting the quantity to the stock.
- Guest cart on sign-in: after `/logowanie` or `/rejestracja` the storefront asks for the customer's cart (`POST /carts` with the new token returns their latest open cart in this store, or a new one) and merges the guest cart into it: a line the customer cart lacks is added, a line it has gets the sum of both quantities, both capped by `stock_quantity` and the 99 per line limit; lines with a problem are skipped. The cookie then points to the customer cart, so a cart started on another device shows up too, and the flash message says whether some lines could not be moved (a `422` on one line does not stop the others). A failed line (any API error) does not stop the others and the cookie always moves to the customer cart, so a retry cannot add the same lines twice; the login and registration actions redirect when a session is already open, so a stale form cannot merge one account's cart into another. If the API is down before the customer cart opens, the guest cart stays in the cookie; it remains reachable by id and checkout ties it to the customer. Logout and an API `401` clear the cart cookie, because a customer cart is not reachable without the token.
- Checkout (BFF): `/zamowienie` needs a cart without problems (otherwise it redirects to `/koszyk`). A guest gives an e-mail and an address; a signed in customer picks a saved address (default first) or a new one with "save on the account" (saved after the order succeeds, a failure only adds a flash), and the account e-mail is sent. Field errors from the `422` land on their fields (`shipping_address.*` mapped to the inputs); `cart_id` or `items.*` errors show one message with a link back to the cart. The form carries the `cart_id` and a fingerprint of the cart it shows (lines, quantities, unit prices, total); when the cart changed in the meantime (another tab) the action answers `409` without placing the order and the page reloads the new summary. The submit button locks while the request is in flight. A resubmit after a lost response, when the cart cookie is already gone, still reaches `POST /checkout` with the submitted `cart_id`, so the API's idempotency returns the same order instead of sending the customer back to an empty cart. On success the cart cookie is cleared and a compact snapshot of the order (number, e-mail, totals, address, up to 10 lines with shortened names) goes into a signed one-hour `shop_order` cookie (lines are dropped into a "… and N more" count until the header fits 4 KB; logout and an API `401` clear it), so `/zamowienie/potwierdzenie` works for guests, who cannot read the order back from the API, and survives a refresh (post/redirect/get).
- Admin orders and customers: the order list filters by status, date range (`od`, `do`; a reversed range is swapped), number or e-mail (`q`) and customer (`klient`), all in the URL. Order details offer only the `allowed_transitions` from the response; cancelling needs an explicit confirmation, a status the order no longer allows is a `409` before the API is called, and an API `409` is shown as the message. Status labels and badge tones come from `packages/ui` (`orderStatusLabel`, `OrderStatusBadge`), shared with the storefront.
- Admin dashboard: `days` is 7, 30 (default) or 90 (`?dni=`), scoped by the store switcher like every list. Tiles show revenue, order count and average order value per currency, orders by status link to the filtered order list, the daily revenue chart is a hand-written SVG column chart (one chart type, rendered on the server, no dependency, colours from the `chart-series` token in `DESIGN.md`) with a pointer crosshair, keyboard navigation (`role="slider"`, arrows, Home, End) and a table view.
- `packages/session` holds what both apps share: AES-256-GCM token sealing with a key per purpose, the cookie session storage built on `createCookieSessionStorage`, `safeNextPath()`/`requestedNextPath()` (relative paths only, no `//`, backslashes or control characters, normalised and percent-encoded, auth pages blocked case-insensitively; the hidden `next` field wins over the query string), `isSameOrigin()` for resource-route actions (`/logout`, `/store-scope`, `/wyloguj`) and the Polish throttling message. Crypto lives under `@multitenant/session/server`, so client bundles import only the pure helpers.

## End-to-end tests

`e2e/` is a pnpm workspace package with Playwright (Chromium only). `make e2e` brings the stack up, runs `migrate:fresh --seed` and `cache:clear` on the dev database, then runs the tests in the `e2e` Compose service (profile `e2e`, image with Chromium's system libraries only; the headless shell is downloaded once into the `playwright_browsers` volume). The container shares the network namespace of `nginx` (`network_mode: service:nginx`), so Chromium resolves `*.multitenant.localhost` to its own loopback, which is nginx, without touching `/etc/hosts`; Node does not resolve `*.localhost` there, so the global setup and the Mailpit helper send requests to `127.0.0.1` with a `Host` header. The global setup waits for the apps and empties Mailpit.

Scenarios: a guest order in `zabawki.` with the confirmation mail checked through the Mailpit API; a customer in `auto.` who saves an address, orders to it and finds the order under `/konto/zamowienia`; the admin finding both orders across all stores and with the store switcher, moving one forward and cancelling the other, which returns the stock; a product created for one store that appears only there; a product of one store answering `404` in another; an admin who uploads a photo in the media picker of the `zabawki.` hero, publishes the page and sees the image in the store, after which the library refuses to delete it; the legal documents of `auto.` linked in the footer, and the guest checkout refused until the terms are accepted; the availability filter narrowing the `/katalog` listing with the focus kept on the checkbox, surviving a reload with `noindex` and a clean canonical, and clearing back; the mobile filters opened and applied with JavaScript disabled; `/KATALOG/` answering `301` with `no-store` and `/k%61talog` ending on the canonical page; the sitemap served with `no-cache` and an `ETag`; the `auto.` sitemap listing only its own URLs, its legal documents included; a newsletter sign-up in the `zabawki.` footer confirmed with the link from the Mailpit mail, the welcome mail's `List-Unsubscribe` headers and a one-click unsubscribe `POST`, then the admin list showing the address as unsubscribed and the CSV export containing it; a sign-up on `/newsletter` with JavaScript disabled. Selectors use roles and labels only, without `data-testid`. One worker, tests in a file run serially (the admin test uses the orders placed before it). In CI the `e2e` job runs `make init` and `make e2e` on the runner and uploads the HTML report and traces when it fails.

## Seed data

| Store | Local host | Role |
|---|---|---|
| Druk 3D | `multitenant.localhost` | primary |
| Auto gadżety | `auto.multitenant.localhost` | niche |
| Zabawki | `zabawki.multitenant.localhost` | niche |

Every store gets its theme preset (`druk`, `auto`, `zabawki`) and a published `home` page that follows the sections of its home screen in the design (`PageSeeder`, skipped for a store that already has one). An admin account `admin@multitenant.localhost` / `password`, a customer `klient@multitenant.localhost` / `password`, a catalogue where some products appear in more than one store (every product has a generated placeholder photo in the media library, plus six library images for the page blocks, all drawn with GD, so no third-party photos), legal document templates for every store, five newsletter subscribers per store with their consent trail (`NewsletterSeeder`: confirmed, pending and unsubscribed, from every source), and about 50 orders from the last 30 days across all stores and statuses (every third one by the demo customer, the rest by guests). Seeded orders do not change stock and send no mail; the order seeder runs only when there are no orders yet.
