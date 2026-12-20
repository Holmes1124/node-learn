FROM node:22-bookworm-slim AS build
WORKDIR /app

# Prisma 7 读 prisma.config.ts，构建期也需要 DATABASE_URL
ENV DATABASE_URL="postgresql://postgres:postgres@localhost:5432/blog"

# Prisma 引擎需要 openssl
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npx prisma generate && npm run build

FROM node:22-bookworm-slim AS runner
WORKDIR /app

ENV NODE_ENV=production \
    DATABASE_URL="postgresql://postgres:postgres@db:5432/blog"

# Prisma 引擎在 slim 镜像上需要 openssl
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
# 运行时依赖 + migrate 用的 Prisma CLI
RUN npm ci --omit=dev \
  && npm install prisma@7.10.1 --omit=dev --no-save \
  && npm cache clean --force

COPY --from=build /app/dist ./dist
COPY prisma ./prisma
COPY prisma.config.ts ./
COPY docker-entrypoint.sh ./

RUN npx prisma generate \
  && mkdir -p uploads \
  && chown -R node:node /app \
  && chmod +x docker-entrypoint.sh

USER node
EXPOSE 3000
ENTRYPOINT ["./docker-entrypoint.sh"]
