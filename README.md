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
- `Dockerfile`, `nginx.conf`, `docker/40-runtime-config.sh` — how it is served. At start-up the
  container writes `/runtime-config.js` and the security headers from its environment, so one
  image serves any environment. The variables are listed at the top of the script.
- `server/` — the billing service, built and deployed on its own (`server/Dockerfile`)

The account talks to the Gateway's `/customer-api/*` and to `/billing/checkout`. The Gateway's
CORS allows exactly the origin this site is served from.

Figures on the product page are counted, not estimated: providers are the `register()` calls
in the Gateway's provider index, models and embedding models are rows in its catalog, tool
plugins are the `tool-*` packages of the harness. When one changes, change the page.
