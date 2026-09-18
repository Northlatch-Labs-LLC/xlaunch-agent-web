import { useState } from 'react';
import type { Plan } from './Pricing';
import { cardReady, checkoutUrl } from '@/lib/checkout';

type Method = 'card' | 'sui';

/**
 * The panel a plan opens when it cannot go straight to a hosted checkout.
 *
 * It never simulates a payment. Card checkout is offered only when a hosted
 * checkout exists for the plan; otherwise the panel says so plainly and the
 * on-chain route stays available, because that one is already live.
 */
export default function Checkout({ plan, onClose }: { plan: Plan; onClose: () => void }) {
  const [method, setMethod] = useState<Method>(cardReady(plan.id) ? 'card' : 'sui');
  const isFree = plan.id === 'free';
  const url = checkoutUrl(plan.id);

  const go = (): void => {
    if (isFree) {
      window.location.assign('#download');
      onClose();
      return;
    }
    if (method === 'card' && url !== undefined) {
      window.location.assign(url);
    }
  };

  const cardUnavailable = !isFree && method === 'card' && url === undefined;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-void-950/80 backdrop-blur-sm"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="w-full max-w-md rounded-lg border border-void-500 bg-void-900 overflow-hidden glow-green"
        onClick={(event) => { event.stopPropagation(); }}
        role="dialog"
        aria-modal="true"
        aria-label={`Checkout for ${plan.name}`}
      >
        <div className="flex items-center gap-2 px-5 py-3 border-b border-void-600 bg-void-800">
          <span className="w-2.5 h-2.5 rounded-full bg-danger-500/80"></span>
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80"></span>
          <span className="w-2.5 h-2.5 rounded-full bg-neon-500/80"></span>
          <span className="ml-2 text-xs text-fog-500 font-mono">xlaunch checkout — {plan.id}</span>
          <button
            onClick={onClose}
            className="ml-auto w-7 h-7 flex items-center justify-center rounded cursor-pointer text-fog-400 hover:text-fog-100 transition"
            aria-label="close"
          >
            <i className="ri-close-line text-lg"></i>
          </button>
        </div>

        <div className="p-5 font-mono text-sm">
          <div className="flex items-center justify-between">
            <span className="text-fog-300">plan</span>
            <span className="text-fog-100 font-semibold">{plan.name}</span>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <span className="text-fog-300">billing</span>
            <span className="text-fog-100">{isFree ? '$0 forever' : `${plan.price} ${plan.per}`}</span>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <span className="text-fog-300">included quota</span>
            <span className="text-amber-400">{plan.quota}</span>
          </div>

          {isFree ? null : (
            <div className="mt-5 border-t border-void-600 pt-4">
              <span className="text-fog-300">payment method</span>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <button
                  onClick={() => { setMethod('card'); }}
                  className={`flex items-center gap-2 px-3 py-3 rounded-md border text-left cursor-pointer transition ${
                    method === 'card'
                      ? 'border-neon-600 bg-void-800 text-fog-100'
                      : 'border-void-600 text-fog-400 hover:border-void-500'
                  }`}
                >
                  <i className="ri-bank-card-line text-lg"></i>
                  <span className="text-xs">Card</span>
                </button>
                <button
                  onClick={() => { setMethod('sui'); }}
                  className={`flex items-center gap-2 px-3 py-3 rounded-md border text-left cursor-pointer transition ${
                    method === 'sui'
                      ? 'border-neon-600 bg-void-800 text-fog-100'
                      : 'border-void-600 text-fog-400 hover:border-void-500'
                  }`}
                >
                  <i className="ri-coin-line text-lg"></i>
                  <span className="text-xs">SUI · USDC</span>
                </button>
              </div>
            </div>
          )}

          {method === 'sui' && !isFree ? (
            <p className="mt-4 text-xs text-fog-500 leading-relaxed">
              Pay from your own wallet on Sui, Base or Ethereum. The transfer is watched on chain and
              credited to your account when it lands.
            </p>
          ) : null}

          {cardUnavailable ? (
            <p className="mt-4 text-xs text-amber-400 leading-relaxed">
              Card checkout is not connected yet for this plan. The on-chain route is live now.
            </p>
          ) : null}

          <button
            onClick={go}
            disabled={cardUnavailable || (method === 'sui' && !isFree)}
            className="mt-5 w-full py-3 rounded-md bg-neon-500 text-void-950 font-semibold text-sm cursor-pointer hover:bg-neon-400 transition whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {isFree ? 'Get the install command' : `Continue · ${plan.price} ${plan.per}`}
          </button>
        </div>
      </div>
    </div>
  );
}
