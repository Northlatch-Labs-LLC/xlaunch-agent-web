import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { describe, it } from 'node:test'
import type Stripe from 'stripe'
import { CheckoutRefused, META, parseCheckoutRequest, sessionParams } from '../src/checkout.ts'
import { ConfigError, loadConfig } from '../src/config.ts'
import { createHandler } from '../src/index.ts'
import { outcomeOf } from '../src/webhook.ts'

// Shaped like real values, and valid nowhere: the prefixes are what the loader
// checks, and the bodies are filler.
const ENV = {
  PORT: '8787',
  XLAUNCH_SITE_ORIGIN: 'https://site.example',
  XLAUNCH_GATEWAY_URL: 'https://gateway.example/',
  XLAUNCH_BILLING_SERVICE_TOKEN: 'x'.repeat(48),
  STRIPE_SECRET_KEY: `sk_test_${'0'.repeat(24)}`,
  STRIPE_WEBHOOK_SECRET: `whsec_${'0'.repeat(24)}`,
  XLAUNCH_PLANS: 'pro,team',
  STRIPE_PRICE_PRO: 'price_pro',
  PLAN_CREDIT_CENTS_PRO: '2500',
  STRIPE_PRICE_TEAM: 'price_team',
  PLAN_CREDIT_CENTS_TEAM: '10000',
  TOPUP_MIN_CENTS: '500',
  TOPUP_MAX_CENTS: '50000',
}
const config = loadConfig(ENV)
const EMAIL = 'buyer@example.com'

describe('configuration', () => {
  it('loads a complete environment and trims the gateway URL', () => {
    assert.equal(config.gatewayUrl, 'https://gateway.example')
    assert.deepEqual([...config.plans.keys()], ['pro', 'team'])
    assert.equal(config.plans.get('team')?.includedCreditCents, 10000)
  })

  it('runs a test key without a webhook secret, and never a live key', () => {
    const { STRIPE_WEBHOOK_SECRET: _omitted, ...withoutWebhook } = ENV
    assert.equal(loadConfig(withoutWebhook).stripeWebhookSecret, undefined)
    assert.throws(
      () => loadConfig({ ...withoutWebhook, STRIPE_SECRET_KEY: `sk_live_${'0'.repeat(24)}` }),
      (error: unknown) => error instanceof ConfigError && error.message.includes('STRIPE_WEBHOOK_SECRET'),
    )
  })

  it('refuses to load while any single value is missing, and names it', () => {
    for (const name of Object.keys(ENV).filter(key => key !== 'STRIPE_WEBHOOK_SECRET')) {
      const partial: Record<string, string> = { ...ENV }
      delete partial[name]
      assert.throws(() => loadConfig(partial), (error: unknown) => (
        error instanceof ConfigError && error.message.includes(name)
      ), `missing ${name} must be reported by name`)
    }
  })

  it('refuses a publishable key, a short service token and a plain-http gateway', () => {
    assert.throws(() => loadConfig({ ...ENV, STRIPE_SECRET_KEY: 'pk_test_abc' }), ConfigError)
    assert.throws(() => loadConfig({ ...ENV, XLAUNCH_BILLING_SERVICE_TOKEN: 'short' }), ConfigError)
    assert.throws(() => loadConfig({ ...ENV, XLAUNCH_GATEWAY_URL: 'http://gateway.example' }), ConfigError)
    assert.doesNotThrow(() => loadConfig({ ...ENV, XLAUNCH_GATEWAY_URL: 'http://localhost:3001' }))
    // A single-label name is a private network name; only the server-to-server address may use one.
    assert.doesNotThrow(() => loadConfig({ ...ENV, XLAUNCH_GATEWAY_URL: 'http://gateway:3001' }))
    assert.throws(() => loadConfig({ ...ENV, XLAUNCH_SITE_ORIGIN: 'http://site' }), ConfigError)
  })

  it('accepts a plan given as a Stripe product id, and refuses anything else', () => {
    assert.equal(loadConfig({ ...ENV, STRIPE_PRICE_PRO: 'prod_abc123' }).plans.get('pro')?.stripePriceId, 'prod_abc123')
    assert.throws(() => loadConfig({ ...ENV, STRIPE_PRICE_PRO: 'plan_abc123' }), ConfigError)
  })

  it('refuses inverted top-up bounds and non-integer amounts', () => {
    assert.throws(() => loadConfig({ ...ENV, TOPUP_MIN_CENTS: '60000' }), ConfigError)
    assert.throws(() => loadConfig({ ...ENV, PLAN_CREDIT_CENTS_PRO: '25.5' }), ConfigError)
    assert.throws(() => loadConfig({ ...ENV, PLAN_CREDIT_CENTS_PRO: '0' }), ConfigError)
  })
})

