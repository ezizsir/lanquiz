FROM docker.io/node:24-alpine3.23 AS base
WORKDIR /app

FROM base AS deps
COPY package.json ./
RUN --mount=type=cache,target=/root/.npm,sharing=locked \
	npm install --omit=dev && \
	npm cache clean --force

FROM base AS build-deps
COPY package.json ./
RUN --mount=type=cache,target=/root/.npm,sharing=locked \
	npm install --no-audit --no-fund && \
	npm cache clean --force

FROM build-deps AS build
COPY . .
RUN npm run build

FROM deps AS production
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=8000
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/package.json ./package.json
COPY --from=build /app/dist ./dist
COPY --from=build /app/lang ./lang
COPY --from=build /app/src ./src
COPY --from=build /app/static ./static
COPY --from=build /app/drizzle.config.js ./drizzle.config.js
COPY --from=build /app/index.js ./index.js
EXPOSE 8000
CMD ["sh", "-c", "npm run db:push -- --force && node index.js"]
