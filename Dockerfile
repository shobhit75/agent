FROM node:22-alpine

WORKDIR /app

ENV COREPACK_HOME=/home/node/.cache/node/corepack
RUN mkdir -p "$COREPACK_HOME" && chown -R node:node /home/node/.cache
RUN corepack enable

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm run build

ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000

RUN chown -R node:node /app "$COREPACK_HOME"
USER node

CMD ["sh", "-c", "./node_modules/.bin/vite preview --host 0.0.0.0 --port ${PORT:-3000}"]
