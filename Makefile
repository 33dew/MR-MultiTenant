SHELL := /bin/bash
.DEFAULT_GOAL := help

export HOST_UID := $(shell id -u)
export HOST_GID := $(shell id -g)

COMPOSE := docker compose
PHP := $(COMPOSE) exec api
PHP_RUN := $(COMPOSE) run --rm --no-deps api
NODE_RUN := $(COMPOSE) run --rm --no-deps storefront

-include .env
APP_DOMAIN ?= multitenant.localhost
HTTP_PORT ?= 80
PORT_SUFFIX := $(if $(filter 80,$(HTTP_PORT)),,:$(HTTP_PORT))

.PHONY: help init env build install key wait-db dev up down stop restart ps logs urls \
	shell shell-node psql redis-cli tinker artisan composer pnpm \
	migrate seed reload-db api-types test test-api test-web typecheck e2e screenshots lint lint-api lint-web fix clean

help: ## Show available commands
	@awk 'BEGIN {FS = ":.*## "} /^[a-zA-Z_-]+:.*## / {printf "  \033[36m%-12s\033[0m %s\n", $$1, $$2}' $(MAKEFILE_LIST)

init: env build install up key wait-db reload-db urls ## First-time setup: env files, images, dependencies, database

env: ## Create .env files from examples when missing
	@test -f .env || cp .env.example .env
	@test -f apps/api/.env || cp apps/api/.env.example apps/api/.env

build: ## Build Docker images
	$(COMPOSE) build

install: ## Install Composer and pnpm dependencies
	$(PHP_RUN) composer install
	$(NODE_RUN) pnpm install

key: ## Generate the Laravel APP_KEY when missing
	@grep -q '^APP_KEY=base64' apps/api/.env || ($(PHP) php artisan key:generate --ansi && $(COMPOSE) restart queue scheduler)

wait-db:
	@until $(COMPOSE) exec -T postgres pg_isready -q; do sleep 1; done

dev: up urls ## Start the whole stack in the background

up:
	$(COMPOSE) up -d

down: ## Stop and remove containers
	$(COMPOSE) down

stop: ## Stop containers
	$(COMPOSE) stop

restart: ## Restart containers
	$(COMPOSE) restart

ps: ## List containers
	$(COMPOSE) ps

logs: ## Follow logs, e.g. make logs s=api
	$(COMPOSE) logs -f --tail=100 $(s)

urls: ## Print local URLs
	@echo ""
	@echo "  Storefront   http://$(APP_DOMAIN)$(PORT_SUFFIX)"
	@echo "  Niche store  http://auto.$(APP_DOMAIN)$(PORT_SUFFIX)"
	@echo "  Admin        http://admin.$(APP_DOMAIN)$(PORT_SUFFIX)"
	@echo "  API          http://api.$(APP_DOMAIN)$(PORT_SUFFIX)"
	@echo "  Mailpit      http://mail.$(APP_DOMAIN)$(PORT_SUFFIX)"
	@echo ""

shell: ## Open a shell in the PHP container
	$(PHP) bash

shell-node: ## Open a shell in the Node container
	$(COMPOSE) exec storefront sh

psql: ## Open psql in the database
	$(COMPOSE) exec postgres sh -c 'psql -U "$$POSTGRES_USER" -d "$$POSTGRES_DB"'

redis-cli: ## Open redis-cli
	$(COMPOSE) exec redis redis-cli

tinker: ## Open Laravel Tinker
	$(PHP) php artisan tinker

artisan: ## Run an Artisan command, e.g. make artisan c="route:list"
	$(PHP) php artisan $(c)

composer: ## Run a Composer command, e.g. make composer c="require foo/bar"
	$(PHP) composer $(c)

pnpm: ## Run a pnpm command, e.g. make pnpm c="--filter admin add zod"
	$(COMPOSE) exec storefront pnpm $(c)

migrate: ## Run migrations
	$(PHP) php artisan migrate

seed: ## Seed the database
	$(PHP) php artisan db:seed

reload-db: ## Drop all tables, migrate and seed
	$(PHP) php artisan migrate:fresh --seed

api-types: ## Generate TypeScript types from the API's OpenAPI spec
	$(COMPOSE) exec storefront pnpm --filter @multitenant/api-client generate

test: test-api test-web typecheck ## Run all tests and type checks

test-api: ## Run the API test suite, e.g. make test-api c="--filter=Product"
	$(PHP) php artisan test $(c)

test-web: ## Run the frontend unit tests
	$(COMPOSE) exec storefront pnpm -r --if-present test

typecheck: ## Type-check the frontend apps
	$(COMPOSE) exec storefront pnpm typecheck

e2e: up ## Reset the dev database and run the Playwright tests, e.g. make e2e c="--grep guest"
	$(PHP) php artisan migrate:fresh --seed --force
	$(PHP) php artisan cache:clear
	E2E_ARGS='$(c)' $(COMPOSE) run --rm --build -e E2E_ARGS e2e

screenshots: up ## Reset the dev database and capture the README screenshots into docs/screenshots
	$(PHP) php artisan migrate:fresh --seed --force
	$(PHP) php artisan cache:clear
	$(COMPOSE) run --rm --build e2e sh -c 'node_modules/.bin/playwright install --only-shell chromium && node screenshots.ts'

lint: lint-api lint-web ## Run all linters and static analysis

lint-api:
	$(PHP) composer lint

lint-web:
	$(COMPOSE) exec storefront pnpm lint

fix: ## Auto-fix code style everywhere
	$(PHP) composer fix
	$(COMPOSE) exec storefront pnpm fix

clean: ## Remove containers, volumes and dependencies (destroys local data)
	$(COMPOSE) down -v --remove-orphans
	rm -rf apps/api/vendor node_modules apps/*/node_modules packages/*/node_modules
