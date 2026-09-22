/**
 * The two conversations this service has with the Xlaunch Gateway.
 *
 * `whoIs` asks the Gateway whose session token the browser presented. That
 * answer, not anything in the browser's request, names the account a checkout
 * is for.
 *
 * `applyCredit` hands the Gateway a settled payment. The Gateway credits a
 * payment id once, so this call is safe to repeat — which is exactly what
 * happens when Stripe redelivers a webhook.
 *
 * Both distinguish "the Gateway said no" from "the Gateway could not be
 * reached". The first is an answer; the second is a reason to try again.
 */

import type { BillingConfig } from './config.ts'
import type { CreditInstruction, PlanInstruction } from './webhook.ts'

/** Ceiling on one Gateway call, so a hung Gateway cannot hang a webhook. */
const GATEWAY_TIMEOUT_MS = 10_000

/** The Gateway could not be reached, or failed in a way worth retrying. */
export class GatewayUnavailable extends Error {}

/** Who a session token belongs to. */
export type Identity =
  | { readonly known: true; readonly email: string }
  | { readonly known: false }

/** What happened to a credit. */
export type CreditResult =
  | { readonly state: 'applied' | 'already-applied'; readonly balanceMicros: number }
  | { readonly state: 'no-such-customer' }

/** Perform one bounded request, turning transport failures into GatewayUnavailable. */
async function call(url: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(url, { ...init, signal: AbortSignal.timeout(GATEWAY_TIMEOUT_MS) })
  } catch (cause: unknown) {
    throw new GatewayUnavailable(`gateway unreachable: ${cause instanceof Error ? cause.message : String(cause)}`)
  }
}

/**
 * Resolve a customer session token to its account.
 * @param token - the bearer token the browser presented.
 * @param config - the service configuration.
 * @returns the account's email, or that the token is not a live session.
 * @throws GatewayUnavailable when the Gateway cannot answer.
 */
export async function whoIs(token: string, config: BillingConfig): Promise<Identity> {
  const response = await call(`${config.gatewayUrl}/customer-api/me`, {
    headers: { authorization: `Bearer ${token}` },
  })
  if (response.status === 401) return { known: false }
  if (!response.ok) throw new GatewayUnavailable(`gateway answered ${response.status} to /customer-api/me`)
  const body = await response.json() as { email?: unknown }
  if (typeof body.email !== 'string' || body.email === '') {
    throw new GatewayUnavailable('gateway /customer-api/me returned no email')
  }
  return { known: true, email: body.email }
}

/**
 * Hand the Gateway one settled payment.
 * @param credit - the credit to apply.
 * @param config - the service configuration.
 * @returns whether it was applied now, had been applied already, or names no customer.
 * @throws GatewayUnavailable when the Gateway cannot answer or refuses the service token.
 */
export async function applyCredit(credit: CreditInstruction, config: BillingConfig): Promise<CreditResult> {
  const response = await call(`${config.gatewayUrl}/service-api/credits`, {
    method: 'POST',
    headers: {
      'authorization': `Bearer ${config.gatewayServiceToken}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify(credit),
  })
  if (response.status === 404) return { state: 'no-such-customer' }
  if (response.status !== 200 && response.status !== 201) {
    // 401 and 503 are configuration faults on one side or the other. They are
    // retryable from Stripe's point of view: the payment is real and must not
    // be dropped because a token was rotated.
    throw new GatewayUnavailable(`gateway answered ${response.status} to /service-api/credits`)
  }
  const body = await response.json() as { applied?: unknown; balanceMicros?: unknown }
  if (typeof body.applied !== 'boolean' || typeof body.balanceMicros !== 'number') {
    throw new GatewayUnavailable('gateway credit response is malformed')
  }
  return { state: body.applied ? 'applied' : 'already-applied', balanceMicros: body.balanceMicros }
}

/** What recording a plan did. */
export type PlanResult =
  | { readonly state: 'recorded'; readonly outcome: string }
  | { readonly state: 'no-such-customer' }

/**
 * Tell the Gateway which plan an account now holds, or that it ended.
 * @param plan - the plan instruction.
 * @param config - the service configuration.
 * @returns whether it was recorded, or names no customer.
 * @throws GatewayUnavailable when the Gateway cannot answer or refuses the service token.
 */
export async function applyPlan(plan: PlanInstruction, config: BillingConfig): Promise<PlanResult> {
  const response = await call(`${config.gatewayUrl}/service-api/plan`, {
    method: 'POST',
    headers: {
      'authorization': `Bearer ${config.gatewayServiceToken}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify(plan),
  })
  if (response.status === 404) return { state: 'no-such-customer' }
  if (response.status !== 200 && response.status !== 201) {
    throw new GatewayUnavailable(`gateway answered ${response.status} to /service-api/plan`)
  }
  const body = await response.json() as { outcome?: unknown }
  if (typeof body.outcome !== 'string') throw new GatewayUnavailable('gateway plan response is malformed')
  return { state: 'recorded', outcome: body.outcome }
}
