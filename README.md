# MultiTenant

[![CI](https://github.com/33dew/MR-MultiTenant/actions/workflows/ci.yml/badge.svg)](https://github.com/33dew/MR-MultiTenant/actions/workflows/ci.yml)

Multi-storefront e-commerce platform: one main 3D printing shop with an admin panel and API, plus smaller niche stores (car gadgets, toys, …) served from the same backend and database.

## Stack

| Layer | Technology |
|---|---|
| API | Laravel 13, PHP 8.5, PostgreSQL 18, Redis 8, Sanctum |
| Storefront | React Router 8 (framework mode, SSR), Tailwind CSS 4 |
| Admin panel | React Router 8 (framework mode, SSR), Tailwind CSS 4 |
| Quality | Pest, PHPStan (Larastan, level max), Pint, Biome, TypeScript strict |
| Local infra | Docker Compose, nginx, Mailpit |

## Structure

```
apps/
  api/          Laravel REST API
  storefront/   customer-facing stores, resolved by domain
  admin/        admin panel with a per-store switcher
packages/
  ui/           design tokens and shared React components
  api-client/   typed API client, types generated from the OpenAPI spec
  session/      shared BFF session: sealed token cookie, safe "next" redirects
docker/         images and service configuration
```

## Getting started

Requirements: Docker and GNU Make.

```bash
make init
```

| Service | URL |
|---|---|
| Main store | http://multitenant.localhost |
| Niche store | http://auto.multitenant.localhost |
| Admin | http://admin.multitenant.localhost |
| API | http://api.multitenant.localhost |
| Mailpit | http://mail.multitenant.localhost |

`*.localhost` resolves to `127.0.0.1` in Chrome and Firefox. In Safari add the hosts to `/etc/hosts`.

## Commands

```bash
make help        # list all commands
make dev         # start the stack
make reload-db   # drop, migrate and seed the database
make shell       # shell in the PHP container
make test        # API tests and frontend type checks
make e2e         # Playwright end-to-end tests (resets the dev database to seed data)
make lint        # Pint, PHPStan, Biome, TypeScript
make fix         # auto-fix code style
make api-types   # regenerate API types after an API change
```
