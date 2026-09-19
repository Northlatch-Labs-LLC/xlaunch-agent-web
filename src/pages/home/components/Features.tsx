// Every card names something in the Harness: a package that exists, a tool an
// agent can call, or a guarantee the runtime enforces.
const capabilities = [
  {
    icon: 'ri-terminal-box-line',
    file: 'twenty-one-tools',
    title: '21 tools, and a real shell',
    desc: 'Persistent bash and PowerShell sessions, a terminal, filesystem read and edit, project-wide search, and language-server lookups. The machine, not a toy.',
  },
  {
    icon: 'ri-shield-check-line',
    file: 'sandbox-and-approval',
    title: 'Sandboxed, and it asks first',
    desc: 'Landlock on Linux, ACLs on Windows, a policy layer above both, and presets from read-only to workspace-write. The agent asks before it crosses the line.',
  },
  {
    icon: 'ri-history-line',
    file: 'replayable-sessions',
    title: 'Every session replayable',
    desc: 'Sessions persist as JSONL with checkpoints, projections and a query tool. Ask what an agent did last week and get the turn back, not a summary.',
  },
  {
    icon: 'ri-plug-line',
    file: 'any-model',
    title: 'Any model, any endpoint',
    desc: 'Route through the Xlaunch Gateway for 48 providers and 111 models, or declare your own OpenAI-compatible endpoint in Settings and point straight at it.',
  },
  {
    icon: 'ri-group-2-line',
    file: 'swarm',
    title: 'Agents that spawn agents',
    desc: 'Five subagent drivers — in-process, forked, spawned, over ACP, or through the SDK — with workflows running on their own worker thread.',
  },
  {
    icon: 'ri-remote-control-line',
    file: 'every-surface',
    title: 'Drive it from anything',
    desc: 'Web UI, CLI, desktop app, or machine-to-machine over ACP on JSON-RPC stdio. It is an MCP client too, so your own tools come with it.',
  },
];

export default function Features() {
  return (
    <section id="capabilities" className="ambient relative py-24 md:py-32 overflow-hidden">
      <div className="max-w-6xl mx-auto px-5 md:px-8">
        <div className="max-w-2xl">
          <p className="font-mono text-neon-500 text-sm mb-3">$ cat capabilities/README.md</p>
          <h2 className="font-display text-3xl md:text-5xl font-bold tracking-tight leading-[1.1] text-fog-100">
            What your harness can do
          </h2>
          <p className="mt-4 text-fog-400 font-mono text-sm md:text-base">
            What the agent can actually do on your machine, and what stops it doing more than you allowed.
          </p>
        </div>

        <div className="mt-12 grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {capabilities.map((f) => (
            <div
              key={f.title}
              data-reveal="" className="group bento-tile rounded-xl p-6 hover:border-neon-600 transition-all duration-300"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 flex items-center justify-center rounded-md bg-void-700 text-neon-500 border border-void-500">
                  <i className={`${f.icon} text-lg`}></i>
                </div>
                <span className="font-mono text-[10px] text-fog-500 group-hover:text-neon-600 transition">
                  {f.file}.ts
                </span>
              </div>
              <h3 className="font-display text-lg font-bold text-fog-100">{f.title}</h3>
              <p className="mt-2 text-fog-400 text-sm font-mono leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}