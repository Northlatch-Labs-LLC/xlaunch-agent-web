/**
 * The website's two backends: the Xlaunch Gateway, which owns accounts,
 * balances and keys, and the billing service, which owns card checkout.
 *
 * Every call returns a `Reading`: either the value, or why there is none. A
 * balance that could not be read is never rendered as a balance of zero, and a
 * key list that failed to load is never rendered as "no keys". The page decides
 * what to show for each case; this layer never decides for it by defaulting.
 */

/** A value that was read, or the reason it was not. */
export type Reading<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly failure: Failure };

/** Why a read or an action did not produce a value. */
export interface Failure {
  /**
   * `unconfigured`: this build was given no backend address.
   * `signed-out`: the session token is missing or no longer valid.
   * `refused`: the backend understood and said no; `message` says why.
   * `unreachable`: no usable answer arrived.
   */
  readonly kind: 'unconfigured' | 'signed-out' | 'refused' | 'unreachable';
  readonly message: string;
}

const GATEWAY_URL = ((import.meta.env['VITE_GATEWAY_URL'] as string | undefined) ?? '').replace(/\/+$/, '');
const BILLING_URL = ((import.meta.env['VITE_BILLING_URL'] as string | undefined) ?? '').replace(/\/+$/, '');

/** Whether this build knows where accounts live. */
export const accountsConfigured = GATEWAY_URL !== '';
/** Whether this build knows where card checkout lives. */
export const cardCheckoutConfigured = BILLING_URL !== '';

/** Ceiling on one request, so a stalled backend becomes a visible failure. */
const REQUEST_TIMEOUT_MS = 15_000;

/** Pull the human-readable message out of either backend's error body. */
function messageOf(body: unknown, fallback: string): string {
  if (typeof body === 'object' && body !== null) {
    const error = (body as { error?: unknown }).error;
    if (typeof error === 'string') return error;
    if (typeof error === 'object' && error !== null) {
      const message = (error as { message?: unknown }).message;
      if (typeof message === 'string') return message;
    }
  }
  return fallback;
}

