/**
 * The Xlaunch billing service.
 *
 * Three routes:
 *
 * - `POST /billing/checkout` — a signed-in customer asks to buy a plan or a
 *   top-up and gets a Stripe Checkout URL back.
 * - `POST /billing/webhook` — Stripe reports what was paid; verified events
 *   become credit on the Gateway.
 * - `GET  /billing/health` — liveness, and nothing else.
 *
 * The webhook answers Stripe with a failure whenever a real payment could not
 * be credited, for any reason. Stripe retries for days, and the Gateway credits
 * a payment id once, so "retry until it sticks" is both safe and the only way
 * a paid customer is never left without what they bought.
 */

import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import Stripe from 'stripe'
import { CheckoutRefused, parseCheckoutRequest, sessionParams } from './checkout.ts'
import { ConfigError, loadConfig, type BillingConfig, type PlanConfig } from './config.ts'
import { applyCredit, applyPlan, GatewayUnavailable, whoIs } from './gateway.ts'
import { outcomeOf } from './webhook.ts'

/** Largest request body accepted. Stripe events are a few kilobytes. */
const MAX_BODY_BYTES = 512 * 1024

/** Read a request body as bytes, refusing one that is too large. */
async function readBody(request: IncomingMessage): Promise<Buffer> {
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of request as AsyncIterable<Buffer>) {
    size += chunk.length
    if (size > MAX_BODY_BYTES) throw new RangeError('request body too large')
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}

const API_SECURITY_HEADERS: Record<string, string> = {
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'content-security-policy': "default-src 'none'; frame-ancestors 'none'",
  'referrer-policy': 'no-referrer',
  'cache-control': 'no-store',
  'cross-origin-resource-policy': 'same-origin',
}

/** Send a JSON response. */
function send(response: ServerResponse, status: number, body: unknown, headers: Record<string, string> = {}): void {
  response.writeHead(status, { ...API_SECURITY_HEADERS, 'content-type': 'application/json; charset=utf-8', ...headers })
  response.end(JSON.stringify(body))
}

/** One line of structured log. Never a secret, a token, or a full email. */
function log(event: string, fields: Record<string, unknown> = {}): void {
  process.stdout.write(`${JSON.stringify({ at: new Date().toISOString(), event, ...fields })}\n`)
}

/** Keep enough of an email to find the account, not enough to publish it. */
function redact(email: string): string {
  const [name = '', domain = ''] = email.split('@')
  return `${name.slice(0, 2)}***@${domain}`
}

/**
 * Build the request handler.
 * @param config - the validated configuration.
 * @param stripe - the Stripe client.
 * @returns the handler.
 */
