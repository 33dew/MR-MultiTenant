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

## Data model

```mermaid
erDiagram
    stores ||--o{ store_domains : has
    stores ||--o{ categories : has
    stores ||--o{ carts : has
    stores ||--o{ orders : has
    stores }o--o{ products : product_store
    categories }o--o{ products : category_product
    categories ||--o{ categories : parent
    products ||--o{ product_images : has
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
| `stores` | `id`, `slug` unique, `name`, `is_primary` (exactly one), `is_active`, `currency` (default `PLN`), `locale`, `order_number_prefix` unique, `theme` jsonb (`accent`, `accent_dark` as `#rrggbb`, `logo_path`), timestamps |
| `store_domains` | `id`, `store_id`, `host` unique, `is_primary`, timestamps |

### Catalogue

| Table | Columns |
|---|---|
| `products` | `id`, `name`, `slug` unique, `sku` unique, `description`, `status` (`draft`, `active`, `archived`), `price` (minor units), `currency` (default `PLN`), `stock_quantity` nullable, timestamps, soft deletes |
| `product_store` | `product_id`, `store_id`, `is_visible`, `position`; primary key on both ids |
| `categories` | `id`, `store_id`, `parent_id` nullable, `name`, `slug` unique per store, `position`, timestamps; foreign key (`parent_id`, `store_id`) → (`id`, `store_id`), so a parent always belongs to the same store |
| `category_product` | `category_id`, `product_id`; primary key on both ids |
| `product_images` | `id`, `product_id`, `path`, `alt`, `position`, timestamps |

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
| `carts` | `id` uuid, `store_id`, `customer_id` nullable, `expires_at`, timestamps |
| `cart_items` | `id`, `cart_id`, `product_id`, `quantity`; unique on `cart_id` + `product_id` |
| `orders` | `id`, `number` unique (store prefix + year + sequence, e.g. `AUTO-2026-000042`), `store_id`, `customer_id` nullable, `email`, `status`, `currency`, `subtotal`, `shipping_total`, `total`, `shipping_address` jsonb, `placed_at`, `paid_at` nullable, timestamps |
| `order_items` | `id`, `order_id`, `product_id` nullable (set null on delete), `name`, `sku`, `unit_price`, `quantity`, `total` |

Order statuses: `pending` → `paid` → `processing` → `shipped` → `completed`, and `cancelled` from `pending`, `paid` or `processing`. Transitions live in one place, an enum with a `canTransitionTo()` method.

Order items and addresses are snapshots: editing or deleting a product never changes a placed order.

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

## API contract

Base path `/api/v1`. JSON only. Laravel API Resources, standard Laravel validation errors (`422` with `message` and `errors`), `409` with `message` for a request that breaks a business rule (e.g. deleting the primary store), paginated lists with `data`, `links` and `meta`. Stores and categories are short lists and are not paginated.

Money is `{"amount": <minor units>, "currency": "PLN"}`. Product `availability` is `in_stock`, `out_of_stock` or `made_to_order` (`stock_quantity` is `null`).

Images are stored on the `public` disk. Nginx serves `storage/app/public` under `/storage/` through an `alias` (the directory is mounted read-only into the nginx container), so no `storage:link` symlink is needed. Uploads accept JPEG, PNG and WebP up to 5 MB.

