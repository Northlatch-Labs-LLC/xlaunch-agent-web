/**
 * "Your harness": what a customer does after paying, in the order they do it.
 * Get the harness, start it, and connect it to this account.
 *
 * Every value shown is this customer's own. The gateway address is the one
 * this site is connected to, and the key is the one they just created, shown
 * only while the page still holds it. The install line comes from the
 * deployment: until the harness is published there is no command that works,
 * and the page says so rather than printing one that fails.
 */

import { useState, type ReactNode } from 'react';
import { HARNESS_INSTALL_COMMAND } from '../../lib/runtime-config';

/** The command that starts the harness web app once it is installed. */
const START_COMMAND = 'xlaunch web';

/** The name the harness reads its gateway key under. */
const KEY_NAME = 'XLAUNCH_API_KEY';

function Copyable({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard access can be refused; the value stays selectable by hand.
      setCopied(false);
    }
  };
  return (
    <div className="mt-2 flex gap-3">
      <code className="flex-1 min-w-0 break-all rounded bg-void-950 border border-void-600 px-3 py-2 text-xs text-fog-100 select-all">
        {value}
      </code>
      <button
        type="button"
        aria-label={`Copy ${label}`}
        onClick={() => { void copy(); }}
        className="rounded-md border border-neon-600 text-neon-400 font-semibold px-4 text-xs hover:bg-neon-500 hover:text-void-950 transition cursor-pointer whitespace-nowrap"
      >
        {copied ? 'Copied' : 'Copy'}
      </button>
    </div>
  );
}

function Step({ number, title, children }: { number: number; title: string; children: ReactNode }) {
  return (
    <li className="flex gap-4">
      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-neon-600 font-mono text-xs text-neon-400">
        {number}
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="text-sm font-semibold text-fog-100">{title}</h3>
        <div className="mt-1 text-sm text-fog-400">{children}</div>
      </div>
    </li>
  );
}

export default function HarnessPanel({ gatewayApiBase, mintedKey, keyCount, onCreateKey }: {
  /** The gateway address a harness connects to; undefined when this site is not connected to one. */
  gatewayApiBase: string | undefined;
  /** The key the customer created in this visit, while the page still holds it. */
  mintedKey: string | undefined;
  /** How many keys the account has; undefined while that is not known. */
  keyCount: number | undefined;
  /** Take the customer to the key form. */
  onCreateKey: () => void;
}) {
  return (
    <ol className="space-y-6">
      <Step number={1} title="Get the harness">
        {HARNESS_INSTALL_COMMAND === ''
          ? <p>The harness download opens soon. Your account, credit and keys are ready to use the moment it does.</p>
          : (
            <>
              <p>Install it once on the machine you work on. It needs Node.js 22.19 or newer.</p>
              <Copyable value={HARNESS_INSTALL_COMMAND} label="install command" />
            </>
          )}
      </Step>

      <Step number={2} title="Start it">
        <p>It opens in your browser and runs on your own machine.</p>
        <Copyable value={START_COMMAND} label="start command" />
      </Step>

      <Step number={3} title="Connect it to this account">
        {gatewayApiBase === undefined
          ? <p>This site is not connected to a gateway yet, so there is no address to connect to.</p>
          : (
            <>
              <p>In the harness open Settings, then Models, and enter these two values.</p>
              <p className="mt-3 text-xs uppercase tracking-wide text-fog-500">Gateway address</p>
              <Copyable value={gatewayApiBase} label="gateway address" />
              <p className="mt-4 text-xs uppercase tracking-wide text-fog-500">Key, saved as {KEY_NAME}</p>
              {mintedKey !== undefined
                ? <Copyable value={mintedKey} label="key" />
                : (
                  <div className="mt-2">
                    <p>
                      {keyCount === undefined || keyCount === 0
                        ? 'You have no key yet. A key is shown in full only once, when you create it.'
                        : 'A key is shown in full only once, when it is created. Create a new one for this machine.'}
                    </p>
                    <button
                      type="button"
                      onClick={onCreateKey}
                      className="mt-3 rounded-md bg-neon-500 text-void-950 font-semibold px-4 py-2 text-sm hover:bg-neon-400 transition cursor-pointer"
                    >
                      Create a key
                    </button>
                  </div>
                )}
            </>
          )}
      </Step>
    </ol>
  );
}
