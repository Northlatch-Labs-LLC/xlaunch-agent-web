/**
 * Pay with crypto: SUI, and USDC on the EVM chain the Gateway watches.
 *
 * The Gateway credits an on-chain payment by its sender. A customer registers
 * the wallet they will pay from; when a transfer from that wallet reaches the
 * treasury, the Gateway's watcher sees it and credits the account. No memo, no
 * checkout, no signature here: the site never touches a key or a wallet, it
 * only shows where to send and records which wallets are the customer's.
 *
 * Only routes the Gateway actually has a treasury address for are offered. The
 * order of the steps matters and the page says so: a payment sent from a wallet
 * that is not registered cannot be matched to an account.
 */

import { useCallback, useEffect, useState } from 'react';
import {
  api, formatUsd, treasuryAddress,
  type Account, type Failure, type Payment, type Reading, type Wallet, type WalletChain,
} from '@/lib/api';

type Loadable<T> = { state: 'loading' } | { state: 'ready'; value: T } | { state: 'failed'; failure: Failure };

const CHAIN_NAME: Record<string, string> = {
  sui: 'Sui',
  ethereum: 'Ethereum',
  base: 'Base',
  stripe: 'Card',
};

/** Where a transaction can be looked up, per chain. */
const EXPLORER: Record<string, (hash: string) => string> = {
  sui: hash => `https://suivision.xyz/txblock/${hash}`,
  ethereum: hash => `https://etherscan.io/tx/${hash}`,
  base: hash => `https://basescan.org/tx/${hash}`,
};

/** Shorten a long address or hash for display, keeping both ends. */
function shorten(value: string): string {
  return value.length <= 18 ? value : `${value.slice(0, 10)}…${value.slice(-6)}`;
}

function CopyRow({ label, note, address, onCopyFailed }: {
  label: string; note: string; address: string; onCopyFailed: () => void;
}) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="rounded-md border border-void-500 bg-void-850 p-4">
      <div className="flex items-baseline justify-between gap-3">
        <p className="font-display font-bold text-fog-100">{label}</p>
        <p className="text-[11px] text-fog-500">{note}</p>
      </div>
      <div className="mt-3 flex gap-3">
        <code className="flex-1 min-w-0 break-all rounded bg-void-950 border border-void-600 px-3 py-2 text-xs text-fog-200 select-all">
          {address}
        </code>
        <button
          type="button"
          onClick={() => {
            navigator.clipboard.writeText(address).then(
              () => { setCopied(true); setTimeout(() => setCopied(false), 1600); },
              onCopyFailed,
            );
          }}
          className="rounded-md border border-neon-600 text-neon-400 font-semibold px-4 text-sm hover:bg-neon-500 hover:text-void-950 transition cursor-pointer whitespace-nowrap"
        >
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
    </div>
  );
}

