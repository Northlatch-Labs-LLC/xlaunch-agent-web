/**
 * Billing service configuration, read once from the environment.
 *
 * Nothing here has a default that could charge someone or credit someone. A
 * missing secret, price or amount stops the service at start with the name of
 * what is missing: a billing service that guesses is worse than one that does
 * not run.
 *
 * Every secret lives in the environment of the machine that runs this service.
 * None belongs in the repository, in the browser bundle, or in a log line.
 */

/** One subscription plan as this service sells it. */
export interface PlanConfig {
  /** Plan id as the website names it. */
  readonly id: string
  /**
   * What Stripe sells for this plan: a recurring Price id (`price_…`), or a
   * Product id (`prod_…`) whose default price is looked up when the service
   * starts. After start it is always a Price id.
   */
  readonly stripePriceId: string
  /** Gateway credit granted each time the plan's invoice is paid, in cents. */
  readonly includedCreditCents: number
}

/** Everything the service needs to run. */
export interface BillingConfig {
  /** Port this service listens on. */
  readonly port: number
  /** Origin of the website; the only origin CORS allows and where checkout returns to. */
  readonly siteOrigin: string
  /** Base URL of the Xlaunch Gateway, no trailing slash. */
  readonly gatewayUrl: string
  /** Shared secret for the Gateway's credit door. */
  readonly gatewayServiceToken: string
  /** Stripe secret key. */
  readonly stripeSecretKey: string
  /**
   * Stripe webhook signing secret. Undefined only with a test-mode key: the
   * checkout can then be exercised, and the webhook route answers that it is
   * not configured. A live key without it does not load.
   */
  readonly stripeWebhookSecret: string | undefined
  /** Plans on sale, by id. */
  readonly plans: ReadonlyMap<string, PlanConfig>
  /** Smallest one-off top-up, in cents. */
  readonly topupMinCents: number
  /** Largest one-off top-up, in cents. */
  readonly topupMaxCents: number
}

/** A configuration problem, named so the operator can fix it. */
export class ConfigError extends Error {}

/** Read a required variable. */
function required(env: NodeJS.ProcessEnv, name: string): string {
  const value = env[name]?.trim()
  if (value === undefined || value === '') throw new ConfigError(`${name} is not set`)
  return value
}

/** Read a required positive integer. */
function positiveInteger(env: NodeJS.ProcessEnv, name: string): number {
  const raw = required(env, name)
  if (!/^\d+$/.test(raw) || Number(raw) <= 0 || !Number.isSafeInteger(Number(raw))) {
    throw new ConfigError(`${name} must be a positive whole number, got "${raw}"`)
  }
  return Number(raw)
}

/**
 * Read a required URL and return it without a trailing slash.
 *
 * Plain http is refused except where it cannot leave the machine or the
 * private network: `localhost`, and, for a server-to-server address only, a
 * single-label host such as `gateway`. A name with no dot is resolved by the
 * container network's own DNS and never by the public one, which is how
 * services on one Docker network reach each other. An address a browser uses
 * is never `internal`.
 */
function url(env: NodeJS.ProcessEnv, name: string, reach: 'public' | 'internal' = 'public'): string {
  const raw = required(env, name)
  let parsed: URL
  try {
    parsed = new URL(raw)
  } catch {
    throw new ConfigError(`${name} is not a URL: "${raw}"`)
  }
  const local = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1'
    || parsed.hostname.endsWith('.localhost')
  const privateName = reach === 'internal' && !parsed.hostname.includes('.')
  if (parsed.protocol !== 'https:' && !local && !privateName) {
    throw new ConfigError(`${name} must be https outside local development`)
  }
  return raw.replace(/\/+$/, '')
}

/**
 * Parse the plan list: `XLAUNCH_PLANS=pro,team`, then per plan
 * `STRIPE_PRICE_<ID>` and `PLAN_CREDIT_CENTS_<ID>`.
 */
function plans(env: NodeJS.ProcessEnv): ReadonlyMap<string, PlanConfig> {
  const ids = required(env, 'XLAUNCH_PLANS').split(',').map(id => id.trim()).filter(id => id !== '')
  if (ids.length === 0) throw new ConfigError('XLAUNCH_PLANS names no plan')
  const out = new Map<string, PlanConfig>()
  for (const id of ids) {
    if (!/^[a-z][a-z0-9_-]*$/.test(id)) throw new ConfigError(`plan id "${id}" is not a lowercase slug`)
    const key = id.toUpperCase().replaceAll('-', '_')
    const stripePriceId = required(env, `STRIPE_PRICE_${key}`)
    if (!stripePriceId.startsWith('price_') && !stripePriceId.startsWith('prod_')) {
      throw new ConfigError(`STRIPE_PRICE_${key} is neither a Stripe Price id (price_…) nor a Product id (prod_…)`)
    }
    out.set(id, { id, stripePriceId, includedCreditCents: positiveInteger(env, `PLAN_CREDIT_CENTS_${key}`) })
  }
  return out
}

/**
 * Load and validate the configuration.
 * @param env - the environment to read; defaults to the process environment.
 * @returns the configuration.
 * @throws ConfigError naming the first problem found.
 */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): BillingConfig {
  const stripeSecretKey = required(env, 'STRIPE_SECRET_KEY')
  if (!/^(sk|rk)_(test|live)_/.test(stripeSecretKey)) {
    throw new ConfigError('STRIPE_SECRET_KEY is not a Stripe secret or restricted key')
  }
  // Without the webhook a paid checkout never becomes credit. That is tolerable
  // while testing with a test key, and never with a live one: a live checkout
  // that cannot credit takes a customer's money and delivers nothing.
  const rawWebhookSecret = env['STRIPE_WEBHOOK_SECRET']?.trim() ?? ''
  if (rawWebhookSecret === '' && !/^(sk|rk)_test_/.test(stripeSecretKey)) {
    throw new ConfigError('STRIPE_WEBHOOK_SECRET is not set, and a live key cannot run without it')
  }
  if (rawWebhookSecret !== '' && !rawWebhookSecret.startsWith('whsec_')) {
    throw new ConfigError('STRIPE_WEBHOOK_SECRET is not a Stripe webhook signing secret')
  }
  const stripeWebhookSecret = rawWebhookSecret === '' ? undefined : rawWebhookSecret
  const gatewayServiceToken = required(env, 'XLAUNCH_BILLING_SERVICE_TOKEN')
  if (gatewayServiceToken.length < 32) {
    throw new ConfigError('XLAUNCH_BILLING_SERVICE_TOKEN must be at least 32 characters')
  }
  const topupMinCents = positiveInteger(env, 'TOPUP_MIN_CENTS')
  const topupMaxCents = positiveInteger(env, 'TOPUP_MAX_CENTS')
  if (topupMinCents > topupMaxCents) throw new ConfigError('TOPUP_MIN_CENTS exceeds TOPUP_MAX_CENTS')

  return {
    port: positiveInteger(env, 'PORT'),
    siteOrigin: url(env, 'XLAUNCH_SITE_ORIGIN'),
    // The service calls the Gateway itself; no browser ever sees this address.
    gatewayUrl: url(env, 'XLAUNCH_GATEWAY_URL', 'internal'),
    gatewayServiceToken,
    stripeSecretKey,
    stripeWebhookSecret,
    plans: plans(env),
    topupMinCents,
    topupMaxCents,
  }
}