describe('checkout', () => {
  it('parses only the two checkouts on sale', () => {
    assert.deepEqual(parseCheckoutRequest({ kind: 'topup', amountCents: 2500 }), { kind: 'topup', amountCents: 2500 })
    assert.deepEqual(parseCheckoutRequest({ kind: 'subscription', plan: 'pro' }), { kind: 'subscription', plan: 'pro' })
    for (const bad of [null, 'x', {}, { kind: 'gift' }, { kind: 'topup', amountCents: '2500' }, { kind: 'topup', amountCents: 12.5 }, { kind: 'subscription' }]) {
      assert.throws(() => parseCheckoutRequest(bad), CheckoutRefused)
    }
  })

  it('charges a top-up exactly what was asked, within the bounds', () => {
    const params = sessionParams({ kind: 'topup', amountCents: 2500 }, EMAIL, config)
    assert.equal(params.mode, 'payment')
    assert.deepEqual(params.line_items, [{
      quantity: 1,
      price_data: { currency: 'usd', unit_amount: 2500, product_data: { name: 'Xlaunch Gateway credit' } },
    }])
    assert.equal(params.metadata[META.email], EMAIL)
    assert.equal(params.payment_intent_data?.metadata[META.kind], 'topup')
  })

  it('accepts the last amount inside each bound and refuses the first outside', () => {
    assert.doesNotThrow(() => sessionParams({ kind: 'topup', amountCents: 500 }, EMAIL, config))
    assert.doesNotThrow(() => sessionParams({ kind: 'topup', amountCents: 50000 }, EMAIL, config))
    assert.throws(() => sessionParams({ kind: 'topup', amountCents: 499 }, EMAIL, config), CheckoutRefused)
    assert.throws(() => sessionParams({ kind: 'topup', amountCents: 50001 }, EMAIL, config), CheckoutRefused)
    assert.throws(() => sessionParams({ kind: 'topup', amountCents: -2500 }, EMAIL, config), CheckoutRefused)
    assert.throws(
      () => sessionParams({ kind: 'topup', amountCents: 200 }, EMAIL, config),
      (error: unknown) => error instanceof CheckoutRefused && error.message === 'A top-up is between $5 and $500.',
    )
  })

  it('sells a plan by its configured Stripe price and writes the account onto the subscription', () => {
    const params = sessionParams({ kind: 'subscription', plan: 'team' }, EMAIL, config)
    assert.equal(params.mode, 'subscription')
    assert.deepEqual(params.line_items, [{ price: 'price_team', quantity: 1 }])
    assert.equal(params.subscription_data?.metadata[META.email], EMAIL)
    assert.equal(params.subscription_data?.metadata[META.plan], 'team')
    assert.throws(() => sessionParams({ kind: 'subscription', plan: 'enterprise' }, EMAIL, config), CheckoutRefused)
  })

  it('returns the customer to the account page of the configured site', () => {
    const params = sessionParams({ kind: 'topup', amountCents: 500 }, EMAIL, config)
    assert.equal(params.success_url, 'https://site.example/account?checkout=success')
    assert.equal(params.cancel_url, 'https://site.example/account?checkout=cancelled')
  })
})

