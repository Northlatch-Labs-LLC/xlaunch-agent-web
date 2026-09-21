/**
 * The workbench section: what sits beside the conversation.
 *
 * A bento grid, each tile pairing one capability with a small drawing of it.
 * Every tile names something the harness ships; the drawings illustrate the
 * layout and are not screenshots of anyone's work.
 */

import type { ReactNode } from 'react';
import { useReveal } from '@/lib/reveal';

function Tile({ className = '', eyebrow, title, body, children }: {
  className?: string;
  eyebrow: string;
  title: string;
  body: string;
  children: ReactNode;
}) {
  const ref = useReveal<HTMLDivElement>();
  return (
    <div ref={ref} className={`reveal bento-tile group flex flex-col rounded-xl p-6 ${className}`}>
      <p className="font-mono text-[11px] uppercase tracking-widest text-neon-600">{eyebrow}</p>
      <h3 className="mt-2 font-display text-xl font-bold text-fog-100">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-fog-400">{body}</p>
      <div className="mt-5 flex-1 min-h-0 flex flex-col">{children}</div>
    </div>
  );
}

/** A browser frame with a pulsing "live" marker and a cursor that is not yours. */
function LiveBrowserArt() {
  return (
    <div className="h-[300px] md:h-auto md:min-h-[340px] md:flex-1 rounded-lg border border-void-500 bg-void-950 overflow-hidden flex flex-col">
      <div className="flex items-center gap-2 border-b border-void-600 px-3 h-8">
        <i className="ri-global-line text-neon-400 text-sm"></i>
        <span className="flex-1 rounded bg-void-800 px-2 py-0.5 text-[10px] text-fog-400 truncate">staging.acme.dev/checkout</span>
        <span className="inline-flex items-center gap-1 text-[10px] text-neon-400">
          <span className="w-1.5 h-1.5 rounded-full bg-neon-500 animate-pulse"></span>live
        </span>
      </div>
      <div className="relative flex-1 bg-[#F4F6F5] p-4 overflow-hidden">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold tracking-tight text-[#1B2420]">acme store</span>
          <span className="text-[10px] text-[#66766C]">cart · 2</span>
        </div>
        <div className="mt-3 grid grid-cols-[1fr_180px] gap-3">
          <div className="space-y-2">
            {['Trail jacket · M', 'Wool socks · 2 pairs'].map(item => (
              <div key={item} className="flex items-center gap-2.5 rounded border border-[#D5DDD8] bg-white p-2">
                <span className="w-9 h-9 rounded bg-[#DCE5DF]"></span>
                <span className="flex-1 text-[10px] text-[#1B2420]">{item}</span>
                <span className="text-[10px] text-[#66766C]">$24.00</span>
              </div>
            ))}
            <div className="rounded border border-[#D5DDD8] bg-white p-2">
              <div className="h-2 w-16 rounded bg-[#C9D3CD]"></div>
              <div className="mt-2 h-6 rounded border border-[#D5DDD8]"></div>
            </div>
          </div>
          <div className="rounded border border-[#D5DDD8] bg-white p-3 self-start">
            <p className="text-[9px] text-[#66766C]">Order total</p>
            <p className="text-lg font-bold text-[#1B2420]">$48.00</p>
            <div className="mt-2 rounded bg-[#179B57] py-1.5 text-center text-[10px] font-semibold text-white">Pay</div>
            <p className="mt-2 rounded border border-[#A9E5C6] bg-[#E9F9F0] px-1.5 py-1 text-[9px] text-[#146C3F]">Order #1042 confirmed</p>
          </div>
        </div>
        <div className="absolute inset-x-4 bottom-4 hidden md:flex items-center justify-between border-t border-[#D5DDD8] pt-3 text-[9px] text-[#85958B]">
          <span>Free returns within 30 days</span>
          <span>Secure checkout</span>
        </div>
        {/* the agent's cursor, labelled */}
        <div className="agent-cursor absolute left-[72%] top-[52%] flex items-start gap-1">
          <i className="ri-cursor-fill text-[#0B8F58] text-lg drop-shadow"></i>
          <span className="mt-3 rounded bg-[#0B8F58] px-1.5 py-0.5 text-[9px] font-semibold text-white">agent</span>
        </div>
      </div>
    </div>
  );
}

/** A file tree with one file open beside it. */
function FilesArt() {
  const tree = [
    { depth: 0, icon: 'ri-folder-open-line', name: 'src', open: true },
    { depth: 1, icon: 'ri-folder-open-line', name: 'checkout', open: true },
    { depth: 2, icon: 'ri-file-code-line', name: 'total.ts', active: true },
    { depth: 2, icon: 'ri-file-code-line', name: 'form.tsx' },
    { depth: 1, icon: 'ri-folder-line', name: 'orders' },
    { depth: 0, icon: 'ri-file-text-line', name: 'package.json' },
  ];
  return (
    <div className="rounded-lg border border-void-500 bg-void-950 p-3 font-mono text-[11px]">
      {tree.map(row => (
        <div
          key={row.name}
          style={{ paddingLeft: 6 + row.depth * 14 }}
          className={`flex items-center gap-2 rounded py-1 ${row.active ? 'bg-void-700 text-neon-400' : 'text-fog-400'}`}
        >
          <i className={`${row.icon} text-sm`}></i>{row.name}
        </div>
      ))}
    </div>
  );
}

/** Launcher rows for the operator's own tools. */
function AppsArt() {
  const apps = [
    { icon: 'ri-terminal-box-fill', name: 'Terminal' },
    { icon: 'ri-code-s-slash-fill', name: 'VS Code' },
    { icon: 'ri-folder-3-fill', name: 'Finder' },
  ];
  return (
    <div className="space-y-2">
      {apps.map(app => (
        <div key={app.name} className="flex items-center gap-3 rounded-lg border border-void-500 bg-void-950 px-3 py-2">
          <i className={`${app.icon} text-neon-400`}></i>
          <span className="text-xs text-fog-200 flex-1">{app.name}</span>
          <span className="text-[10px] text-fog-600">Open</span>
        </div>
      ))}
    </div>
  );
}

/** Tasks gathered from several sessions. */
function TasksArt() {
  const groups = [
    { session: 'Fix checkout 500', tasks: [{ t: 'Reproduce in the browser', s: 'done' }, { t: 'Patch total.ts', s: 'doing' }] },
    { session: 'Add order emails', tasks: [{ t: 'Draft the template', s: 'todo' }] },
  ];
  return (
    <div className="space-y-3">
      {groups.map(group => (
        <div key={group.session}>
          <p className="text-[10px] uppercase tracking-widest text-fog-600">{group.session}</p>
          {group.tasks.map(task => (
            <div key={task.t} className="mt-1.5 flex items-center gap-2 rounded-lg border border-void-500 bg-void-950 px-3 py-2 text-xs">
              <span className={`w-2 h-2 rounded-full ${task.s === 'done' ? 'bg-fog-600' : task.s === 'doing' ? 'bg-neon-500 animate-pulse' : 'border border-fog-600'}`}></span>
              <span className={task.s === 'done' ? 'text-fog-600 line-through' : 'text-fog-200'}>{task.t}</span>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

/** A balance with its ledger moving. */
function CreditArt() {
  return (
    <div className="rounded-lg border border-void-500 bg-void-950 p-4">
      <p className="text-[10px] uppercase tracking-widest text-fog-600">Balance</p>
      <p className="mt-1 font-display text-3xl font-bold text-fog-100">$25.00</p>
      <div className="mt-3 space-y-1.5 text-[11px]">
        <div className="flex justify-between"><span className="text-fog-400">Card top-up</span><span className="text-neon-400">+$25.00</span></div>
        <div className="flex justify-between"><span className="text-fog-500">Usage · 41,200 tokens</span><span className="text-fog-400">−$0.0824</span></div>
      </div>
    </div>
  );
}

export default function Workbench() {
  const heading = useReveal<HTMLDivElement>();
  return (
    <section id="workbench" className="relative py-24 md:py-32 overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/3 -left-40 w-[520px] h-[520px] rounded-full bg-neon-500/[0.07] blur-[140px]"></div>
        <div className="absolute bottom-0 -right-40 w-[520px] h-[520px] rounded-full bg-amber-500/[0.05] blur-[140px]"></div>
      </div>

      <div className="relative max-w-6xl mx-auto px-5 md:px-8">
        <div ref={heading} className="reveal max-w-2xl">
          <p className="font-mono text-neon-500 text-sm mb-3">$ xlaunch workbench --open</p>
          <h2 className="font-display text-3xl md:text-5xl font-bold tracking-tight text-fog-100 leading-[1.1]">
            Watch it work. <span className="text-gradient">Step in any time.</span>
          </h2>
          <p className="mt-5 text-fog-300 leading-relaxed">
            A workbench opens beside every conversation. The page the agent is on, the files it touched and
            your own tools are one click away, so you supervise the work instead of reading about it afterwards.
          </p>
        </div>

        <div className="mt-12 grid gap-5 md:grid-cols-6">
          <Tile
            className="md:col-span-4 md:row-span-2"
            eyebrow="live browser"
            title="One page. You and the agent."
            body="The workbench streams the page your agent is driving. Click and type into the same page yourself: it sees what you did on its next read."
          >
            <LiveBrowserArt />
            <dl className="mt-5 grid gap-3 sm:grid-cols-3">
              {[
                { term: 'Follows the agent', detail: 'A page the agent opens appears on its own. No setup.' },
                { term: 'Costs nothing idle', detail: 'Frames stream only while the panel is open and in front.' },
                { term: 'Your rules apply', detail: 'Only web addresses you allow. Local files stay off limits.' },
              ].map(fact => (
                <div key={fact.term} className="rounded-lg border border-void-600 bg-void-950/60 p-3">
                  <dt className="text-xs font-semibold text-fog-100">{fact.term}</dt>
                  <dd className="mt-1 text-[11px] leading-relaxed text-fog-500">{fact.detail}</dd>
                </div>
              ))}
            </dl>
          </Tile>
          <Tile
            className="md:col-span-2"
            eyebrow="files"
            title="Every file, one click"
            body="Click a file in the conversation and it opens beside it, revealed in your project tree."
          >
            <FilesArt />
          </Tile>
          <Tile
            className="md:col-span-2"
            eyebrow="your tools"
            title="Your editor, your terminal"
            body="Open the project in the apps already on your machine."
          >
            <AppsArt />
          </Tile>
          <Tile
            className="md:col-span-3"
            eyebrow="across sessions"
            title="All your open work in one list"
            body="Tasks and scheduled runs from every conversation, grouped by project. Nothing gets lost in a chat you closed."
          >
            <TasksArt />
          </Tile>
          <Tile
            className="md:col-span-3"
            eyebrow="account"
            title="Pay for what you use, see every cent"
            body="One account holds your keys and your credit. Top up by card; every request is a line in your ledger."
          >
            <CreditArt />
          </Tile>
        </div>
      </div>
    </section>
  );
}
