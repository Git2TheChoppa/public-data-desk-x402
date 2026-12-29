# Public Data Desk MCP server (stdio). Build from the repository root:
#   docker build -t public-data-desk-mcp .
#   docker run -i --rm public-data-desk-mcp
FROM node:22-bookworm-slim AS build
WORKDIR /app/mcp
COPY mcp/package.json mcp/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY mcp/tsconfig.json mcp/catalog.json ./
COPY mcp/src ./src
COPY mcp/test ./test
RUN npm run build && rm -rf dist/test

FROM node:22-bookworm-slim
LABEL org.opencontainers.image.title="Public Data Desk MCP" \
      org.opencontainers.image.source="https://github.com/Git2TheChoppa/public-data-desk-x402" \
      org.opencontainers.image.licenses="MIT"
ENV NODE_ENV=production
WORKDIR /app/mcp
COPY mcp/package.json mcp/package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund && npm cache clean --force
COPY --from=build /app/mcp/dist/src ./dist/src
COPY mcp/catalog.json mcp/LICENSE ./
USER node
ENTRYPOINT ["node", "/app/mcp/dist/src/index.js"]