describe('webhook', () => {
  const topup = (object: Record<string, unknown> = {}) => ({
    type: 'checkout.session.completed',
    data: {
      object: {
        id: 'cs_test_1',
        mode: 'payment',
        payment_status: 'paid',
        currency: 'usd',
        amount_total: 2500,
        metadata: { [META.kind]: 'topup', [META.email]: EMAIL },
        ...object,
      },
    },
  })
  const invoice = (object: Record<string, unknown> = {}, metadata: Record<string, string> = {}) => ({
    type: 'invoice.paid',
    data: {
      object: {
        id: 'in_test_1',
        amount_paid: 2900,
        parent: { subscription_details: { metadata: { [META.kind]: 'subscription', [META.email]: EMAIL, [META.plan]: 'pro', ...metadata } } },
        ...object,
      },
    },
  })

  it('credits a paid top-up with what Stripe charged, keyed by the session id', () => {
    assert.deepEqual(outcomeOf(topup(), config), {
      action: 'credit',
      credit: { customerEmail: EMAIL, amountCents: 2500, currency: 'usd', paymentId: 'cs_test_1', reason: 'Card top-up' },
    })
  })

  it('does not credit a top-up that is not paid yet, is not usd, or exceeds the ceiling', () => {
    assert.equal(outcomeOf(topup({ payment_status: 'unpaid' }), config).action, 'ignore')
    assert.equal(outcomeOf(topup({ currency: 'eur' }), config).action, 'ignore')
    assert.equal(outcomeOf(topup({ amount_total: 50001 }), config).action, 'ignore')
    assert.equal(outcomeOf(topup({ amount_total: 0 }), config).action, 'ignore')
    assert.equal(outcomeOf(topup({ metadata: {} }), config).action, 'ignore')
  })

  it('never credits a subscription from its checkout session, only from its invoice', () => {
    assert.equal(outcomeOf(topup({ mode: 'subscription' }), config).action, 'ignore')
  })

  it('credits the plan\'s included credit, not the invoice amount, keyed by the invoice id', () => {
    assert.deepEqual(outcomeOf(invoice(), config), {
      action: 'credit',
      credit: {
        customerEmail: EMAIL,
        amountCents: 2500,
        currency: 'usd',
        paymentId: 'in_test_1',
        reason: 'Xlaunch pro plan: included credit',
      },
    })
  })

  it('credits each renewal under its own invoice id', () => {
    const renewal = outcomeOf(invoice({ id: 'in_test_2' }), config)
    assert.equal(renewal.action === 'credit' && renewal.credit.paymentId, 'in_test_2')
  })

  it('reads subscription metadata from the older invoice shape too', () => {
    const legacy = {
      type: 'invoice.paid',
      data: { object: { id: 'in_legacy', amount_paid: 9900, subscription_details: { metadata: { [META.kind]: 'subscription', [META.email]: EMAIL, [META.plan]: 'team' } } } },
    }
    const outcome = outcomeOf(legacy, config)
    assert.equal(outcome.action === 'credit' && outcome.credit.amountCents, 10000)
  })

  it('records the plan beside the credit, keyed by the subscription, with the period end Stripe wrote', () => {
    const outcome = outcomeOf(invoice({
      parent: { subscription_details: { subscription: 'sub_test_1', metadata: { [META.kind]: 'subscription', [META.email]: EMAIL, [META.plan]: 'pro' } } },
      lines: { data: [{ period: { end: 1_800_000_000 } }, { period: { end: 1_790_000_000 } }] },
    }), config)
    assert.equal(outcome.action, 'credit')
    assert.deepEqual(outcome.action === 'credit' && outcome.plan, {
      customerEmail: EMAIL, plan: 'pro', subscriptionRef: 'sub_test_1', renewsAtMs: 1_800_000_000_000,
    })
  })

  it('reads the subscription from the older invoice shape, and leaves the renewal null when Stripe wrote none', () => {
    const outcome = outcomeOf(invoice({ subscription: 'sub_legacy' }), config)
    assert.deepEqual(outcome.action === 'credit' && outcome.plan, {
      customerEmail: EMAIL, plan: 'pro', subscriptionRef: 'sub_legacy', renewsAtMs: null,
    })
  })

  it('still credits an invoice that names no subscription, and records no plan for it', () => {
    const outcome = outcomeOf(invoice(), config)
    assert.equal(outcome.action, 'credit')
    assert.equal(outcome.action === 'credit' && outcome.plan, undefined)
  })

  it('clears the plan when the subscription ends, and ignores a cancellation that is not ours', () => {
    const ended = outcomeOf({
      type: 'customer.subscription.deleted',
      data: { object: { id: 'sub_test_1', metadata: { [META.kind]: 'subscription', [META.email]: EMAIL, [META.plan]: 'pro' } } },
    }, config)
    assert.deepEqual(ended, { action: 'plan', plan: { customerEmail: EMAIL, plan: null, subscriptionRef: 'sub_test_1', renewsAtMs: null } })
    assert.equal(outcomeOf({ type: 'customer.subscription.deleted', data: { object: { id: 'sub_x', metadata: {} } } }, config).action, 'ignore')
  })

  it('does not credit an unpaid invoice, a foreign invoice, or a plan no longer on sale', () => {
    assert.equal(outcomeOf(invoice({ amount_paid: 0 }), config).action, 'ignore')
    assert.equal(outcomeOf(invoice({ parent: {} }), config).action, 'ignore')
    assert.equal(outcomeOf(invoice({}, { [META.plan]: 'retired' }), config).action, 'ignore')
  })

  it('ignores every other event type', () => {
    assert.equal(outcomeOf({ type: 'customer.created', data: { object: {} } }, config).action, 'ignore')
  })
})

