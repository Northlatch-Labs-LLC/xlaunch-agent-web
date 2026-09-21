/**
 * The account: balance, credit, plan, API keys and activity.
 *
 * This page is the customer portal. Everything on it is read from the Gateway
 * that serves the customer's requests, so what it shows is what they are
 * actually billed against.
 *
 * Two rules shape it. A value that could not be read is shown as unread, with
 * the reason, and never as zero. And money is never optimistic: coming back
 * from checkout does not raise the balance on screen — the page re-reads the
 * Gateway until the credit is really there, and says so while it waits.
 */

import type { ReactNode } from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import Logo from '@/components/feature/Logo';
import {
  api, cardCheckoutConfigured, formatUsd, gatewayApiBase,
  type Account, type ApiKey, type Failure, type LedgerEntry, type MintedKey, type Purchase, type Reading,
} from '@/lib/api';
import { PLAN_PARAM, isPaidPlan, planCheckoutPath } from '@/lib/checkout';
import { useSession } from '@/lib/session';
import HarnessPanel from './HarnessPanel';
import CryptoPanel from './CryptoPanel';

/** A read in flight, landed, or failed. */
type Loadable<T> = { state: 'loading' } | { state: 'ready'; value: T } | { state: 'failed'; failure: Failure };

/** Top-up amounts offered as one click, in cents. The billing service enforces the real bounds. */
const TOPUP_PRESETS = [1000, 2500, 5000, 10000] as const;

/** Plans the billing service sells. Prices are the published ones; Stripe charges what it is configured to. */
const PLANS = [
  { id: 'pro', name: 'Pro', price: '$29', cadence: '/month', credit: '$25 Gateway credit every month' },
  { id: 'team', name: 'Team', price: '$99', cadence: '/user/month', credit: '$100 Gateway credit every month' },
] as const;

/** How long to keep re-reading the balance after a paid checkout, and how often. */
const SETTLE_POLL_MS = 3000;
const SETTLE_POLL_LIMIT = 20;

function toLoadable<T>(reading: Reading<T>): Loadable<T> {
  return reading.ok ? { state: 'ready', value: reading.value } : { state: 'failed', failure: reading.failure };
}

function Panel({ title, command, children, aside }: {
  title: string; command: string; children: ReactNode; aside?: ReactNode;
}) {
  return (
    <section className="rounded-lg border border-void-600 bg-void-900">
      <header className="flex items-center justify-between gap-4 border-b border-void-600 px-5 py-3">
        <div className="min-w-0">
          <p className="font-mono text-[11px] text-neon-600 truncate">$ {command}</p>
          <h2 className="font-display text-base font-bold text-fog-100">{title}</h2>
        </div>
        {aside}
      </header>
      <div className="p-5">{children}</div>
    </section>
  );
}

function Unread({ failure, retry }: { failure: Failure; retry: () => void }) {
  return (
    <div role="alert" className="rounded-md border border-danger-500/40 bg-danger-500/10 px-4 py-3 text-sm text-danger-400">
      <p>{failure.message}</p>
      <button type="button" onClick={retry} className="mt-2 underline underline-offset-4 hover:text-fog-100 cursor-pointer">
        Try again
      </button>
    </div>
  );
}

