import { useState } from 'react';
import Checkout from './Checkout';
import { cardReady, checkoutUrl } from '@/lib/checkout';

export type Plan = {
  id: string;
  name: string;
  price: string;
  per: string;
  desc: string;
  features: string[];
  quota: string;
  cta: string;
  highlight: boolean;
};

// Priced on what the engineer can do, not on tokens burned. Gateway usage is
// metered separately at $2 per million tokens; the quota included here is a
// floor so the first run works, never the product itself.
const plans: Plan[] = [
  {
    id: 'free',
    name: 'Xlaunch Free',
    price: '$0',
    per: 'forever',
    desc: 'The whole engineer, one workspace at a time.',
    quota: '$5 Gateway quota included',
    features: [
      'All 21 tools, full local runs',
      '1 workspace · 1 agent at a time',
      'Community skills',
      'Sessions checkpointed and replayable',
      '$5 Gateway quota included',
    ],
    cta: 'Install free',
    highlight: false,
  },
  {
    id: 'pro',
    name: 'Xlaunch Pro',
    price: '$29',
    per: '/ month',
    desc: 'For the engineer who wants work finished overnight.',
    quota: '$25 Gateway quota included',
    features: [
      'Unlimited workspaces',
      '3 agents at once · unattended runs',
      'Scheduled jobs and webhooks',
      'Private skills, versioned as folders',
      'Desktop app and ACP access',
      '$25 Gateway quota included',
    ],
    cta: 'Start Pro',
    highlight: true,
  },
  {
    id: 'team',
    name: 'Xlaunch Team',
    price: '$99',
    per: '/ user / month',
    desc: 'Your process, encoded once, enforced everywhere.',
    quota: '$100 Gateway quota included',
    features: [
      'Shared skill registry across the team',
      '10 agents at once per seat',
      'SSO, roles and audit trail',
      'Self-host with Xlaunch Deploy',
      'Priority model routes',
      '$100 Gateway quota included',
    ],
    cta: 'Start Team',
    highlight: false,
  },
];

export default function Pricing() {
  const [selected, setSelected] = useState<Plan | null>(null);

  /**
   * One click, not two: a plan whose hosted checkout exists opens it directly.
   * Anything else opens the panel, which states what is available rather than
   * simulating a payment.
   * @param plan - the plan whose button was pressed.
   */
  const choose = (plan: Plan): void => {
    const url = checkoutUrl(plan.id);
    if (url !== undefined) {
      window.location.assign(url);
      return;
    }
    setSelected(plan);
  };

  return (
    <section id="pricing" className="ambient relative py-24 md:py-32 overflow-hidden">
      <div className="max-w-6xl mx-auto px-5 md:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="font-mono text-neon-500 text-sm mb-3">$ cat pricing.toml</p>
          <h2 className="font-display text-3xl md:text-5xl font-bold tracking-tight leading-[1.1] text-fog-100">
            Pick your plan
          </h2>
          <p className="mt-4 text-fog-400 font-mono text-sm md:text-base">
            Start free, scale when you do. Every plan includes free API quota — and you can pay with
            card or SUI crypto.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-4 items-stretch">
          {plans.map((p) => (
            <div
              key={p.id}
              className={`flex flex-col rounded-lg p-8 border ${
                p.highlight ? 'bg-void-850 border-neon-600 glow-green' : 'bg-void-850 border-void-600'
              }`}
            >
              {p.highlight && (
                <span className="inline-block self-start text-xs bg-neon-500 text-void-950 px-2 py-1 rounded font-mono font-semibold mb-3">
                  most popular
                </span>
              )}
              <h3 className="font-display text-xl font-bold text-fog-100">{p.name}</h3>
              <p className="text-sm mt-1 text-fog-500 font-mono">{p.desc}</p>
              <div className="mt-5 flex items-baseline gap-1">
                <span className="font-display text-5xl font-bold text-fog-100">{p.price}</span>
                <span className="text-sm text-fog-500 font-mono">{p.per}</span>
              </div>
              <div className="mt-3 inline-flex items-center gap-2 font-mono text-xs text-amber-400">
                <i className="ri-gift-line"></i> {p.quota}
              </div>
              <button
                onClick={() => { choose(p); }}
                className={`mt-6 py-3 rounded-md font-mono font-semibold text-sm whitespace-nowrap cursor-pointer transition ${
                  p.highlight
                    ? 'bg-neon-500 text-void-950 hover:bg-neon-400'
                    : 'bg-void-700 text-fog-100 hover:bg-void-600 border border-void-500'
                }`}
              >
                {p.cta}
              </button>
              <ul className="mt-6 space-y-2.5">
                {p.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm font-mono text-fog-300">
                    <i className="ri-check-line text-neon-500 mt-0.5"></i>
                    {f}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3 font-mono text-sm text-fog-400">
          <span className="flex items-center gap-2">
            <i className="ri-bank-card-line text-neon-500"></i> Visa · Mastercard · Stripe
          </span>
          <span className="hidden sm:inline text-fog-600">·</span>
          <span className="flex items-center gap-2">
            <i className="ri-coin-line text-neon-500"></i> SUI crypto accepted
          </span>
        </div>
      </div>

      {selected && <Checkout plan={selected} onClose={() => setSelected(null)} />}
    </section>
  );
}