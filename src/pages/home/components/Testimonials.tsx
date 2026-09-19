// Capability proof, stated as facts about the product. No invented customers:
// when real ones say real things, their words replace this section.
const proof = [
  { stat: '21', label: 'tools an agent can call', note: 'Persistent bash and PowerShell sessions, terminal, filesystem, project-wide search, language-server lookups, web, jobs, workflows, subagents.' },
  { stat: '48', label: 'model providers routed', note: 'One Gateway key. OpenAI, Anthropic, Gemini and Ollama wire formats all served from the same endpoint.' },
  { stat: '111', label: 'models in the catalog', note: 'Plus 12 embedding models, with automatic failover and per-key quota tracking.' },
  { stat: '3', label: 'desktop platforms', note: 'macOS, Windows and Linux. Desktop app, or one Node command on any server.' },
];

export default function Testimonials() {
  return (
    <section className="py-24 md:py-28 bg-void-850 border-y border-void-600">
      <div className="max-w-6xl mx-auto px-5 md:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="font-mono text-neon-500 text-sm mb-3">$ xlaunch --version --verbose</p>
          <h2 className="font-display text-3xl md:text-5xl font-bold tracking-tight leading-[1.1] text-fog-100">
            Numbers you can check
          </h2>
          <p className="mt-4 text-fog-400 font-mono text-sm">
            Every figure here is countable in the product itself.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {proof.map((p) => (
            <div key={p.label} className="bg-void-900 border border-void-600 rounded-lg p-7">
              <div className="font-display text-4xl font-bold text-neon-500 leading-none">{p.stat}</div>
              <p className="mt-3 font-mono text-sm font-semibold text-fog-100">{p.label}</p>
              <p className="mt-2 font-mono text-xs text-fog-500 leading-relaxed">{p.note}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
