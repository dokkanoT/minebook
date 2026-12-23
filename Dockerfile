# MineBook の本番用イメージ。タグを push すると GitHub Actions が作り、GitHub の Packages に載せる
# 接続先（Supabase・楽天）の値はイメージに入れず、起動するときに環境変数で渡す

# 1. ビルド
FROM node:24-slim AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
RUN corepack enable

# 依存だけを先に入れる（ソースだけを変えたときに、ここを作り直さずに済む）
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .
# 動かすのに必要なファイルだけを .next/standalone に出す（next.config.ts）
ENV BUILD_STANDALONE=1
RUN pnpm build

# 2. 実行。ビルドの道具とソースは持ち込まない
FROM node:24-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV HOSTNAME=0.0.0.0
ENV PORT=3000

COPY --from=builder --chown=node:node /app/.next/standalone ./
# standalone には public と static が入らないので、別に入れる
COPY --from=builder --chown=node:node /app/public ./public
COPY --from=builder --chown=node:node /app/.next/static ./.next/static

USER node
EXPOSE 3000
CMD ["node", "server.js"]
