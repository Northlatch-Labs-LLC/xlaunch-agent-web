const personas = [
  {
    icon: 'ri-code-s-slash-line',
    file: 'engineers/persona.ts',
    tag: 'for engineers',
    title: 'The teammate that clears your backlog',
    blurb: 'It reads the repository, runs the suite, makes the change and explains it. You review instead of typing.',
    points: [
      'Persistent shell, language server, project-wide search',
      'Runs the tests and reads the failure itself',
      'Every turn checkpointed and replayable',
    ],
  },
  {
    icon: 'ri-building-line',
    file: 'teams/persona.ts',
    tag: 'for teams',
    title: 'Your process, encoded once',
    blurb: 'Write your deploy steps, review checklist and house style as skills. Every session after that already knows them.',
    points: [
      'Skills are folders you own and version',
      'MCP brings your internal tools with them',
      'Permission presets decide what runs unattended',
    ],
  },
  {
    icon: 'ri-server-line',
    file: 'operators/persona.ts',
    tag: 'for operators',
    title: 'Small enough to run anywhere',
    blurb: 'One Node runtime. Desktop app on macOS, Windows and Linux — or one Node command on any server you already run.',
    points: [
      'macOS, Windows and Linux desktop apps',
      'Self-host the whole stack with Xlaunch Deploy',
      'Drive it machine-to-machine over ACP',
    ],
  },
  {
    icon: 'ri-quill-pen-line',
    file: 'creators/persona.ts',
    tag: 'for creators',
    title: 'Publish what you know',
    blurb: 'Package your working method as a skill. Other harnesses install it from the Xlaunch marketplace, where authors are paid for what they publish.',
    points: [
      'A skill is a folder, not a platform lock-in',
      'Install skills others wrote, in one command',
      'Your method becomes something you can sell',
    ],
  },
];

export default function Personas() {
  return (
    <section id="personas" className="ambient relative py-24 md:py-32 overflow-hidden">
      <div className="max-w-6xl mx-auto px-5 md:px-8">
        <div data-reveal="" className="text-center max-w-2xl mx-auto mb-14">
          <p className="font-mono text-neon-500 text-sm mb-3">$ grep -r "who" personas/</p>
          <h2 className="font-display text-3xl md:text-5xl font-bold tracking-tight leading-[1.1] text-fog-100">
            Built for everyone who does the work
          </h2>
          <p className="mt-4 text-fog-400 font-mono text-sm md:text-base">
            Same harness, different superpowers. Here's what Xlaunch unlocks for you.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          {personas.map((p) => (
            <div
              key={p.title}
              data-reveal="" className="group bento-tile rounded-xl p-7 hover:border-neon-600 transition-all duration-300"
            >
              <div className="flex items-center justify-between mb-5">
                <div className="w-11 h-11 flex items-center justify-center rounded-md bg-void-700 text-neon-500 border border-void-500">
                  <i className={`${p.icon} text-xl`}></i>
                </div>
                <span className="font-mono text-[10px] text-fog-500 group-hover:text-neon-600 transition">
                  {p.file}
                </span>
              </div>

              <span className="inline-block font-mono text-[11px] uppercase tracking-widest text-amber-400">
                {p.tag}
              </span>
              <h3 className="font-display text-xl md:text-2xl font-bold text-fog-100 mt-2 leading-tight">
                {p.title}
              </h3>
              <p className="mt-3 text-fog-400 text-sm font-mono leading-relaxed">{p.blurb}</p>

              <ul className="mt-5 space-y-2.5">
                {p.points.map((pt) => (
                  <li key={pt} className="flex items-start gap-2.5 text-sm font-mono text-fog-300">
                    <span className="text-neon-500 mt-0.5 shrink-0">✓</span>
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}