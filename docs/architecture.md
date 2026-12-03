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
| `stores` | `id`, `slug` unique, `name`, `is_primary` (exactly one), `is_active`, `currency` (default `PLN`), `locale`, `order_number_prefix` unique, `theme` jsonb (`accent`, `accent_dark` as `#rrggbb`, never violet or lavender: HSL hue 236–320° with saturation above 0.12 is a `422`, the same rule as `storeThemeStyle` in `packages/ui`; `logo_path`), timestamps |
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
| `carts` | `id` uuid, `store_id`, `customer_id` nullable, `expires_at` (indexed), `checked_out_at` nullable, timestamps |
| `cart_items` | `id`, `cart_id`, `product_id`, `quantity`, timestamps; unique on `cart_id` + `product_id` |
| `orders` | `id`, `number` unique (store prefix + year + sequence, e.g. `AUTO-2026-000042`), `store_id` (restrict on delete), `customer_id` nullable, `cart_id` uuid unique nullable (idempotency key, no foreign key so pruning carts keeps it), `email`, `status` (check constraint), `currency`, `subtotal`, `shipping_total`, `total`, `shipping_address` jsonb, `placed_at`, `paid_at` nullable, timestamps |
| `order_items` | `id`, `order_id`, `product_id` nullable (set null on delete), `name`, `sku`, `currency`, `unit_price`, `quantity`, `total`, `stock_reserved` |
| `order_number_sequences` | `store_id`, `year`, `last_number`; primary key on `store_id` + `year` |

Order statuses: `pending` → `paid` → `processing` → `shipped` → `completed`, and `cancelled` from `pending`, `paid` or `processing`. Transitions live in one place, an enum with a `canTransitionTo()` method.

Order items and addresses are snapshots: editing or deleting a product never changes a placed order.

## Carts, checkout and orders

- Carts are store-owned and addressed by a random uuid. A guest cart is reachable with its id alone; a cart with `customer_id` only with that customer's token. Cart routes run `AuthenticateCustomerIfPresent`: no `Authorization` header means a guest, any present header without a valid customer token is a `401` (never a silent guest), a token without the `customer` ability a `403`. The middleware has priority over `SubstituteBindings`, and `Cart::resolveRouteBindingQuery` returns only open carts (not expired, not checked out) the caller may see, so everything else is a `404`.
- `POST /carts` for a signed in customer returns their latest open cart in this store (`200`) instead of creating another; a guest always gets a new one (`201`). Every change extends `expires_at` (30 days, `shop.cart.lifetime_days`); the scheduler runs `model:prune` for `Cart` daily, outside the store scope.
- Totals are never stored. `CartPricing` loads the products (with trashed ones) and the ids visible in the store and builds a `CartSummary`: lines with the current price, a `problem` (`unavailable` or `insufficient_stock`) for lines that cannot be bought any more, and the subtotal, shipping and total of the available lines. An `unavailable` line keeps only `product_id`, `name` and `quantity` (`product`, `unit_price` and `total` are `null`), so a product that left the store does not leak its live price or images. Shipping is charged when at least one line can be bought, even if it is free. The same summary feeds the cart response and the checkout.
- Adding or changing a line locks the cart row and accepts the product only when it is active, visible in this store and priced in the store currency. The quantity per line is 1–99 and, for tracked stock, at most `stock_quantity`; made to order products have only the per-line cap.
- `POST /checkout` (`PlaceOrder`, one transaction):
  1. takes a shared lock on the store row, then locks the cart row (store → cart → products is the lock order everywhere, so checkout cannot deadlock with deleting the store or changing it), and looks up an order with the same `cart_id`. If one exists, it returns that order with `200` (same response, no second mail); this makes retries and double clicks safe, and the unique `orders.cart_id` backs it up. A customer order is replayed only to its customer (`404` otherwise), a guest order only to a retry with the same email (`409` otherwise), so a leaked cart id alone does not reveal the buyer's address;
  2. rejects an empty cart (`422` on `cart_id`) and lines with a problem (`422` on `items.{product_id}`, the value is the problem code);
  3. locks the product rows in id order, so two checkouts never deadlock, and decrements tracked stock; `order_items.stock_reserved` records which lines did;
  4. takes the next number (prefix from the locked store row) with `INSERT … ON CONFLICT (store_id, year) DO UPDATE SET last_number = last_number + 1 RETURNING last_number`. The row lock is held until commit, so numbers are gap-free per store and year and race-safe;
  5. snapshots items and the address, ties a guest cart to the customer who checks it out, empties the cart and marks it checked out.

  A guest must give `email` and `shipping_address`; the checkout and address requests read their fields from the body only; a customer may use `address_id` (their own address, otherwise `422`) and defaults to the account email. After the commit the `OrderConfirmation` mail is queued with a snapshot (number, lines and totals formatted with `NumberFormatter` in the store locale, address, store name and URL); customer-supplied text in Markdown mails is escaped, so an address cannot add links or images to a store-branded mail; a queue failure is reported and does not fail the checkout. Checkout is limited to 10 requests per minute per IP.
