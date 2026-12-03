FROM node:24-alpine

ARG PNPM_VERSION=12.15.0

RUN npm install --global "pnpm@${PNPM_VERSION}" \
    && mkdir -p /app/node_modules /app/apps/storefront/node_modules /app/apps/admin/node_modules /app/packages/ui/node_modules /app/packages/api-client/node_modules /app/packages/session/node_modules /pnpm-store \
    && chown -R node:node /app /pnpm-store

ENV PNPM_STORE_DIR=/pnpm-store

WORKDIR /app

USER node
