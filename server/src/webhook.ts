/**
 * What a Stripe event credits.
 *
 * Pure on purpose: a verified event and the configuration go in, and either
 * one credit instruction or a reason for ignoring the event comes out.
 *
 * Two events credit an account, and they never overlap:
 *
 * - `checkout.session.completed` in `payment` mode, once it is paid — a top-up.
 * - `invoice.paid` for a subscription — the plan's included credit, on the
 *   first invoice and on every renewal.
 *
 * A subscription's own `checkout.session.completed` is ignored: its first
 * invoice is what gets paid, and crediting both would grant the first month
 * twice.
 *
 * The payment id handed to the Gateway is the id of the thing that was paid
 * (the session, the invoice), not the id of the event. One payment can be
 * announced by more than one event; the Gateway credits a payment id once.
 */

import type { BillingConfig } from './config.ts'
import { META } from './checkout.ts'

/** One credit the Gateway should apply. */
export interface CreditInstruction {
  readonly customerEmail: string
  readonly amountCents: number
  readonly currency: 'usd'
  readonly paymentId: string
  readonly reason: string
}

/** The outcome of reading one event. */
export type EventOutcome =
  | { readonly action: 'credit'; readonly credit: CreditInstruction }
  | { readonly action: 'ignore'; readonly why: string }

/** The fields of a Stripe event this service reads. */
export interface StripeEventLike {
  readonly type: string
  readonly data: { readonly object: Record<string, unknown> }
}

/** Read a string field, or undefined. */
function text(value: unknown): string | undefined {
  return typeof value === 'string' && value !== '' ? value : undefined
}

/** Read the metadata bag of a Stripe object. */
function metadataOf(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null ? value as Record<string, unknown> : {}
}

/**
 * Decide what an event credits.
 * @param event - a Stripe event whose signature has already been verified.
 * @param config - the service configuration.
 * @returns the credit to apply, or why there is none.
 */
export function outcomeOf(event: StripeEventLike, config: BillingConfig): EventOutcome {
  const object = event.data.object

  if (event.type === 'checkout.session.completed') {
    if (object['mode'] !== 'payment') return { action: 'ignore', why: 'subscription sessions are credited by their invoice' }
    // A session can complete with payment still pending (a delayed method).
    // Credit only what has actually been paid.
    if (object['payment_status'] !== 'paid') return { action: 'ignore', why: 'session is not paid yet' }
    const metadata = metadataOf(object['metadata'])
    if (metadata[META.kind] !== 'topup') return { action: 'ignore', why: 'not an Xlaunch top-up' }
    const email = text(metadata[META.email])
    const id = text(object['id'])
    const amount = object['amount_total']
    if (email === undefined || id === undefined) return { action: 'ignore', why: 'session carries no account' }
    if (object['currency'] !== 'usd') return { action: 'ignore', why: 'only usd is sold' }
    if (typeof amount !== 'number' || !Number.isSafeInteger(amount) || amount <= 0) {
      return { action: 'ignore', why: 'session carries no amount' }
    }
    // The ceiling is re-checked against what Stripe charged, not against what
    // the browser asked for.
    if (amount > config.topupMaxCents) return { action: 'ignore', why: 'amount exceeds the top-up ceiling' }
    return {
      action: 'credit',
      credit: { customerEmail: email, amountCents: amount, currency: 'usd', paymentId: id, reason: 'Card top-up' },
    }
  }

  if (event.type === 'invoice.paid') {
    const id = text(object['id'])
    // The subscription's metadata is copied onto the invoice's parent details;
    // older API versions expose it as `subscription_details`.
    const parent = metadataOf(object['parent'])
    const details = metadataOf(parent['subscription_details'] ?? object['subscription_details'])
    const metadata = metadataOf(details['metadata'])
    if (metadata[META.kind] !== 'subscription') return { action: 'ignore', why: 'not an Xlaunch subscription invoice' }
    const email = text(metadata[META.email])
    const plan = config.plans.get(text(metadata[META.plan]) ?? '')
    if (email === undefined || id === undefined) return { action: 'ignore', why: 'invoice carries no account' }
    if (plan === undefined) return { action: 'ignore', why: 'invoice names a plan that is not on sale' }
    const paid = object['amount_paid']
    if (typeof paid !== 'number' || paid <= 0) return { action: 'ignore', why: 'nothing was paid on this invoice' }
    return {
      action: 'credit',
      credit: {
        customerEmail: email,
        amountCents: plan.includedCreditCents,
        currency: 'usd',
        paymentId: id,
        reason: `Xlaunch ${plan.id} plan: included credit`,
      },
    }
  }

  return { action: 'ignore', why: `event type ${event.type} moves no credit` }
}
