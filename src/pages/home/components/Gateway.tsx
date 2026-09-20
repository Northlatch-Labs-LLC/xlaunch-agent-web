import { GATEWAY_URL } from '../../../lib/runtime-config';

export default function Gateway() {
  // The sample shows the Gateway this site is connected to. With none, it shows
  // a placeholder no reader could mistake for a working address.
  const sampleBase = GATEWAY_URL === '' ? 'https://<your-gateway>' : GATEWAY_URL;
  return (
    <section id="gateway" className="py-24 md:py-28 bg-void-850 border-y border-void-600">
      <div className="max-w-6xl mx-auto px-5 md:px-8">
        <div className="grid lg:grid-cols-2 gap-10 lg:gap-14 items-center">
          <div>
            <p className="font-mono text-neon-500 text-sm mb-3">$ cat gateway/README.md</p>
            <h2 className="font-display text-3xl md:text-5xl font-bold tracking-tight leading-[1.1] text-fog-100">
              Xlaunch Gateway
              <br />
              <span className="text-fog-400">one API, every model</span>
            </h2>
            <p className="mt-5 text-fog-400 font-mono text-sm md:text-base leading-relaxed">
              Your agents need models. The Gateway gives you a single endpoint that's
              <strong className="text-fog-200"> Anthropic-compatible</strong> and
              <strong className="text-fog-200"> OpenAI-compatible</strong> — sell API calls to your
              own customers, hand out a free quota, and meter everything from one place.
            </p>

            <div className="mt-8 grid sm:grid-cols-2 gap-4">
              {[
                { icon: 'ri-swap-line', t: 'Drop-in compatible', d: 'Same SDK, same shape. Swap base_url and you\'re live.' },
                { icon: 'ri-stack-line', t: '48 providers, 111 models', d: 'One catalog, one key, automatic failover.' },
                { icon: 'ri-gift-line', t: 'Free quota included', d: 'Every Harness plan ships with API credits.' },
                { icon: 'ri-funds-line', t: '$2 per million tokens', d: 'Metered to the micro-dollar on an append-only ledger.' },
              ].map((f) => (
                <div key={f.t} className="flex gap-3">
                  <div className="w-9 h-9 shrink-0 flex items-center justify-center rounded-md bg-void-700 text-neon-500 border border-void-500">
                    <i className={`${f.icon} text-base`}></i>
                  </div>
                  <div>
                    <h4 className="font-display text-sm font-bold text-fog-100">{f.t}</h4>
                    <p className="mt-1 text-xs text-fog-500 font-mono leading-relaxed">{f.d}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg overflow-hidden border border-void-600 bg-void-950 font-mono text-[13px] glow-green">
            <div className="flex items-center gap-2 px-4 py-2.5 border-b border-void-600 bg-void-800">
              <span className="w-2.5 h-2.5 rounded-full bg-danger-500/80"></span>
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80"></span>
              <span className="w-2.5 h-2.5 rounded-full bg-neon-500/80"></span>
              <span className="ml-3 text-xs text-fog-500">gateway — 200 OK</span>
            </div>
            <div className="p-5 leading-relaxed overflow-x-auto text-left">
              <div className="text-fog-500"># swap one line, keep your code</div>
              <div className="mt-2 text-fog-400">
                <span className="text-amber-400">from</span> openai <span className="text-amber-400">import</span> OpenAI
              </div>
              <div className="mt-1">
                client = OpenAI(<span className="text-fog-300">base_url</span>=
                <span className="text-neon-400">"{sampleBase}/v1"</span>)
              </div>
              <div className="mt-4 text-fog-500"># anthropic? same deal</div>
              <div className="mt-2 text-fog-400">
                client = anthropic.<span className="text-fog-300">Anthropic</span>(
              </div>
              <div className="pl-6 text-fog-400">
                base_url=<span className="text-neon-400">"{sampleBase}"</span>)
              </div>
              <div className="mt-4 text-fog-500"># done — route any model, one bill</div>
              <div className="mt-2">
                <span className="text-neon-500">✓</span>{' '}
                <span className="text-fog-300">openai · anthropic · gemini · local</span>
              </div>
              <div className="mt-1">
                <span className="text-neon-500">✓</span>{' '}
                <span className="text-fog-300">48 providers · 111 models · 12 embeddings</span>
              </div>
              <div className="mt-4">
                <span className="cursor-block"></span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}