- Statuses: `OrderStatus::canTransitionTo()` is the only source of allowed transitions; the admin response lists them as `allowed_transitions`. `ChangeOrderStatus` locks the order, answers `409` to an invalid transition, sets `paid_at` on `paid`, and on `cancelled` locks the products and returns the reserved stock (only lines with `stock_reserved`, only products that still track stock).
- Revenue counts orders in `paid`, `processing`, `shipped` and `completed`. The dashboard groups money by currency (`sales`, `daily[].revenue` are lists), so stores in different currencies are never summed together; with PLN only every list has one entry.
- A store with orders cannot be deleted and cannot change its `order_number_prefix` (`409`): numbers are globally unique, and a prefix freed by one store and reused by another would collide with existing numbers forever. Both checks run under the store row lock that checkout also takes. Without orders, deleting a store removes its carts and number sequences.
- Amounts on orders are `bigint`, so a valid cart (price up to 1,000,000.00 × 99) never overflows. Stores accept only `PLN` for now, because product prices are entered in PLN; a store in another currency would list products nobody can buy.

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

Base path `/api/v1`. JSON only. Laravel API Resources, standard Laravel validation errors (`422` with `message` and `errors`), `409` with `message` for a request that breaks a business rule (e.g. deleting the primary store), paginated lists with `data`, `links` and `meta`. Creating endpoints answer `201`. Every status an endpoint can return is in the spec: controllers return the status as a literal in each branch (so Scramble infers both `200` and `201`), and `@throws` on the controller method documents `404` and `409` raised inside actions, `MiddlewareResponsesTransformer` adds `400` (no store selected) and the `401`/`403` of the optional customer token, and `CheckoutRequestVariants` splits the checkout body into `GuestCheckoutRequest` and `CustomerCheckoutRequest`; `ApiDocsTest` fails when a successful response is typed as a bare string. Stores and categories are short lists and are not paginated. Updates are `PATCH` with only the fields that change; the admin update routes still accept `PUT` with the same partial payload until the clients switch, but the spec documents `PATCH` only.

Language of messages (validation errors, `409` messages, `auth.failed`):

- storefront: the language of the resolved store's `locale` (`ResolveStoreFromDomain` sets it; a regional `pl-PL` uses the `pl` translations), because the language is part of the store, the same as for its emails; `Accept-Language` is ignored, so a page and its error messages are never in two languages;
- admin: always Polish (`shop.admin_locale`, set by `UseAdminLocale` before authentication), because the panel UI is Polish only and browsers often prefer English on a Polish user's machine;
- anything else (e.g. customer logout) uses `APP_LOCALE`.
- `401` answers with the translated `errors.unauthenticated` and the login lock with `auth.throttle` (`Retry-After` stays).

Translations live in `lang/{pl,en}`: `validation.php` (Polish rules and field names in Polish, English falls back to the framework), `auth.php`, `passwords.php`, `pagination.php`, and `errors.php` for domain messages (conflicts, cart, address and category rules). Messages built in code go through `__()` or `ValidationMessage::for()`, which also translates the field name; error keys in `errors` stay the field names, only the texts change.

Money is `{"amount": <minor units>, "currency": "PLN"}`. Product `availability` is `in_stock`, `out_of_stock` or `made_to_order` (`stock_quantity` is `null`).

Images are stored on the `public` disk. Nginx serves `storage/app/public` under `/storage/` through an `alias` (the directory is mounted read-only into the nginx container), so no `storage:link` symlink is needed. Uploads accept JPEG, PNG and WebP up to 5 MB.

### Storefront (header `X-Store-Domain` required)

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/store` | — | Current store: name, currency, locale, `theme` (`accent`, `accent_dark`), `logo_url` |
| GET | `/categories` | — | Category tree of the store |
| GET | `/products` | — | Active products visible in the store; `category` (slug, includes subcategories), `search` (name or SKU), `sort` (`position`, `newest`, `price`, `-price`, `name`), `page`, `per_page` (max 48); only the main image |
| GET | `/products/{slug}` | — | Product details with images |
| POST | `/carts` | optional | Create a cart (`201`), or return the customer's open cart (`200`) |
| GET | `/carts/{cart}` | optional | Cart with lines (`product`, `quantity`, `unit_price`, `total`, `is_available`, `problem`), `items_count`, `subtotal`, `shipping`, `total`, `expires_at` |
| POST | `/carts/{cart}/items` | optional | Add `quantity` of `product_id` to the line; returns the cart |
| PATCH | `/carts/{cart}/items/{product}` | optional | Set the quantity; returns the cart |
| DELETE | `/carts/{cart}/items/{product}` | optional | Remove the line; returns the cart |
| POST | `/checkout` | optional | `cart_id`, `email`, `address_id` or `shipping_address`; `201` with the order, `200` with the same order on a retry |
| POST | `/auth/register` | — | Create a customer account |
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
| GET, POST, PATCH, DELETE | `/stores`, `/stores/{store}` | Stores with their domains |
| GET, POST, PATCH, DELETE | `/products`, `/products/{product}` | Products with store assignment |
| POST, DELETE | `/products/{product}/images`, `/products/{product}/images/{image}` | Image upload and removal |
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

## Seed data

| Store | Local host | Role |
|---|---|---|
| Druk 3D | `multitenant.localhost` | primary |
| Auto gadżety | `auto.multitenant.localhost` | niche |
| Zabawki | `zabawki.multitenant.localhost` | niche |

An admin account `admin@multitenant.localhost` / `password`, a customer `klient@multitenant.localhost` / `password`, a catalogue where some products appear in more than one store, and about 50 orders from the last 30 days across all stores and statuses (every third one by the demo customer, the rest by guests). Seeded orders do not change stock and send no mail; the order seeder runs only when there are no orders yet.
