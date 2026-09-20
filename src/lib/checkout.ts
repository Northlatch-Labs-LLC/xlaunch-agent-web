/**
 * From a plan button to the card checkout.
 *
 * A subscription belongs to an account, so the checkout is started by the
 * account page, for the signed-in customer, through the billing service. A plan
 * button anywhere else only says which plan was picked: it sends the visitor to
 * the account page with the plan in the address, through sign-in when needed.
 *
 * Nothing here invents a success state, and no plan is charged from this file.
 */

/** Plans sold by subscription. The ids are the billing service's `XLAUNCH_PLANS`. */
export const PAID_PLAN_IDS = ['pro', 'team'] as const;

export type PaidPlanId = (typeof PAID_PLAN_IDS)[number];

/** The address parameter that carries a picked plan to the account page. */
export const PLAN_PARAM = 'plan';

/**
 * Whether an id names a plan sold by subscription.
 * @param planId - any string, typically read from the address.
 * @returns whether it is one of the paid plan ids.
 */
export function isPaidPlan(planId: string | null): planId is PaidPlanId {
  return planId !== null && (PAID_PLAN_IDS as readonly string[]).includes(planId);
}

/**
 * Where a plan button sends the visitor.
 * @param planId - the picked plan.
 * @returns the account page address that starts this plan's checkout.
 */
export function planCheckoutPath(planId: PaidPlanId): string {
  return `/account?${PLAN_PARAM}=${planId}`;
}