/** Perform one JSON request against a backend. */
async function request<T>(
  base: string,
  path: string,
  init: { method?: string; token?: string; body?: unknown } = {},
): Promise<Reading<T>> {
  if (base === '') {
    return { ok: false, failure: { kind: 'unconfigured', message: 'This site has not been connected to its backend yet.' } };
  }
  let response: Response;
  try {
    response = await fetch(`${base}${path}`, {
      method: init.method ?? 'GET',
      headers: {
        ...(init.token === undefined ? {} : { authorization: `Bearer ${init.token}` }),
        ...(init.body === undefined ? {} : { 'content-type': 'application/json' }),
      },
      ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    return { ok: false, failure: { kind: 'unreachable', message: 'The server could not be reached. Check your connection and try again.' } };
  }
  const body: unknown = await response.json().catch(() => undefined);
  if (response.status === 401) {
    return { ok: false, failure: { kind: 'signed-out', message: messageOf(body, 'Sign in to continue.') } };
  }
  if (!response.ok) {
    const kind = response.status >= 500 ? 'unreachable' : 'refused';
    return { ok: false, failure: { kind, message: messageOf(body, `The server answered ${response.status}.`) } };
  }
  if (body === undefined) {
    return { ok: false, failure: { kind: 'unreachable', message: 'The server sent an answer that could not be read.' } };
  }
  return { ok: true, value: body as T };
}

/** A signed-in session. */
export interface Session {
  readonly token: string;
  readonly email: string;
}

/** The account as the Gateway reports it. */
export interface Account {
  readonly email: string;
  /** Balance in micro-dollars: integer, may be negative after a streamed request overshoots. */
  readonly balanceMicros: number;
  readonly billingEnabled: boolean;
  readonly usdPerMillionTokens: number;
  /**
   * Where the Gateway receives crypto. The Gateway sends `null` for a route it
   * has no address for; the page offers only what has one.
   */
  readonly treasury: {
    /** Receives SUI. */
    readonly sui: string | null;
    /** Which EVM chain the Gateway watches for USDC. */
    readonly evmChain: 'ethereum' | 'base';
    /** Receives USDC on `evmChain`. */
    readonly evm: string | null;
  };
}

/** A chain a customer can pay from. */
export type WalletChain = 'sui' | 'ethereum' | 'base';

/** A wallet the customer has registered as theirs. */
export interface Wallet {
  readonly id: number;
  readonly chain: WalletChain;
  readonly address: string;
  readonly createdAt: string;
}

/** One payment the Gateway has seen for this account, by card or on chain. */
export interface Payment {
  readonly id: number;
  /** `sui`, `ethereum`, `base`, or `stripe` for a card payment. */
  readonly chain: string;
  readonly txHash: string;
  readonly asset: string;
  readonly usdMicros: number;
  readonly status: string;
  readonly seenAt: string;
}

/** One line of the account's ledger. */
export interface LedgerEntry {
  readonly id: number;
  readonly kind: 'credit' | 'debit';
  readonly usdMicros: number;
  readonly reason: string;
  readonly inputTokens: number;
  readonly outputTokens: number;
  readonly createdAt: string;
}

/** One API key, masked. */
export interface ApiKey {
  readonly id: number;
  readonly name: string;
  readonly maskedKey: string;
  readonly enabled: boolean;
  readonly createdAt: string;
}

/** A key at the moment it is minted: the only time its full value exists here. */
export interface MintedKey {
  readonly id: number;
  readonly name: string;
  readonly key: string;
}

/** What a customer asks to buy. */
export type Purchase =
  | { readonly kind: 'subscription'; readonly plan: string }
  | { readonly kind: 'topup'; readonly amountCents: number };

export const api = {
  signUp: (email: string, password: string) =>
    request<Session>(GATEWAY_URL, '/customer-api/signup', { method: 'POST', body: { email, password } }),
  signIn: (email: string, password: string) =>
    request<Session>(GATEWAY_URL, '/customer-api/login', { method: 'POST', body: { email, password } }),
  signOut: (token: string) =>
    request<{ success: boolean }>(GATEWAY_URL, '/customer-api/logout', { method: 'POST', token }),
  account: (token: string) => request<Account>(GATEWAY_URL, '/customer-api/me', { token }),
  ledger: (token: string) =>
    request<{ balanceMicros: number; entries: LedgerEntry[] }>(GATEWAY_URL, '/customer-api/ledger', { token }),
  keys: (token: string) => request<ApiKey[]>(GATEWAY_URL, '/customer-api/keys', { token }),
  mintKey: (token: string, name: string) =>
    request<MintedKey>(GATEWAY_URL, '/customer-api/keys', { method: 'POST', token, body: { name } }),
  revokeKey: (token: string, id: number) =>
    request<{ success: boolean }>(GATEWAY_URL, `/customer-api/keys/${id}`, { method: 'DELETE', token }),
  wallets: (token: string) => request<Wallet[]>(GATEWAY_URL, '/customer-api/wallets', { token }),
  addWallet: (token: string, chain: WalletChain, address: string) =>
    request<Wallet>(GATEWAY_URL, '/customer-api/wallets', { method: 'POST', token, body: { chain, address } }),
  removeWallet: (token: string, id: number) =>
    request<{ success: boolean }>(GATEWAY_URL, `/customer-api/wallets/${id}`, { method: 'DELETE', token }),
  payments: (token: string) => request<Payment[]>(GATEWAY_URL, '/customer-api/payments', { token }),
  /** Start a card checkout; the value is the Stripe-hosted page to send the customer to. */
  checkout: (token: string, purchase: Purchase) =>
    request<{ url: string }>(BILLING_URL, '/billing/checkout', { method: 'POST', token, body: purchase }),
};

/**
 * Format micro-dollars as dollars. Integer arithmetic throughout: the ledger is
 * integer micro-dollars and a float would misprint the last cent of a large sum.
 * @param micros - the amount in micro-dollars.
 * @returns the amount as `$12.34`, or `-$0.05`.
 */
export function formatUsd(micros: number): string {
  const negative = micros < 0;
  // A single request costs a fraction of a cent. Rounding that to $0.00 would
  // print a charge as free, so sub-cent amounts keep their real digits.
  if (micros !== 0 && Math.abs(micros) < 10_000) {
    const digits = String(Math.abs(micros)).padStart(6, '0').replace(/0+$/, '');
    return `${negative ? '-' : ''}$0.${digits}`;
  }
  const cents = Math.round(Math.abs(micros) / 10_000);
  const dollars = Math.floor(cents / 100);
  const rest = String(cents % 100).padStart(2, '0');
  return `${negative ? '-' : ''}$${dollars.toLocaleString('en-US')}.${rest}`;
}

/**
 * A treasury address worth showing, or undefined. Anything that is not a
 * non-empty string is no address: an absent route must never render as text a
 * customer could copy and send money to.
 * @param value - the field as the Gateway sent it.
 * @returns the trimmed address, or undefined.
 */
export function treasuryAddress(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (trimmed === '' || trimmed === 'null' || trimmed === 'undefined') return undefined;
  // A burn address is a configured string and still no treasury: money sent
  // to it is gone. The zero address and the conventional "dead" address are
  // what a placeholder or a test leaves behind, so neither is ever offered.
  const digits = trimmed.replace(/^0x/i, '').toLowerCase();
  if (/^0+$/.test(digits) || /^0+dead$/.test(digits)) return undefined;
  return trimmed;
}

/** The gateway's base URL for API clients, shown to the customer beside their key. */
export const gatewayApiBase = GATEWAY_URL === '' ? undefined : `${GATEWAY_URL}/v1`;
