# Multi-stage Docker build for IA academy Frontend + Express API (Render-ready)
FROM node:22-alpine AS builder
WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY index.html tsconfig.json vite.config.ts metadata.json ./
COPY src ./src
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production

COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY --from=builder /app/dist ./dist
COPY server.ts ./
COPY src/types.ts ./src/types.ts
COPY src/data ./src/data

EXPOSE 3000

# Render injects PORT automatically; server.ts defaults to 3000
CMD ["npx", "tsx", "server.ts"]
