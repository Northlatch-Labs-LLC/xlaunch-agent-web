/**
 * Where this site's services live, decided where the site RUNS, not where it
 * was built.
 *
 * A static build bakes `import.meta.env` values into the bundle, which makes
 * one image fit exactly one environment. Instead the container writes
 * `/runtime-config.js` when it starts, from its own environment, and that file
 * sets `window.__XLAUNCH_CONFIG__` before the app loads. The same image then
 * serves a laptop, staging and production.
 *
 * The build-time variables remain as the fallback for `npm run dev`, where no
 * container writes the file.
 *
 * Every value is optional. An absent one means "not connected", which each
 * surface states plainly; nothing here invents an address.
 */

/** The shape the container writes. */
interface RuntimeConfig {
  readonly gatewayUrl?: unknown;
  readonly billingUrl?: unknown;
  readonly stripePublishableKey?: unknown;
  readonly harnessInstallCommand?: unknown;
  readonly downloadMacos?: unknown;
  readonly downloadWindows?: unknown;
  readonly downloadLinux?: unknown;
}

declare global {
  interface Window {
    __XLAUNCH_CONFIG__?: RuntimeConfig;
  }
}

const runtime: RuntimeConfig = typeof window === 'undefined' ? {} : window.__XLAUNCH_CONFIG__ ?? {};

/** A configured string, or the empty string. Anything that is not a non-empty string is no value. */
function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

/** An absolute http(s) address without a trailing slash, or the empty string when absent or malformed. */
function origin(value: unknown): string {
  const raw = text(value);
  if (raw === '') return '';
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return '';
  } catch {
    return '';
  }
  return raw.replace(/\/+$/, '');
}

/** The Xlaunch Gateway: accounts, balances, API keys. Empty when not connected. */
export const GATEWAY_URL =
  origin(runtime.gatewayUrl) || origin(import.meta.env['VITE_GATEWAY_URL']);

/** The Xlaunch billing service, which creates Stripe checkouts. Empty when card payment is not set up. */
export const BILLING_URL =
  origin(runtime.billingUrl) || origin(import.meta.env['VITE_BILLING_URL']);

/**
 * The command that installs the harness, once it is published. Empty until
 * then: a command that fails is worse than no command.
 */
export const HARNESS_INSTALL_COMMAND =
  text(runtime.harnessInstallCommand) || text(import.meta.env['VITE_HARNESS_INSTALL_COMMAND']);

/** An absolute https address of a file, kept whole, or the empty string when absent or malformed. */
function fileAddress(value: unknown): string {
  const raw = text(value);
  if (raw === '') return '';
  try {
    return new URL(raw).protocol === 'https:' ? raw : '';
  } catch {
    return '';
  }
}

/**
 * Where each platform's desktop app is downloaded from. Empty until that build
 * is hosted: the download section then offers the terminal install instead of
 * a button that leads nowhere.
 */
export const DESKTOP_DOWNLOADS = {
  macos: fileAddress(runtime.downloadMacos) || fileAddress(import.meta.env['VITE_DOWNLOAD_MACOS']),
  windows: fileAddress(runtime.downloadWindows) || fileAddress(import.meta.env['VITE_DOWNLOAD_WINDOWS']),
  linux: fileAddress(runtime.downloadLinux) || fileAddress(import.meta.env['VITE_DOWNLOAD_LINUX']),
} as const;

/** The Stripe publishable key. Safe for the browser; it cannot create a charge. Never the secret key. */
export const STRIPE_PUBLISHABLE_KEY =
  text(runtime.stripePublishableKey) || text(import.meta.env['VITE_STRIPE_PUBLISHABLE_KEY']);
