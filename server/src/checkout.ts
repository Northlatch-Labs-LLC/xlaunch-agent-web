/**
 * What a checkout request becomes.
 *
 * Pure on purpose: the request, the verified customer and the configuration go
 * in, and the exact parameters handed to Stripe come out. Everything that
 * decides what a customer is charged is in this file and testable without a
 * network.
 *
 * The customer's email is never taken from the request body. It comes from the
 * Gateway, which answered for the session token the browser presented. The
 * amount of a top-up is the only number a customer chooses, and it is bounded
 * here rather than trusted.
 */

import type { BillingConfig } from './config.ts'

/** A checkout the website asked for. */
export type CheckoutRequest =
  | { readonly kind: 'subscription'; readonly plan: string }
  | { readonly kind: 'topup'; readonly amountCents: number }

/** Why a request was refused; safe to show the customer. */
export class CheckoutRefused extends Error {}

/** Metadata keys this service writes and later reads back from Stripe. */
export const META = {
  /** What was bought: `topup` or `subscription`. */
  kind: 'xlaunch_kind',
  /** The Gateway account to credit. */
  email: 'xlaunch_customer_email',
  /** The plan id, on subscriptions. */
  plan: 'xlaunch_plan',
} as const

/**
 * Parse an untrusted request body.
 * @param body - the decoded JSON body.
 * @returns the request.
 * @throws CheckoutRefused when the body is not a checkout this service sells.
 */
export function parseCheckoutRequest(body: unknown): CheckoutRequest {
  if (typeof body !== 'object' || body === null) throw new CheckoutRefused('The request is not an object')
  const { kind, plan, amountCents } = body as Record<string, unknown>
  if (kind === 'subscription') {
    if (typeof plan !== 'string' || plan === '') throw new CheckoutRefused('A subscription names a plan')
    return { kind, plan }
  }
  if (kind === 'topup') {
    if (typeof amountCents !== 'number' || !Number.isSafeInteger(amountCents)) {
      throw new CheckoutRefused('A top-up amount is a whole number of cents')
    }
    return { kind, amountCents }
  }
  throw new CheckoutRefused('Unknown checkout kind')
}

/** Cents as a dollar amount for a message, without a float: `500` is `$5`, `1250` is `$12.50`. */
function dollars(cents: number): string {
  const rest = cents % 100
  return `$${Math.floor(cents / 100)}${rest === 0 ? '' : `.${String(rest).padStart(2, '0')}`}`
}

/** The subset of Stripe's session parameters this service sets. */
export interface SessionParams {
  mode: 'payment' | 'subscription'
  customer_email: string
  client_reference_id: string
  success_url: string
  cancel_url: string
  line_items: Array<
    | { price: string; quantity: 1 }
    | { quantity: 1; price_data: { currency: 'usd'; unit_amount: number; product_data: { name: string } } }
  >
  metadata: Record<string, string>
  payment_intent_data?: { metadata: Record<string, string> }
  subscription_data?: { metadata: Record<string, string> }
}

/**
 * Build the Stripe Checkout Session parameters for a request.
 * @param request - what the customer asked to buy.
 * @param email - the customer's email, as the Gateway reported it.
 * @param config - the service configuration.
 * @returns the parameters to create the session with.
 * @throws CheckoutRefused for an unknown plan or an out-of-range amount.
 */
export function sessionParams(request: CheckoutRequest, email: string, config: BillingConfig): SessionParams {
  const base = {
    customer_email: email,
    client_reference_id: email,
    success_url: `${config.siteOrigin}/account?checkout=success`,
    cancel_url: `${config.siteOrigin}/account?checkout=cancelled`,
  }

  if (request.kind === 'subscription') {
    const plan = config.plans.get(request.plan)
    if (plan === undefined) throw new CheckoutRefused(`No plan named "${request.plan}" is on sale`)
    const metadata = { [META.kind]: 'subscription', [META.email]: email, [META.plan]: plan.id }
    return {
      ...base,
      mode: 'subscription',
      line_items: [{ price: plan.stripePriceId, quantity: 1 }],
      metadata,
      // Renewal invoices carry the subscription's metadata, not the session's,
      // so the account to credit has to be written on the subscription itself.
      subscription_data: { metadata },
    }
  }

  if (request.amountCents < config.topupMinCents || request.amountCents > config.topupMaxCents) {
    throw new CheckoutRefused(
      `A top-up is between ${dollars(config.topupMinCents)} and ${dollars(config.topupMaxCents)}.`,
    )
  }
  const metadata = { [META.kind]: 'topup', [META.email]: email }
  return {
    ...base,
    mode: 'payment',
    line_items: [{
      quantity: 1,
      price_data: {
        currency: 'usd',
        unit_amount: request.amountCents,
        product_data: { name: 'Xlaunch Gateway credit' },
      },
    }],
    metadata,
    payment_intent_data: { metadata },
  }
}
