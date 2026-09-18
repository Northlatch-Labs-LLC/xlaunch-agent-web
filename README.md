# Xlaunch Agent — web

The site that sells the Xlaunch Agent harness: what it is, what it can do, how
to get it, and what a subscription buys.

- `src/pages/home` — the single page and its sections
- `src/lib/platform.ts` — detects the visitor's platform so the download button
  offers the right build
- `src/lib/checkout.ts` — resolves the hosted checkout for a plan
- `Dockerfile`, `nginx.conf` — how it is built and served

Keys live in `.env.local`, which is ignored. None belong in this repository.
