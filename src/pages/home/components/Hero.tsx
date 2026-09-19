import { useMemo, useState } from 'react';
import ProductWindow from './ProductWindow';
import TerminalDemo from './TerminalDemo';
import { detectPlatform } from '@/lib/platform';

const ticker = [
  'xlaunch web',
  'npm i -g @xlaunch/cli',
  'agent ran the test suite and read the failure',
  'xlaunch skill add ./deploy-steps',
  'preset workspace-write · it asks before it writes',
  'route xlaunch · 48 providers · 111 models',
  'subagent spawned · workflow on its own thread',
  'session replayed from checkpoint',
];

// Every number here is countable in the product: providers registered in the
// Gateway, models in its catalog, tools the Harness gives an agent, and the
// published price per million tokens. Nothing here is an estimate.
const stats = [
  { v: '48', l: 'model providers' },
  { v: '111', l: 'models routed' },
  { v: '21', l: 'agent tools' },
  { v: '5', l: 'subagent drivers' },
];

export default function Hero() {
  // Lead with the one command that works on the machine in front of them.
  const install = useMemo(() => detectPlatform(), []);
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(install.command);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard unavailable; the command is printed below regardless */
    }
  };

  return (
    <section id="top" className="relative pt-32 pb-16 md:pt-40 md:pb-20 overflow-hidden term-grid">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[900px] h-[600px] rounded-full bg-neon-500/10 blur-[120px]"></div>
      </div>

      <div className="relative max-w-6xl mx-auto px-5 md:px-8 text-center animate-fade-up">
        <div className="inline-flex items-center gap-2 border border-void-500 bg-void-800/60 rounded-full px-4 py-1.5 font-mono text-xs text-fog-300">
          <span className="w-2 h-2 rounded-full bg-neon-500 animate-pulse"></span>
          <span className="text-neon-500">$</span> xl --status
          <span className="text-fog-500">→</span>
          <span>21 tools · real shell · replayable sessions</span>
        </div>

        <h1 className="font-display text-4xl md:text-6xl lg:text-7xl font-bold leading-[1.05] tracking-tight text-fog-100 mt-8">
          An AI engineer that
          <br />
          ships. You just press
          <br className="hidden md:block" />
          <span className="text-gradient"> launch.</span>
        </h1>

        <p className="mt-7 text-sm md:text-lg text-fog-300 max-w-2xl mx-auto font-mono leading-relaxed">
          Xlaunch Harness is an AI engineer that <strong className="text-fog-100">does the work</strong> —
          21 tools, a real shell, your whole repository, and rules you set. It finishes the task and
          shows every step.
        </p>

        <div className="mt-9 flex flex-col sm:flex-row gap-3 items-center justify-center">
          <button
            onClick={() => { void copy(); }}
            className="inline-flex items-center gap-2 bg-neon-500 text-void-950 px-7 py-3.5 rounded-md font-semibold font-mono text-sm hover:bg-neon-400 transition cursor-pointer whitespace-nowrap"
          >
            <i className={`${install.icon} text-lg`}></i>
            {copied ? 'command copied' : install.label}
          </button>
          <a
            href="#pricing"
            className="inline-flex items-center gap-2 text-fog-200 px-7 py-3.5 rounded-md font-mono text-sm border border-void-500 hover:border-neon-600 hover:text-neon-400 transition cursor-pointer whitespace-nowrap"
          >
            <i className="ri-flashlight-line text-lg"></i> Subscribe in one click
          </a>
        </div>

        <div className="mt-5 inline-flex items-center gap-3 rounded-md border border-void-600 bg-void-950/70 px-4 py-2.5 font-mono text-xs text-fog-300">
          <span className="text-neon-500">$</span>
          <code>{install.command}</code>
          <button
            onClick={() => { void copy(); }}
            className="ml-2 text-fog-500 hover:text-neon-400 transition cursor-pointer"
            aria-label="copy install command"
          >
            <i className={copied ? 'ri-check-line' : 'ri-file-copy-line'}></i>
          </button>
        </div>

        <p className="mt-5 font-mono text-xs text-fog-500">
          free to start · no account needed · macOS · Windows · Linux
        </p>

        <div className="mt-14 md:mt-16">
          <ProductWindow />
        </div>

        <div className="mt-12 grid grid-cols-2 md:grid-cols-4 gap-4 max-w-3xl mx-auto">
          {stats.map((s) => (
            <div key={s.l} className="rounded-lg border border-void-600 bg-void-850/60 px-4 py-4">
              <div className="font-display text-2xl md:text-3xl font-bold text-neon-500">{s.v}</div>
              <div className="mt-1 font-mono text-[11px] text-fog-500 uppercase tracking-wider">{s.l}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="relative max-w-3xl mx-auto px-5 md:px-8 mt-14 md:mt-16">
        <TerminalDemo />
      </div>

      <div className="relative mt-14 border-y border-void-600 bg-void-950/60 overflow-hidden">
        <div className="flex whitespace-nowrap animate-marquee py-3">
          {[...ticker, ...ticker].map((t, i) => (
            <span key={i} className="font-mono text-sm text-fog-500 mx-6">
              <span className="text-neon-600">$</span> {t}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}