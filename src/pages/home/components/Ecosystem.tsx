// Each entry is something the stack actually speaks or runs on: a wire format
// the Gateway serves, a protocol the Harness implements, or a component the
// Deploy control plane operates.
// The stack we speak today and the stack we are integrating into. Both belong
// here: what routes through the Gateway now, and where the agents are going.
const tools = [
  { name: 'OpenAI', cat: 'models' },
  { name: 'Anthropic', cat: 'models' },
  { name: 'Gemini', cat: 'models' },
  { name: 'Hugging Face', cat: 'models' },
  { name: 'Ollama', cat: 'local models' },
  { name: 'MCP', cat: 'tools' },
  { name: 'ACP', cat: 'agents' },
  { name: 'LangChain', cat: 'agents' },
  { name: 'LlamaIndex', cat: 'agents' },
  { name: 'CrewAI', cat: 'agents' },
  { name: 'LSP', cat: 'code' },
  { name: 'Sui', cat: 'chain' },
  { name: 'git', cat: 'vcs' },
  { name: 'GitHub Actions', cat: 'ci/cd' },
  { name: 'Docker', cat: 'containers' },
  { name: 'Kubernetes', cat: 'orchestration' },
  { name: 'Traefik', cat: 'proxy' },
  { name: 'Postgres', cat: 'data' },
  { name: 'Redis', cat: 'queue' },
  { name: 'Node.js', cat: 'runtime' },
  { name: 'Python', cat: 'runtime' },
  { name: 'TypeScript', cat: 'language' },
  { name: 'macOS · Linux', cat: 'desktop' },
  { name: 'Linux', cat: 'mobile' },
];

export default function Ecosystem() {
  return (
    <section id="ecosystem" className="ambient relative py-24 md:py-32 overflow-hidden">
      <div className="max-w-6xl mx-auto px-5 md:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="font-mono text-neon-500 text-sm mb-3">$ ls ~/stack</p>
          <h2 className="font-display text-3xl md:text-5xl font-bold tracking-tight leading-[1.1] text-fog-100">
            Plug into the tools you already run
          </h2>
          <p className="mt-4 text-fog-400 font-mono text-sm md:text-base">
            Xlaunch speaks fluent dev. Your agents, models, and data — all in one runtime.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {tools.map((t) => (
            <div
              key={t.name}
              className="group flex items-center justify-between bg-void-850 border border-void-600 rounded-md px-4 py-3.5 hover:border-neon-600 hover:-translate-y-0.5 transition-all duration-200 cursor-pointer"
            >
              <span className="font-mono text-sm text-fog-200 group-hover:text-neon-400 transition">
                {t.name}
              </span>
              <span className="font-mono text-[10px] text-fog-500 uppercase tracking-wider">
                {t.cat}
              </span>
            </div>
          ))}
        </div>

        <div className="mt-10 bg-void-850 border border-void-600 rounded-lg p-5 flex flex-wrap items-center gap-x-8 gap-y-3 font-mono text-sm">
          <span className="text-neon-500">$ xl doctor</span>
          <span className="text-fog-400">checking runtime…</span>
          <span className="text-fog-400">checking model providers…</span>
          <span className="text-neon-500">✓ all systems nominal</span>
          <span className="ml-auto text-fog-500 hidden md:inline">exit code 0</span>
        </div>
      </div>
    </section>
  );
}