export default function CryptoPanel({ token, account, guard, onNotice }: {
  token: string;
  account: Account;
  /** Note a dead session once, whichever read finds it. */
  guard: <T>(reading: Reading<T>) => Reading<T>;
  onNotice: (notice: { tone: 'good' | 'bad' | 'info'; text: string }) => void;
}) {
  const { treasury } = account;
  const suiAddress = treasuryAddress(treasury?.sui);
  const evmAddress = treasuryAddress(treasury?.evm);
  const routes: { chain: WalletChain; asset: string; address: string }[] = [
    ...(suiAddress === undefined ? [] : [{ chain: 'sui' as const, asset: 'SUI', address: suiAddress }]),
    ...(evmAddress === undefined ? [] : [{ chain: treasury.evmChain, asset: 'USDC', address: evmAddress }]),
  ];

  const [wallets, setWallets] = useState<Loadable<Wallet[]>>({ state: 'loading' });
  const [payments, setPayments] = useState<Loadable<Payment[]>>({ state: 'loading' });
  const [chain, setChain] = useState<WalletChain>(routes[0]?.chain ?? 'sui');
  const [address, setAddress] = useState('');
  const [busy, setBusy] = useState(false);

  const loadWallets = useCallback(async () => {
    const reading = guard(await api.wallets(token));
    setWallets(reading.ok ? { state: 'ready', value: reading.value } : { state: 'failed', failure: reading.failure });
  }, [token, guard]);
  const loadPayments = useCallback(async () => {
    const reading = guard(await api.payments(token));
    setPayments(reading.ok ? { state: 'ready', value: reading.value } : { state: 'failed', failure: reading.failure });
  }, [token, guard]);

  useEffect(() => { void loadWallets(); void loadPayments(); }, [loadWallets, loadPayments]);

  if (routes.length === 0) {
    return (
      <p className="text-sm text-amber-300">
        Crypto payments are not set up on this Gateway yet, so there is no address to send to. Card payments are unaffected.
      </p>
    );
  }

  const add = async () => {
    if (address.trim() === '' || busy) return;
    setBusy(true);
    const reading = guard(await api.addWallet(token, chain, address.trim()));
    setBusy(false);
    if (!reading.ok) { onNotice({ tone: 'bad', text: reading.failure.message }); return; }
    setAddress('');
    void loadWallets();
  };

  const remove = async (wallet: Wallet) => {
    if (!window.confirm(`Remove ${shorten(wallet.address)}? Payments sent from it after this will not be credited to your account.`)) return;
    const reading = guard(await api.removeWallet(token, wallet.id));
    if (!reading.ok) onNotice({ tone: 'bad', text: reading.failure.message });
    void loadWallets();
  };

  const registered = wallets.state === 'ready' ? wallets.value : [];
  const hasWalletFor = (route: WalletChain) => registered.some(wallet => wallet.chain === route);
  const copyFailed = () => { onNotice({ tone: 'bad', text: 'Copying was blocked by the browser. Select the address and copy it by hand.' }); };

  return (
    <div className="space-y-8">
      {/* step 1 */}
      <div>
        <p className="font-mono text-[11px] uppercase tracking-widest text-neon-600">step 1</p>
        <h3 className="mt-1 font-display text-lg font-bold text-fog-100">Register the wallet you will pay from</h3>
        <p className="mt-2 text-sm text-fog-400 leading-relaxed">
          Payments are matched to your account by the sending address. Do this first: a payment from a wallet
          that is not registered here cannot be credited automatically.
        </p>

        {wallets.state === 'failed' && (
          <p role="alert" className="mt-4 rounded-md border border-danger-500/40 bg-danger-500/10 px-4 py-3 text-sm text-danger-400">
            {wallets.failure.message}{' '}
            <button type="button" onClick={() => { void loadWallets(); }} className="underline underline-offset-4 cursor-pointer">Try again</button>
          </p>
        )}
        {wallets.state === 'ready' && registered.length > 0 && (
          <ul className="mt-4 divide-y divide-void-600 rounded-md border border-void-600">
            {registered.map(wallet => (
              <li key={wallet.id} className="flex items-center justify-between gap-4 px-4 py-3">
                <div className="min-w-0">
                  <p className="text-xs text-fog-400">{CHAIN_NAME[wallet.chain] ?? wallet.chain}</p>
                  <p className="font-mono text-xs text-fog-100 truncate" title={wallet.address}>{wallet.address}</p>
                </div>
                <button type="button" onClick={() => { void remove(wallet); }} className="text-xs text-danger-400 border border-danger-500/40 rounded-md px-3 py-1.5 hover:bg-danger-500/10 transition cursor-pointer whitespace-nowrap">
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-4 flex flex-col sm:flex-row gap-3">
          <select
            value={chain}
            onChange={(event) => setChain(event.target.value as WalletChain)}
            aria-label="Chain"
            className="rounded-md bg-void-850 border border-void-500 px-3 py-2.5 text-sm text-fog-100 outline-none focus:border-neon-500 cursor-pointer"
          >
            {routes.map(route => (
              <option key={route.chain} value={route.chain}>{CHAIN_NAME[route.chain]} · {route.asset}</option>
            ))}
          </select>
          <input
            value={address}
            onChange={(event) => setAddress(event.target.value)}
            onKeyDown={(event) => { if (event.key === 'Enter') void add(); }}
            placeholder="your wallet address, 0x…"
            aria-label="Wallet address"
            spellCheck={false}
            className="flex-1 rounded-md bg-void-850 border border-void-500 px-4 py-2.5 font-mono text-xs text-fog-100 placeholder-fog-600 outline-none focus:border-neon-500 transition"
          />
          <button
            type="button"
            disabled={address.trim() === '' || busy}
            onClick={() => { void add(); }}
            className="rounded-md border border-neon-600 text-neon-400 font-semibold px-5 py-2.5 text-sm hover:bg-neon-500 hover:text-void-950 transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
          >
            {busy ? 'Adding…' : 'Register wallet'}
          </button>
        </div>
      </div>

      {/* step 2 */}
      <div>
        <p className="font-mono text-[11px] uppercase tracking-widest text-neon-600">step 2</p>
        <h3 className="mt-1 font-display text-lg font-bold text-fog-100">Send to the Xlaunch treasury</h3>
        <p className="mt-2 text-sm text-fog-400 leading-relaxed">
          Send any amount from a registered wallet. Credit appears after the network confirms the transfer,
          usually within a few minutes. USDC counts one to one; SUI is converted at the Gateway's rate when it arrives.
        </p>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {routes.map(route => (
            <div key={route.chain}>
              <CopyRow
                label={route.chain === 'sui' ? 'SUI' : `USDC on ${CHAIN_NAME[route.chain]}`}
                note={route.chain === 'sui' ? 'Sui network' : `${CHAIN_NAME[route.chain]} network only`}
                address={route.address}
                onCopyFailed={copyFailed}
              />
              {wallets.state === 'ready' && !hasWalletFor(route.chain) && (
                <p className="mt-2 text-xs text-amber-300">
                  You have no {CHAIN_NAME[route.chain]} wallet registered yet. Register one before sending.
                </p>
              )}
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-fog-500">
          Send only the asset named, on the network named. A transfer of another token or on another network is not seen and cannot be credited.
        </p>
      </div>

      {/* received */}
      <div>
        <div className="flex items-center justify-between gap-4">
          <h3 className="font-display text-lg font-bold text-fog-100">Payments received</h3>
          <button type="button" onClick={() => { void loadPayments(); }} className="text-xs text-fog-400 underline underline-offset-4 hover:text-fog-100 cursor-pointer">
            Refresh
          </button>
        </div>
        {payments.state === 'loading' && <p className="mt-3 text-sm text-fog-500">Reading your payments…</p>}
        {payments.state === 'failed' && (
          <p role="alert" className="mt-3 rounded-md border border-danger-500/40 bg-danger-500/10 px-4 py-3 text-sm text-danger-400">{payments.failure.message}</p>
        )}
        {payments.state === 'ready' && payments.value.length === 0 && (
          <p className="mt-3 text-sm text-fog-400">No payments yet. Card and on-chain payments both appear here once received.</p>
        )}
        {payments.state === 'ready' && payments.value.length > 0 && (
          <ul className="mt-3 divide-y divide-void-600">
            {payments.value.map(payment => {
              const explorer = EXPLORER[payment.chain];
              return (
                <li key={payment.id} className="flex items-center justify-between gap-4 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="text-fog-200">
                      {CHAIN_NAME[payment.chain] ?? payment.chain} · {payment.asset}
                      <span className={`ml-2 text-[11px] ${payment.status === 'credited' ? 'text-neon-400' : 'text-amber-300'}`}>{payment.status}</span>
                    </p>
                    {explorer === undefined
                      ? <p className="font-mono text-xs text-fog-500 truncate">{shorten(payment.txHash)}</p>
                      : (
                        <a href={explorer(payment.txHash)} target="_blank" rel="noreferrer noopener" className="font-mono text-xs text-fog-500 hover:text-neon-400 underline underline-offset-4">
                          {shorten(payment.txHash)}
                        </a>
                      )}
                  </div>
                  <span className="tabular-nums text-neon-400 whitespace-nowrap">+{formatUsd(payment.usdMicros)}</span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
