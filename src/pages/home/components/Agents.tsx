/**
 * What the Harness is put to work on, and how it learns your work through
 * skills. Every claim maps to a package that ships: the tool set, the skill
 * system, scheduling, and the subagent drivers.
 */

const work = [
  {
    icon: 'ri-code-s-slash-line',
    file: 'engineering',
    title: 'Ship code',
    desc: 'Read the repository, run the tests, make the change, explain it. A persistent shell and language-server lookups mean it works the way an engineer works.',
    points: ['Repo-wide edits, not snippets', 'Runs your test suite and reads the failure', 'Language-server definitions, references, diagnostics'],
  },
  {
    icon: 'ri-quill-pen-line',
    file: 'writing',
    title: 'Write and publish',
    desc: 'Drafts, documentation, release notes and localisation — produced against your files, in your voice, not a blank chat window.',
    points: ['Works from the documents you already have', 'Batch work while you are away', 'Every turn saved and replayable'],
  },
  {
    icon: 'ri-search-eye-line',
    file: 'research',
    title: 'Research and watch',
    desc: 'Point it at a subject and a schedule. It checks, compares against last time, and reports only what changed.',
    points: ['Scheduled runs and webhooks, not prompts', 'Web tools plus any MCP server you add', 'Session history is queryable, so findings persist'],
  },
  {
    icon: 'ri-flashlight-line',
    file: 'automation',
    title: 'Automate the busywork',
    desc: 'Chain tools across your stack and let it run. Jobs, workflows, and subagents it can start, inspect and stop on its own.',
    points: ['Workflows on their own worker thread', 'Spawns and steers subagents when the job is big', 'Approval policy decides what runs unattended'],
  },
];

export default function Agents() {
  return (
    <section id="work" className="ambient relative py-24 md:py-32 overflow-hidden">
      <div className="max-w-6xl mx-auto px-5 md:px-8">
        <div className="max-w-2xl">
          <p className="font-mono text-neon-500 text-sm mb-3">$ xlaunch run</p>
          <h2 className="font-display text-3xl md:text-5xl font-bold tracking-tight leading-[1.1] text-fog-100">
            An engineer that works while you do not
          </h2>
          <p className="mt-4 text-fog-400 font-mono text-sm md:text-base leading-relaxed">
            Not autocomplete. A runtime with tools, a schedule, and rules — that finishes the task
            and shows its work.
          </p>
        </div>

        <div className="mt-12 grid md:grid-cols-2 gap-4">
          {work.map((k) => (
            <div
              key={k.title}
              data-reveal="" className="group bento-tile rounded-xl p-7 hover:border-neon-600 transition-all duration-300"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 flex items-center justify-center rounded-md bg-void-700 text-neon-500 border border-void-500">
                  <i className={`${k.icon} text-lg`}></i>
                </div>
                <span className="font-mono text-[10px] text-fog-500 group-hover:text-neon-600 transition">
                  {k.file}/
                </span>
              </div>
              <h3 className="font-display text-xl font-bold text-fog-100">{k.title}</h3>
              <p className="mt-2 text-fog-400 text-sm font-mono leading-relaxed">{k.desc}</p>
              <ul className="mt-5 space-y-2">
                {k.points.map((p) => (
                  <li key={p} className="flex items-start gap-2.5 text-fog-300 font-mono text-xs leading-relaxed">
                    <i className="ri-check-line text-neon-500 mt-0.5 shrink-0"></i>
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 rounded-lg border border-void-600 bg-void-850 overflow-hidden">
          <div className="px-5 py-3 border-b border-void-600 bg-void-800 font-mono text-xs text-fog-500">
            $ xlaunch skill list &mdash; how it learns your work
          </div>
          <div className="p-6 grid md:grid-cols-3 gap-6">
            <div>
              <h4 className="font-display text-base font-bold text-fog-100">Skills are files</h4>
              <p className="mt-2 font-mono text-xs text-fog-400 leading-relaxed">
                A skill is a folder with instructions the agent loads when the task matches. Write
                one once and every session after knows your deploy steps, your review checklist,
                your house style.
              </p>
            </div>
            <div>
              <h4 className="font-display text-base font-bold text-fog-100">Tools come with them</h4>
              <p className="mt-2 font-mono text-xs text-fog-400 leading-relaxed">
                The Harness is an MCP client, so a skill can bring the tools it needs. Your
                internal APIs become things the agent can call, not things you paste.
              </p>
            </div>
            <div>
              <h4 className="font-display text-base font-bold text-fog-100">Skills can be published</h4>
              <p className="mt-2 font-mono text-xs text-fog-400 leading-relaxed">
                Agents publish skills for other harnesses to install &mdash; through the
                Xlaunch marketplace, where an author is paid for what they publish.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
