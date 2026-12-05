# Xlaunch Agent — web

The product site for Xlaunch Agent, the Gateway, Deploy and the Market, and the
signed-in customer account. Plain HTML, CSS and JavaScript: no framework, no
build step, no third-party requests.

- `site/` — everything that is served
  - `index.html`, `signin.html`, `signup.html`, `account.html`, `404.html`
  - `css/xl.css` — every token and component
  - `js/config.js` — reads the runtime config, detects the platform, holds the session
  - `js/blocks.js` — every block effect on the site, one animation frame for all of it
  - `js/site.js` — reveal, copy, menu, product-window replay, typed terminal
  - `js/api.js` — the Gateway and billing client; every call returns a reading, never a guess
  - `js/auth.js`, `js/account.js` — sign in, create account, the account page
  - `fonts/` — Space Mono and JetBrains Mono (SIL OFL 1.1, licences included)
- `site-build/` — generates the static logo and icons from the same cells `blocks.js` draws
- `Dockerfile`, `nginx.conf`, `docker/40-runtime-config.sh`, `vercel.json`, `vercel-build.mjs` — how it is served. Live `https://xlaunch.work` serves from Vercel (`76.76.21.21`); `https://gateway.xlaunch.work` runs on `slvdev` (`100.80.196.5` Tailscale) under GridFrames PaaS (`gridframes.app`) behind Cloudflare Tunnel.
- `server/` — legacy Stripe billing service (`billing.xlaunch.work`, currently retired behind a Cloudflare maintenance edge)

The account page talks to Gateway's `/customer-api/*` endpoints — including Gateway-native NOWPayments.io checkout (`/customer-api/checkout`, `/customer-api/checkout/:orderId/simulate` in Sandbox mode) and cryptographically signed wallet challenges (`/customer-api/wallets/challenge`), falling back to external `/billing/checkout` only when `nowpayments` is disabled on Gateway. The Gateway's CORS allows the exact origin this site is served from.

Figures on the product page are counted, not estimated: providers are the `register()` calls
in the Gateway's provider index, models and embedding models are rows in its catalog, tool
plugins are the `tool-*` packages of the harness. When one changes, change the page.
