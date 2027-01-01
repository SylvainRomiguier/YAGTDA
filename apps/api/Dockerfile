# syntax=docker/dockerfile:1
FROM node:22-slim AS base
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
RUN corepack enable && corepack prepare pnpm@11.9.0 --activate
WORKDIR /app

# Install deps first for layer caching (workspace manifests only).
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
RUN pnpm install --frozen-lockfile

# Build the shared package, then ship the API sources (run via tsx).
COPY tsconfig.base.json ./
COPY packages/shared packages/shared
RUN pnpm -F @yagtda/shared build
COPY apps/api apps/api

ENV NODE_ENV=production
EXPOSE 3000
USER node
# Apply pending migrations on boot, then serve.
CMD ["sh", "-c", "pnpm -F @yagtda/api exec tsx src/scripts/migrate.ts && pnpm -F @yagtda/api exec tsx src/main.ts"]
