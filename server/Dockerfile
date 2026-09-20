# The Xlaunch billing service: creates Stripe checkouts and turns a paid
# invoice into Gateway credit. Node runs the TypeScript sources directly, so
# there is no build stage.
#
# Build from this folder:   docker build -t xlaunch/billing:<commit> server
#
# Every setting comes from the environment (see .env.example); nothing is baked
# in. With a required variable missing the process exits 78 and names it.
FROM node:24-alpine

ENV NODE_ENV=production
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund && npm cache clean --force

COPY src ./src

# The service needs no write access and no privileges.
USER node

ENV PORT=8787
EXPOSE 8787

# Asked of the service itself, with the runtime it already has: no curl or wget
# needed in the image. A non-2xx answer or no answer marks the container unhealthy.
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + process.env.PORT + '/billing/health').then(r => process.exit(r.ok ? 0 : 1), () => process.exit(1))"

CMD ["node", "src/index.ts"]
