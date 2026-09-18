/**
 * One click from a plan to a paid subscription.
 *
 * A Stripe Payment Link is a complete hosted checkout: it needs no server of
 * ours and no secret key in the browser, so the button can be real today. The
 * publishable key stays available for Elements when a custom flow is wanted.
 *
 * Nothing here invents a success state. A plan with no link configured reports
 * that it is unavailable rather than showing a checkout that cannot charge.
 */

/** Per-plan Stripe Payment Links, read at build time. */
const LINKS: Record<string, string | undefined> = {
  pro: import.meta.env['VITE_STRIPE_LINK_PRO'] as string | undefined,
  team: import.meta.env['VITE_STRIPE_LINK_TEAM'] as string | undefined,
};

/** The publishable key, for Elements-based flows. Never the secret key. */
export const STRIPE_PUBLISHABLE_KEY =
  (import.meta.env['VITE_STRIPE_PUBLISHABLE_KEY'] as string | undefined) ?? '';

/**
 * The hosted checkout for a plan.
 * @param planId - the plan's id.
 * @returns the payment link, or undefined when none is configured.
 */
export function checkoutUrl(planId: string): string | undefined {
  const url = LINKS[planId];
  return url !== undefined && url.length > 0 ? url : undefined;
}

/**
 * Whether card checkout can complete for this plan right now.
 * @param planId - the plan's id.
 * @returns whether a hosted checkout exists.
 */
export function cardReady(planId: string): boolean {
  return checkoutUrl(planId) !== undefined;
}