### Storefront (header `X-Store-Domain` required)

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/store` | — | Current store: name, currency, locale, `theme` (`accent`, `accent_dark`), `logo_url` |
| GET | `/categories` | — | Category tree of the store |
| GET | `/products` | — | Active products visible in the store; `category` (slug, includes subcategories), `search` (name or SKU), `sort` (`position`, `newest`, `price`, `-price`, `name`), `page`, `per_page` (max 48); only the main image |
| GET | `/products/{slug}` | — | Product details with images |
| POST | `/carts` | optional | Create a cart, returns its id |
| GET | `/carts/{cart}` | optional | Cart with items and totals |
| POST | `/carts/{cart}/items` | optional | Add a product |
| PATCH | `/carts/{cart}/items/{product}` | optional | Change quantity |
| DELETE | `/carts/{cart}/items/{product}` | optional | Remove a product |
| POST | `/checkout` | optional | Place an order from a cart; sends a confirmation email |
| POST | `/auth/register` | — | Create a customer account |
| POST | `/auth/login` | — | Customer token |
| POST | `/auth/logout` | customer | Revoke the token |
| GET | `/me` | customer | Profile |
| GET | `/me/orders` | customer | Orders in this store |
| GET | `/me/orders/{number}` | customer | Order details |

### Admin (prefix `/admin`, admin token, optional `X-Store-Id`)

Admin routes live in `routes/api/admin.php`, loaded by one group in `routes/api.php`; M3 adds the admin token middleware to that group. Category routes require `X-Store-Id` and answer `400` without it. With `X-Store-Id`, the product list and the single product routes (including images) only see products assigned to that store; stores ignore the header. Product payloads carry the full set of `category_ids` across stores; each category must belong to a store the product is assigned to. Create and update use separate Form Requests, so the spec shows all fields of an update as optional. Route ids are numeric; anything else is a `404`.

Writes that guard an invariant are serialised: store writes take a PostgreSQL advisory lock (`stores`), category writes a per-store lock (`categories:{store_id}`, covers cycles in the tree and deleting a category that just got a child), product writes lock the product row and recheck the category assignment inside the transaction.

| Method | Path | Purpose |
|---|---|---|
| POST | `/auth/login` | Admin token |
| POST | `/auth/logout` | Revoke the token |
| GET | `/me` | Current admin |
| GET | `/dashboard` | Revenue, order counts and top products, per store or across all |
| GET, POST, PATCH, DELETE | `/stores`, `/stores/{store}` | Stores with their domains |
| GET, POST, PATCH, DELETE | `/products`, `/products/{product}` | Products with store assignment |
| POST, DELETE | `/products/{product}/images`, `/products/{product}/images/{image}` | Image upload and removal |
| GET, POST, PATCH, DELETE | `/categories`, `/categories/{category}` | Categories of the selected store |
| GET | `/orders`, `/orders/{order}` | Orders, filter by status, store, date |
| PATCH | `/orders/{order}/status` | Status transition |
| GET | `/customers`, `/customers/{customer}` | Customers with their orders |

The OpenAPI spec is generated by Scramble: the UI is served at `/docs/api`, the JSON spec at `/docs/api.json`, which `make api-types` turns into TypeScript types in `packages/api-client` (`src/schema.d.ts`, committed). Both are available only in the local environment or behind the `viewApiDocs` gate.

The frontends call the API only from loaders and actions on the SSR server, through a thin `openapi-fetch` client whose base URL comes from `API_URL`; `unwrap()` turns an error response into `ApiError` (status, message, validation errors, `Retry-After`) and a network failure into `ApiUnavailableError`.

Headers are set once per request, not per call. `createApiClient({ scope })` sends the scope header on every request and removes it from the generated types, so a call cannot forget it; `headers` adds the rest (token, `X-Forwarded-For`). Each app builds its client in one function (`storefrontApi()`, `adminApi()`), which also forwards the browser's `X-Forwarded-For` from nginx.

- Storefront: a root middleware resolves the store by host and puts a client bound to `X-Store-Domain`, the store and a memoised category tree into the router context; loaders read them from there.
- Admin: a layout middleware reads the session cookie, loads the store list, drops a stored store id that no longer exists, and builds the client through `adminApi()` with `X-Store-Id` when one store is selected. The store switcher posts to `/store-scope`, which keeps the choice in its own signed `__admin_store` cookie, so a flash message written by another tab cannot roll the choice back. Category routes send `X-Store-Id` explicitly and check a hidden `store_id`; on a mismatch they save nothing and redirect with a message, so a form opened for one store cannot write to another after the switcher changes.
- Admin login (BFF): `/login` posts to `POST /admin/auth/login` and keeps the token in the `__admin_session` cookie (httpOnly, `sameSite=lax`, `secure` in production, signed with `SESSION_SECRET`, the token itself sealed with AES-256-GCM). Without a session every panel route redirects to `/login?next=…`; an API 401 destroys the session and does the same. `/logout` revokes the token with `POST /admin/auth/logout` and destroys the session; if the API cannot revoke it (other than a 401), the session stays and the panel shows an error. `adminApi()` adds `Authorization: Bearer`.

## Seed data

| Store | Local host | Role |
|---|---|---|
| Druk 3D | `multitenant.localhost` | primary |
| Auto gadżety | `auto.multitenant.localhost` | niche |
| Zabawki | `zabawki.multitenant.localhost` | niche |

An admin account `admin@multitenant.localhost` / `password`, a customer `klient@multitenant.localhost` / `password`, and a catalogue where some products appear in more than one store.