export function createHandler(config: BillingConfig, stripe: Stripe) {
  const cors = {
    'access-control-allow-origin': config.siteOrigin,
    'access-control-allow-headers': 'authorization, content-type',
    'access-control-allow-methods': 'POST, OPTIONS',
    'vary': 'origin',
  }

  return async (request: IncomingMessage, response: ServerResponse): Promise<void> => {
    const path = new URL(request.url ?? '/', 'http://billing.invalid').pathname

    if (path === '/billing/health' && request.method === 'GET') {
      send(response, 200, { ok: true })
      return
    }

    if (path === '/billing/checkout') {
      if (request.method === 'OPTIONS') { response.writeHead(204, { ...API_SECURITY_HEADERS, ...cors }); response.end(); return }
      if (request.method !== 'POST') { send(response, 405, { error: 'Method not allowed' }, cors); return }
      try {
        const authMatch = /^Bearer\s+([A-Za-z0-9._~+/=-]{16,512})$/i.exec(request.headers.authorization ?? '')
        if (!authMatch) { send(response, 401, { error: 'Sign in to buy' }, cors); return }
        const contentType = (request.headers['content-type'] ?? '').toLowerCase()
        if (!contentType.startsWith('application/json')) { send(response, 415, { error: 'Expected application/json' }, cors); return }
        const identity = await whoIs(authMatch[1], config)
        if (!identity.known) { send(response, 401, { error: 'Your session has ended. Sign in again.' }, cors); return }
        const checkout = parseCheckoutRequest(JSON.parse((await readBody(request)).toString('utf8')))
        const session = await stripe.checkout.sessions.create(sessionParams(checkout, identity.email, config))
        if (session.url === null) throw new Error('Stripe returned a session without a URL')
        log('checkout.created', { kind: checkout.kind, account: redact(identity.email), session: session.id })
        send(response, 200, { url: session.url }, cors)
      } catch (cause: unknown) {
        if (cause instanceof RangeError) { request.destroy(); send(response, 413, { error: 'Request body too large' }, cors); return }
        if (cause instanceof CheckoutRefused) { send(response, 400, { error: cause.message }, cors); return }
        if (cause instanceof SyntaxError) { send(response, 400, { error: 'The request is not JSON' }, cors); return }
        if (cause instanceof GatewayUnavailable) {
          log('checkout.gateway-unavailable', { detail: cause.message })
          send(response, 503, { error: 'Accounts are unreachable right now. Nothing was charged.' }, cors)
          return
        }
        log('checkout.failed', { detail: cause instanceof Error ? cause.message : String(cause) })
        send(response, 502, { error: 'Checkout could not be started. Nothing was charged.' }, cors)
      }
      return
    }

    if (path === '/billing/webhook' && request.method === 'POST') {
      if (config.stripeWebhookSecret === undefined) {
        // Failing the delivery keeps Stripe retrying until the secret is set.
        log('webhook.unconfigured')
        send(response, 503, { error: 'Webhook signing secret is not configured' })
        return
      }
      let event: Stripe.Event
      try {
        const signature = request.headers['stripe-signature']
        if (typeof signature !== 'string') { send(response, 400, { error: 'Unsigned' }); return }
        // The signature covers the exact bytes Stripe sent, so the body is
        // verified before it is parsed and never re-serialized first.
        const rawBody = await readBody(request)
        event = stripe.webhooks.constructEvent(rawBody, signature, config.stripeWebhookSecret)
      } catch (cause: unknown) {
        if (cause instanceof RangeError) { request.destroy(); send(response, 413, { error: 'Request body too large' }); return }
        log('webhook.rejected', { detail: cause instanceof Error ? cause.message : String(cause) })
        send(response, 400, { error: 'Signature verification failed' })
        return
      }

      const outcome = outcomeOf(event, config)
      if (outcome.action === 'ignore') {
        log('webhook.ignored', { type: event.type, id: event.id, why: outcome.why })
        send(response, 200, { received: true })
        return
      }
      if (outcome.action === 'plan') {
        // A subscription ended. Nothing is credited; the plan is cleared so the
        // account page stops naming it and a new subscription is not refused as
        // a duplicate.
        try {
          const result = await applyPlan(outcome.plan, config)
          log('webhook.plan', { id: event.id, subscription: outcome.plan.subscriptionRef, state: result.state, plan: null, account: redact(outcome.plan.customerEmail) })
          send(response, 200, { received: true })
        } catch (cause: unknown) {
          log('webhook.plan-failed', { id: event.id, subscription: outcome.plan.subscriptionRef, detail: cause instanceof Error ? cause.message : String(cause) })
          send(response, 500, { error: 'Plan not recorded; retry' })
        }
        return
      }

      try {
        const result = await applyCredit(outcome.credit, config)
        if (result.state === 'no-such-customer') {
          // A real payment for an account the Gateway does not have. Failing
          // the delivery keeps Stripe retrying while the operator sorts it out.
          log('webhook.no-customer', { id: event.id, payment: outcome.credit.paymentId, account: redact(outcome.credit.customerEmail) })
          send(response, 500, { error: 'No such customer yet' })
          return
        }
        log('webhook.credited', {
          id: event.id,
          payment: outcome.credit.paymentId,
          state: result.state,
          cents: outcome.credit.amountCents,
          account: redact(outcome.credit.customerEmail),
        })
        if (outcome.plan !== undefined) {
          // Recorded after the credit, and a failure here fails the delivery:
          // Stripe retries, the credit is idempotent, and the plan gets its
          // second chance. A plan the account page cannot see is a support
          // ticket waiting to happen.
          const plan = await applyPlan(outcome.plan, config)
          log('webhook.plan', { id: event.id, subscription: outcome.plan.subscriptionRef, state: plan.state, plan: outcome.plan.plan, account: redact(outcome.plan.customerEmail) })
        }
        send(response, 200, { received: true })
      } catch (cause: unknown) {
        log('webhook.credit-failed', { id: event.id, payment: outcome.credit.paymentId, detail: cause instanceof Error ? cause.message : String(cause) })
        send(response, 500, { error: 'Credit not applied; retry' })
      }
      return
    }

    send(response, 404, { error: 'Not found' })
  }
}

