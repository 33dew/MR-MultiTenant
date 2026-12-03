FROM node:24-bookworm-slim

ARG PNPM_VERSION=12.15.0
ARG PLAYWRIGHT_VERSION=1.65.2

ENV PLAYWRIGHT_BROWSERS_PATH=/ms-playwright \
    HOME=/tmp

RUN npm install --global "pnpm@${PNPM_VERSION}" \
    && npx --yes "playwright@${PLAYWRIGHT_VERSION}" install-deps chromium \
    && rm -rf /var/lib/apt/lists/* /root/.npm \
    && mkdir -p /ms-playwright \
    && chmod 1777 /ms-playwright

WORKDIR /app
