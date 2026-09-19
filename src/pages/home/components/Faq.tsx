import { useState } from 'react';

const faqs = [
  { q: 'What is the Xlaunch Harness?', a: 'A coding agent that runs on your machine with 21 tools: persistent bash and PowerShell sessions, a terminal, filesystem read and edit, project-wide search, language-server lookups, web access, jobs, workflows, and subagents. It works in a folder you choose, under a permission preset you set.' },
  { q: 'How is this different from an autocomplete plugin?', a: 'It runs commands, reads the output, and decides what to do next. It executes your test suite and reads the failure rather than guessing at it. Autocomplete finishes your line; the Harness finishes the task.' },
  { q: 'Will it touch things I did not intend?', a: 'Not without asking. Presets run from read-only to workspace-write, enforced by a real sandbox — Landlock on Linux, ACLs on Windows, a policy layer above both. The workspace folder you pick is the boundary.' },
  { q: 'What are skills?', a: 'A skill is a folder of instructions the agent loads when the task matches — your deploy steps, your review checklist, your house style. Write one once and every session after knows it. Because the Harness is an MCP client, a skill can bring its own tools.' },
  { q: 'Which models can it use?', a: 'Any. The default route points at the Xlaunch Gateway, which is OpenAI-compatible and Anthropic-compatible across 48 providers and 111 models. You can also declare your own OpenAI-compatible endpoint in Settings and use that instead.' },
  { q: 'Where does it run?', a: 'macOS, Windows and Linux. A signed desktop app, one Node package, a web UI on 127.0.0.1:3080, and an ACP server over JSON-RPC stdio for machine-to-machine use.' },
  { q: 'Can I see what it did?', a: 'Every session persists as JSONL with checkpoints and projections, and there is a query tool over them. Ask what happened last Tuesday and you get the turn back, not a summary.' },
  { q: 'What does it cost?', a: 'Free to start. Paid plans add more agents, more runs and larger API quota; tokens routed through the Gateway are metered at $2 per million, to the micro-dollar, on an append-only ledger.' },
];

export default function Faq() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <section id="faq" className="py-24 md:py-28 bg-void-850 border-t border-void-600">
      <div className="max-w-3xl mx-auto px-5 md:px-8">
        <div className="text-center mb-12">
          <p className="font-mono text-neon-500 text-sm mb-3">$ grep -r "?" faq/</p>
          <h2 className="font-display text-3xl md:text-5xl font-bold tracking-tight leading-[1.1] text-fog-100">
            Questions, answered
          </h2>
        </div>

        <div className="space-y-3">
          {faqs.map((f, i) => (
            <div key={f.q} className="bg-void-900 border border-void-600 rounded-lg overflow-hidden">
              <button
                onClick={() => setOpen(open === i ? null : i)}
                className="w-full flex items-center gap-3 text-left p-5 cursor-pointer"
              >
                <span
                  className={`font-mono text-neon-500 text-lg transition-transform duration-200 ${
                    open === i ? 'rotate-90' : ''
                  }`}
                >
                  ❯
                </span>
                <span className="font-mono text-sm font-medium text-fog-100 flex-1">{f.q}</span>
              </button>
              {open === i && (
                <div className="px-5 pb-5 pl-12 text-fog-400 text-sm font-mono leading-relaxed">
                  {f.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}