/**
 * Turn every plan's Stripe reference into a verified recurring USD Price id.
 *
 * A plan may be configured with a Product id; its default price is what gets
 * sold. Either way the price is read back from Stripe before the service
 * accepts traffic, so a plan that cannot be charged as a subscription stops the
 * service at start instead of failing a customer at checkout.
 *
 * @param config - the loaded configuration.
 * @param stripe - the Stripe client.
 * @returns the configuration with every plan pointing at a Price id.
 * @throws ConfigError naming the plan and what is wrong with it.
 */
export async function resolvePlans(config: BillingConfig, stripe: Stripe): Promise<BillingConfig> {
  const plans = new Map<string, PlanConfig>()
  for (const plan of config.plans.values()) {
    let priceId = plan.stripePriceId
    if (priceId.startsWith('prod_')) {
      const product = await stripe.products.retrieve(priceId)
      const fallback = product.default_price
      if (fallback === null || fallback === undefined) {
        throw new ConfigError(`plan "${plan.id}": Stripe product ${priceId} has no default price. Add a recurring price to it, or configure the price id directly.`)
      }
      priceId = typeof fallback === 'string' ? fallback : fallback.id
    }
    const price = await stripe.prices.retrieve(priceId)
    if (!price.active) throw new ConfigError(`plan "${plan.id}": Stripe price ${priceId} is archived`)
    if (price.recurring === null) throw new ConfigError(`plan "${plan.id}": Stripe price ${priceId} is one-time, and a plan needs a recurring price`)
    if (price.currency !== 'usd') throw new ConfigError(`plan "${plan.id}": Stripe price ${priceId} is in ${price.currency}, and only usd is sold`)
    plans.set(plan.id, { ...plan, stripePriceId: priceId })
  }
  return { ...config, plans }
}

// Started only when run directly, so tests can import the handler.
if (import.meta.url === `file://${process.argv[1]}`) {
  try {
    const loaded = loadConfig()
    const stripe = new Stripe(loaded.stripeSecretKey)
    const config = await resolvePlans(loaded, stripe)
    const handler = createHandler(config, stripe)
    const httpServer = createServer((request, response) => {
      handler(request, response).catch((cause: unknown) => {
        log('request.crashed', { detail: cause instanceof Error ? cause.message : String(cause) })
        if (!response.headersSent) send(response, 500, { error: 'Internal error' })
      })
    })
    httpServer.headersTimeout = 15_000
    httpServer.requestTimeout = 30_000
    httpServer.keepAliveTimeout = 5_000
    httpServer.maxHeadersCount = 64
    httpServer.listen(config.port, () => {
      if (config.stripeWebhookSecret === undefined) {
        log('WARNING', { detail: 'STRIPE_WEBHOOK_SECRET is not set: test checkouts will complete but no credit will be applied' })
      }
      log('listening', {
        port: config.port,
        mode: config.stripeSecretKey.includes('_live_') ? 'LIVE' : 'test',
        plans: [...config.plans.values()].map(plan => `${plan.id}:${plan.stripePriceId}`),
      })
    })
  } catch (cause: unknown) {
    if (cause instanceof ConfigError) {
      process.stderr.write(`billing service not started: ${cause.message}\n`)
      process.exit(78)
    }
    throw cause
  }
}