describe('handler security', () => {
  const stubStripe = { webhooks: { constructEvent: () => { throw new Error('stubbed') } } } as unknown as Stripe

  async function withServer(fn: (baseUrl: string) => Promise<void>): Promise<void> {
    const server = createServer(createHandler(config, stubStripe))
    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', () => resolve()))
    const { port } = server.address() as AddressInfo
    try {
      await fn(`http://127.0.0.1:${port}`)
    } finally {
      await new Promise<void>(resolve => server.close(() => resolve()))
    }
  }

  it('sets strict security headers on health, OPTIONS, checkout, and 404 responses', async () => {
    await withServer(async (baseUrl) => {
      for (const req of [
        fetch(`${baseUrl}/billing/health`),
        fetch(`${baseUrl}/billing/checkout`, { method: 'OPTIONS' }),
        fetch(`${baseUrl}/billing/checkout`, { method: 'POST' }),
        fetch(`${baseUrl}/nonexistent`),
      ]) {
        const res = await req
        assert.equal(res.headers.get('x-content-type-options'), 'nosniff')
        assert.equal(res.headers.get('x-frame-options'), 'DENY')
        assert.equal(res.headers.get('content-security-policy'), "default-src 'none'; frame-ancestors 'none'")
        assert.equal(res.headers.get('referrer-policy'), 'no-referrer')
        assert.equal(res.headers.get('cache-control'), 'no-store')
        assert.equal(res.headers.get('cross-origin-resource-policy'), 'same-origin')
      }
    })
  })

  it('rejects missing, non-Bearer, short, or oversized Authorization headers with 401', async () => {
    await withServer(async (baseUrl) => {
      for (const auth of [undefined, 'Basic dXNlcjpwYXNz', 'Bearer short', `Bearer ${'a'.repeat(513)}`]) {
        const res = await fetch(`${baseUrl}/billing/checkout`, {
          method: 'POST',
          headers: auth ? { authorization: auth, 'content-type': 'application/json' } : { 'content-type': 'application/json' },
          body: '{}',
        })
        assert.equal(res.status, 401)
      }
    })
  })

  it('rejects non-JSON Content-Type on POST /billing/checkout with 415', async () => {
    await withServer(async (baseUrl) => {
      const res = await fetch(`${baseUrl}/billing/checkout`, {
        method: 'POST',
        headers: { authorization: `Bearer ${'t'.repeat(32)}`, 'content-type': 'text/plain' },
        body: '{}',
      })
      assert.equal(res.status, 415)
    })
  })

  it('rejects > 512 KB payloads on checkout and webhook with 413', async () => {
    await withServer(async (baseUrl) => {
      const oversized = 'x'.repeat(512 * 1024 + 64)

      // Webhook reaches readBody directly once stripe-signature is present
      const hookRes = await fetch(`${baseUrl}/billing/webhook`, {
        method: 'POST',
        headers: { 'stripe-signature': 't=1,v1=0', 'content-type': 'application/json' },
        body: oversized,
      })
      assert.equal(hookRes.status, 413)

      // Checkout reaches readBody once whoIs returns known
      let localHandler: ReturnType<typeof createHandler> | undefined
      const localSrv = createServer(async (req, res) => {
        if (req.url === '/customer-api/me') {
          res.writeHead(200, { 'content-type': 'application/json' })
          res.end(JSON.stringify({ email: EMAIL }))
          return
        }
        await localHandler!(req, res)
      })
      await new Promise<void>(resolve => localSrv.listen(0, '127.0.0.1', () => resolve()))
      try {
        const localPort = (localSrv.address() as AddressInfo).port
        const localCfg = loadConfig({ ...ENV, XLAUNCH_GATEWAY_URL: `http://127.0.0.1:${localPort}` })
        localHandler = createHandler(localCfg, stubStripe)
        const checkoutRes = await fetch(`http://127.0.0.1:${localPort}/billing/checkout`, {
          method: 'POST',
          headers: { authorization: `Bearer ${'t'.repeat(32)}`, 'content-type': 'application/json' },
          body: oversized,
        })
        assert.equal(checkoutRes.status, 413)
      } finally {
        await new Promise<void>(resolve => localSrv.close(() => resolve()))
      }
    })
  })
})
