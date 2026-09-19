const steps = [
  { n: '01', cmd: 'npm i -g @xlaunch/cli', title: 'Install the harness', desc: 'Download the app for your machine, or install the CLI with one Node command.' },
  { n: '02', cmd: 'xlaunch web', title: 'Open the workspace', desc: 'The UI comes up on 127.0.0.1:3080. Pick a folder — that folder is what the agent may touch.' },
  { n: '03', cmd: 'xl deploy', title: 'Put it to work', desc: 'Work beside it locally, or hand it to Xlaunch Deploy and let it run on a schedule, on your own servers.' },
];

export default function HowItWorks() {
  return (
    <section id="how" className="py-24 md:py-28 bg-void-850 border-y border-void-600">
      <div className="max-w-6xl mx-auto px-5 md:px-8">
        <div data-reveal="" className="text-center max-w-2xl mx-auto mb-14">
          <p className="font-mono text-neon-500 text-sm mb-3">$ man xlaunch</p>
          <h2 className="font-display text-3xl md:text-5xl font-bold tracking-tight leading-[1.1] text-fog-100">
            From install to working agent in three commands
          </h2>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          {steps.map((s) => (
            <div key={s.n} className="bg-void-900 border border-void-600 rounded-lg p-7">
              <span className="font-display text-4xl font-bold text-neon-600">{s.n}</span>
              <h3 className="font-display text-xl font-bold text-fog-100 mt-4">{s.title}</h3>
              <p className="mt-2 text-fog-400 text-sm font-mono leading-relaxed">{s.desc}</p>
              <div className="mt-5 bg-void-950 border border-void-600 rounded-md px-3 py-2 font-mono text-xs text-fog-300 overflow-x-auto whitespace-nowrap">
                <span className="text-neon-500">$</span> {s.cmd}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-14 grid lg:grid-cols-2 gap-8 items-center">
          <div>
            <h3 className="font-display text-2xl md:text-3xl font-bold text-fog-100">
              Actually, it's just this.
            </h3>
            <p className="mt-3 text-fog-400 font-mono text-sm md:text-base">
              Point Xlaunch at your agent file. That's the whole config. No YAML novels, no
              Kubernetes rabbit holes.
            </p>
            <ul className="mt-6 space-y-3">
              {['Auto-detects Python or Node projects', 'Handles secrets, retries, and scaling', 'Gives you a live URL + dashboard'].map(
                (t) => (
                  <li key={t} className="flex items-start gap-3 text-fog-300 font-mono text-sm">
                    <i className="ri-check-line text-neon-500 mt-0.5"></i>
                    <span>{t}</span>
                  </li>
                )
              )}
            </ul>
          </div>

          <div className="rounded-lg overflow-hidden border border-void-600 bg-void-950 font-mono text-[13px]">
            <div className="flex items-center gap-2 px-4 py-2.5 border-b border-void-600 bg-void-800">
              <span className="w-2.5 h-2.5 rounded-full bg-danger-500/80"></span>
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80"></span>
              <span className="w-2.5 h-2.5 rounded-full bg-neon-500/80"></span>
              <span className="ml-3 text-xs text-fog-500">terminal</span>
            </div>
            <pre className="p-5 leading-relaxed overflow-x-auto text-left">
              <span className="text-neon-500">$</span> xl init my-agent
              {'\n'}
              <span className="text-neon-500">✓</span> <span className="text-fog-300">detected python 3.11 · openai · langchain</span>
              {'\n'}
              <span className="text-neon-500">✓</span> <span className="text-fog-300">created xl.toml</span>
              {'\n\n'}
              <span className="text-neon-500">$</span> xlaunch web
              {'\n'}
              <span className="text-neon-500">✓</span> <span className="text-fog-300">built runtime bundle (2.1s)</span>
              {'\n'}
              <span className="text-neon-500">✓</span> <span className="text-fog-300">workspace ~/code/acme · preset workspace-write</span>
              {'\n'}
              <span className="text-neon-500">✓</span> <span className="text-fog-300">live at</span> <span className="text-amber-400 underline">http://127.0.0.1:3080</span>
              {'\n\n'}
              <span className="text-fog-500">  everything is under control.</span>
              {'\n'}
              <span className="cursor-block"></span>
            </pre>
          </div>
        </div>
      </div>
    </section>
  );
}