export default function AccountPage() {
  const { session, signOut, expire } = useSession();
  const [params, setParams] = useSearchParams();
  const [account, setAccount] = useState<Loadable<Account>>({ state: 'loading' });
  const [keys, setKeys] = useState<Loadable<ApiKey[]>>({ state: 'loading' });
  const [ledger, setLedger] = useState<Loadable<LedgerEntry[]>>({ state: 'loading' });
  const [minted, setMinted] = useState<MintedKey | undefined>(undefined);
  const [keyName, setKeyName] = useState('');
  const [custom, setCustom] = useState('');
  const [pending, setPending] = useState<string | undefined>(undefined);
  const [notice, setNotice] = useState<{ tone: 'good' | 'bad' | 'info'; text: string } | undefined>(undefined);
  const [copied, setCopied] = useState(false);
  const token = session?.token;

  /** Note a dead session once, whichever read finds it. */
  const guard = useCallback(<T,>(reading: Reading<T>): Reading<T> => {
    if (!reading.ok && reading.failure.kind === 'signed-out') expire();
    return reading;
  }, [expire]);

  const loadAccount = useCallback(async () => {
    if (token === undefined) return undefined;
    const reading = guard(await api.account(token));
    setAccount(toLoadable(reading));
    return reading.ok ? reading.value : undefined;
  }, [token, guard]);
  const loadKeys = useCallback(async () => {
    if (token === undefined) return;
    setKeys(toLoadable(guard(await api.keys(token))));
  }, [token, guard]);
  const loadLedger = useCallback(async () => {
    if (token === undefined) return;
    const reading = guard(await api.ledger(token));
    setLedger(reading.ok ? { state: 'ready', value: reading.value.entries } : { state: 'failed', failure: reading.failure });
  }, [token, guard]);

  useEffect(() => { void loadAccount(); void loadKeys(); void loadLedger(); }, [loadAccount, loadKeys, loadLedger]);

  // Back from Stripe. Success means Stripe took the payment; the credit lands
  // when its webhook reaches the Gateway, usually within seconds. Re-read until
  // the balance moves rather than painting a number nobody confirmed.
  const settling = useRef(false);
  useEffect(() => {
    const outcome = params.get('checkout');
    if (outcome === null || settling.current) return;
    setParams({}, { replace: true });
    if (outcome === 'cancelled') {
      setNotice({ tone: 'info', text: 'Checkout was cancelled. Nothing was charged.' });
      return;
    }
    if (outcome !== 'success') return;
    settling.current = true;
    setNotice({ tone: 'info', text: 'Payment received. Waiting for your credit to arrive…' });
    let attempts = 0;
    let before: number | undefined;
    const timer = setInterval(() => {
      void (async () => {
        attempts += 1;
        const current = await loadAccount();
        if (current !== undefined) {
          before ??= current.balanceMicros;
          if (current.balanceMicros > before) {
            clearInterval(timer);
            settling.current = false;
            void loadLedger();
            setNotice({ tone: 'good', text: `Credit added. Your balance is ${formatUsd(current.balanceMicros)}.` });
            return;
          }
        }
        if (attempts >= SETTLE_POLL_LIMIT) {
          clearInterval(timer);
          settling.current = false;
          setNotice({
            tone: 'info',
            text: 'Your payment went through, but the credit has not shown up yet. It is applied automatically; refresh in a minute. You will not be charged twice.',
          });
        }
      })();
    }, SETTLE_POLL_MS);
    return () => { clearInterval(timer); settling.current = false; };
  }, [params, setParams, loadAccount, loadLedger]);

  // Arrived from a plan button. The visitor already chose, so the checkout
  // starts without a second click; Stripe's page is where they confirm and pay.
  // The plan leaves the address first, so a reload or the way back from Stripe
  // never starts it again.
  const pickedPlan = params.get(PLAN_PARAM);
  const startedPlan = useRef(false);
  useEffect(() => {
    if (token === undefined || !isPaidPlan(pickedPlan) || startedPlan.current) return;
    startedPlan.current = true;
    setParams({}, { replace: true });
    if (!cardCheckoutConfigured) {
      setNotice({ tone: 'info', text: 'Card checkout is not connected on this build yet. You can pay with crypto below.' });
      return;
    }
    setPending(pickedPlan);
    void (async () => {
      const reading = guard(await api.checkout(token, { kind: 'subscription', plan: pickedPlan }));
      if (reading.ok) {
        window.location.assign(reading.value.url);
        return;
      }
      setPending(undefined);
      setNotice({ tone: 'bad', text: reading.failure.message });
    })();
  }, [token, pickedPlan, setParams, guard]);

  if (session === undefined) {
    // A picked plan survives sign-in: it rides inside `next`. Someone picking a
    // plan is most often new, so they land on account creation; both pages link
    // to each other and carry `next` across.
    if (isPaidPlan(pickedPlan)) {
      return <Navigate to={`/signup?next=${encodeURIComponent(planCheckoutPath(pickedPlan))}`} replace />;
    }
    return <Navigate to="/signin?next=/account" replace />;
  }

  const buy = async (purchase: Purchase, label: string) => {
    if (token === undefined || pending !== undefined) return;
    setPending(label);
    setNotice(undefined);
    const reading = guard(await api.checkout(token, purchase));
    if (reading.ok) {
      // Leaving for Stripe's hosted page; `pending` stays set so nothing is clicked twice.
      window.location.assign(reading.value.url);
      return;
    }
    setPending(undefined);
    setNotice({ tone: 'bad', text: reading.failure.message });
  };

  const buyCustom = () => {
    const dollars = Number(custom);
    if (!/^\d+(\.\d{1,2})?$/.test(custom.trim()) || dollars <= 0) {
      setNotice({ tone: 'bad', text: 'Enter an amount in dollars, like 40 or 40.50.' });
      return;
    }
    // Cents from the typed string, not from a float product.
    const [whole = '0', fraction = ''] = custom.trim().split('.');
    void buy({ kind: 'topup', amountCents: Number(whole) * 100 + Number(fraction.padEnd(2, '0')) }, 'custom');
  };

  const mint = async () => {
    if (token === undefined || keyName.trim() === '') return;
    setPending('mint');
    const reading = guard(await api.mintKey(token, keyName.trim()));
    setPending(undefined);
    if (!reading.ok) { setNotice({ tone: 'bad', text: reading.failure.message }); return; }
    setMinted(reading.value);
    setCopied(false);
    setKeyName('');
    void loadKeys();
  };

  const revoke = async (key: ApiKey) => {
    if (token === undefined) return;
    if (!window.confirm(`Revoke "${key.name}"? Anything using this key stops working immediately. This cannot be undone.`)) return;
    const reading = guard(await api.revokeKey(token, key.id));
    if (!reading.ok) setNotice({ tone: 'bad', text: reading.failure.message });
    void loadKeys();
  };

  const copyKey = async () => {
    if (minted === undefined) return;
    try {
      await navigator.clipboard.writeText(minted.key);
      setCopied(true);
    } catch {
      setNotice({ tone: 'bad', text: 'Copying was blocked by the browser. Select the key and copy it by hand.' });
    }
  };

  const noticeStyle = notice?.tone === 'good'
    ? 'border-neon-600/50 bg-neon-500/10 text-neon-300'
    : notice?.tone === 'bad'
      ? 'border-danger-500/40 bg-danger-500/10 text-danger-400'
      : 'border-amber-600/50 bg-amber-500/10 text-amber-300';

  return (
    <main className="min-h-screen bg-void-950 text-fog-200">
      <header className="sticky top-0 z-40 bg-void-900/90 backdrop-blur border-b border-void-600">
        <div className="mx-auto max-w-6xl px-5 md:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" aria-label="Xlaunch home"><Logo /></Link>
          <div className="flex items-center gap-4 min-w-0">
            <span className="hidden sm:block text-[13px] text-fog-400 truncate">{session.email}</span>
            <button
              type="button"
              onClick={() => { void signOut(); }}
              className="text-[13px] text-fog-300 border border-void-500 rounded-md px-3 py-1.5 hover:border-neon-600 hover:text-neon-400 transition cursor-pointer whitespace-nowrap"
            >
              sign out
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-5 md:px-8 py-10 space-y-6">
        <div>
          <p className="font-mono text-neon-500 text-sm mb-2">$ xlaunch account</p>
          <h1 className="font-display text-3xl md:text-4xl font-bold text-fog-100 tracking-tight">Your account</h1>
        </div>

        {notice !== undefined && (
          <p role="status" className={`rounded-md border px-4 py-3 text-sm ${noticeStyle}`}>{notice.text}</p>
        )}

        <div className="grid gap-6 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <Panel title="Balance" command="xlaunch balance">
              {account.state === 'loading' && <p className="text-sm text-fog-500">Reading your balance…</p>}
              {account.state === 'failed' && <Unread failure={account.failure} retry={() => { void loadAccount(); }} />}
              {account.state === 'ready' && (
                <>
                  <p className={`font-display text-5xl font-bold tracking-tight ${account.value.balanceMicros < 0 ? 'text-danger-400' : 'text-fog-100'}`}>
                    {formatUsd(account.value.balanceMicros)}
                  </p>
                  <p className="mt-3 text-sm text-fog-400 leading-relaxed">
                    Gateway usage is ${account.value.usdPerMillionTokens} per million tokens.
                    {account.value.balanceMicros > 0 && account.value.usdPerMillionTokens > 0 && (
                      <> That is about {Math.floor(account.value.balanceMicros / account.value.usdPerMillionTokens).toLocaleString('en-US')} tokens.</>
                    )}
                  </p>
                  {!account.value.billingEnabled && (
                    <p className="mt-3 text-xs text-amber-300">
                      Metering is switched off on this Gateway right now, so requests are not drawing down your balance.
                    </p>
                  )}
                </>
              )}
            </Panel>
          </div>

          <div className="lg:col-span-3">
            <Panel title="Add credit by card" command="xlaunch credit add --card">
              {!cardCheckoutConfigured
                ? <p className="text-sm text-amber-300">Card checkout is not connected on this build yet, so credit cannot be bought here.</p>
                : (
                  <>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {TOPUP_PRESETS.map((cents) => (
                        <button
                          key={cents}
                          type="button"
                          disabled={pending !== undefined}
                          onClick={() => { void buy({ kind: 'topup', amountCents: cents }, String(cents)); }}
                          className="rounded-md border border-void-500 bg-void-850 py-4 font-display text-xl font-bold text-fog-100 hover:border-neon-500 hover:text-neon-400 transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                        >
                          {pending === String(cents) ? '…' : `$${cents / 100}`}
                        </button>
                      ))}
                    </div>
                    <div className="mt-4 flex gap-3">
                      <label className="flex-1 flex items-center rounded-md bg-void-850 border border-void-500 focus-within:border-neon-500 transition">
                        <span className="pl-4 text-fog-500">$</span>
                        <input
                          inputMode="decimal"
                          value={custom}
                          onChange={(event) => setCustom(event.target.value)}
                          onKeyDown={(event) => { if (event.key === 'Enter') buyCustom(); }}
                          placeholder="other amount"
                          aria-label="Other amount in dollars"
                          className="w-full bg-transparent px-2 py-3 text-fog-100 placeholder-fog-600 outline-none"
                        />
                      </label>
                      <button
                        type="button"
                        disabled={pending !== undefined || custom.trim() === ''}
                        onClick={buyCustom}
                        className="rounded-md bg-neon-500 text-void-950 font-semibold px-6 hover:bg-neon-400 transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
                      >
                        {pending === 'custom' ? 'One moment…' : 'Add credit'}
                      </button>
                    </div>
                    <p className="mt-3 text-xs text-fog-500">
                      You pay on Stripe's secure page. Xlaunch never sees your card. Credit does not expire.
                    </p>
                  </>
                )}
            </Panel>
          </div>
        </div>

        <Panel title="Pay with crypto" command="xlaunch credit add --crypto">
          {account.state === 'loading' && <p className="text-sm text-fog-500">Reading payment routes…</p>}
          {account.state === 'failed' && <Unread failure={account.failure} retry={() => { void loadAccount(); }} />}
          {account.state === 'ready' && token !== undefined && (
            <CryptoPanel token={token} account={account.value} guard={guard} onNotice={setNotice} />
          )}
        </Panel>

        <Panel title="Plans" command="xlaunch plan">
          <div className="grid gap-4 md:grid-cols-2">
            {PLANS.map((plan) => (
              <div key={plan.id} className="rounded-md border border-void-500 bg-void-850 p-5 flex flex-col">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="font-display text-lg font-bold text-fog-100">{plan.name}</h3>
                  <p><span className="font-display text-2xl font-bold text-fog-100">{plan.price}</span><span className="text-sm text-fog-500">{plan.cadence}</span></p>
                </div>
                <p className="mt-2 text-sm text-fog-400">{plan.credit}</p>
                <button
                  type="button"
                  disabled={!cardCheckoutConfigured || pending !== undefined}
                  onClick={() => { void buy({ kind: 'subscription', plan: plan.id }, plan.id); }}
                  className="mt-5 rounded-md border border-neon-600 text-neon-400 font-semibold py-2.5 hover:bg-neon-500 hover:text-void-950 transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  {pending === plan.id ? 'One moment…' : `Subscribe to ${plan.name}`}
                </button>
              </div>
            ))}
          </div>
          {!cardCheckoutConfigured && (
            <p className="mt-4 text-sm text-amber-300">Card checkout is not connected on this build yet.</p>
          )}
        </Panel>

        <Panel title="Your harness" command="xlaunch web">
          <HarnessPanel
            gatewayApiBase={gatewayApiBase}
            mintedKey={minted?.key}
            keyCount={keys.state === 'ready' ? keys.value.length : undefined}
            onCreateKey={() => {
              const field = document.getElementById('new-key-name');
              field?.scrollIntoView({ behavior: 'smooth', block: 'center' });
              field?.focus({ preventScroll: true });
            }}
          />
        </Panel>

        <Panel
          title="API keys"
          command="xlaunch keys"
          aside={gatewayApiBase === undefined ? undefined : (
            <code className="hidden md:block text-[11px] text-fog-500 truncate">{gatewayApiBase}</code>
          )}
        >
          {minted !== undefined && (
            <div className="mb-5 rounded-md border border-neon-600/50 bg-neon-500/10 p-4">
              <p className="text-sm text-neon-300">
                This is the only time “{minted.name}” is shown in full. Copy it now and keep it somewhere safe.
              </p>
              <div className="mt-3 flex gap-3">
                <code className="flex-1 min-w-0 break-all rounded bg-void-950 border border-void-600 px-3 py-2 text-xs text-fog-100 select-all">
                  {minted.key}
                </code>
                <button type="button" onClick={() => { void copyKey(); }} className="rounded-md bg-neon-500 text-void-950 font-semibold px-4 text-sm hover:bg-neon-400 transition cursor-pointer whitespace-nowrap">
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
              <p className="mt-3 text-xs text-fog-400">
                In the harness, set it as <code className="text-fog-200">XLAUNCH_API_KEY</code>.
              </p>
              <button type="button" onClick={() => setMinted(undefined)} className="mt-3 text-xs text-fog-400 underline underline-offset-4 hover:text-fog-100 cursor-pointer">
                I have saved it
              </button>
            </div>
          )}

          {keys.state === 'loading' && <p className="text-sm text-fog-500">Reading your keys…</p>}
          {keys.state === 'failed' && <Unread failure={keys.failure} retry={() => { void loadKeys(); }} />}
          {keys.state === 'ready' && keys.value.length === 0 && (
            <p className="text-sm text-fog-400">No keys yet. Create one to connect the harness or any OpenAI-compatible client.</p>
          )}
          {keys.state === 'ready' && keys.value.length > 0 && (
            <ul className="divide-y divide-void-600">
              {keys.value.map((key) => (
                <li key={key.id} className="flex items-center justify-between gap-4 py-3">
                  <div className="min-w-0">
                    <p className="text-sm text-fog-100 truncate">{key.name}</p>
                    <p className="font-mono text-xs text-fog-500 truncate">{key.maskedKey}</p>
                  </div>
                  <button type="button" onClick={() => { void revoke(key); }} className="text-xs text-danger-400 border border-danger-500/40 rounded-md px-3 py-1.5 hover:bg-danger-500/10 transition cursor-pointer whitespace-nowrap">
                    Revoke
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-5 flex gap-3">
            <input
              value={keyName}
              onChange={(event) => setKeyName(event.target.value)}
              onKeyDown={(event) => { if (event.key === 'Enter') void mint(); }}
              maxLength={100}
              placeholder="key name, e.g. laptop"
              id="new-key-name"
              aria-label="New key name"
              className="flex-1 rounded-md bg-void-850 border border-void-500 px-4 py-2.5 text-sm text-fog-100 placeholder-fog-600 outline-none focus:border-neon-500 transition"
            />
            <button
              type="button"
              disabled={keyName.trim() === '' || pending === 'mint'}
              onClick={() => { void mint(); }}
              className="rounded-md border border-neon-600 text-neon-400 font-semibold px-5 text-sm hover:bg-neon-500 hover:text-void-950 transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
            >
              {pending === 'mint' ? 'Creating…' : 'Create key'}
            </button>
          </div>
        </Panel>

        <Panel title="Activity" command="xlaunch ledger --tail 200">
          {ledger.state === 'loading' && <p className="text-sm text-fog-500">Reading your activity…</p>}
          {ledger.state === 'failed' && <Unread failure={ledger.failure} retry={() => { void loadLedger(); }} />}
          {ledger.state === 'ready' && ledger.value.length === 0 && (
            <p className="text-sm text-fog-400">Nothing yet. Credit you add and usage you run will be listed here.</p>
          )}
          {ledger.state === 'ready' && ledger.value.length > 0 && (
            <div className="overflow-x-auto -mx-5 px-5">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-[11px] font-mono text-fog-500">
                    <th scope="col" className="pb-2 font-normal">when</th>
                    <th scope="col" className="pb-2 font-normal">what</th>
                    <th scope="col" className="pb-2 font-normal text-right">tokens</th>
                    <th scope="col" className="pb-2 font-normal text-right">amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-void-600">
                  {ledger.value.map((entry) => (
                    <tr key={entry.id}>
                      <td className="py-2.5 pr-4 text-fog-500 whitespace-nowrap">{new Date(`${entry.createdAt.replace(' ', 'T')}Z`).toLocaleString()}</td>
                      <td className="py-2.5 pr-4 text-fog-200">{entry.reason}</td>
                      <td className="py-2.5 pr-4 text-right text-fog-500 tabular-nums">
                        {entry.kind === 'debit' ? (entry.inputTokens + entry.outputTokens).toLocaleString('en-US') : ''}
                      </td>
                      <td className={`py-2.5 text-right tabular-nums whitespace-nowrap ${entry.kind === 'credit' ? 'text-neon-400' : 'text-fog-300'}`}>
                        {entry.kind === 'credit' ? '+' : '−'}{formatUsd(entry.usdMicros)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </div>
    </main>
  );
}
