/**
 * The product, shown rather than described: a drawn replica of the Xlaunch
 * Agent window playing one task from request to result.
 *
 * It is an illustration of the real layout — the rail, the conversation with
 * its tool calls, the workbench with the live browser — and every element in
 * it exists in the harness. The task it plays is an example; nothing here is
 * presented as a customer's session or as a measurement.
 *
 * The sequence is time-driven and loops. It holds still for visitors who ask
 * for reduced motion, showing the finished state instead.
 */

import { useEffect, useState } from 'react';

/** One beat of the played task. */
interface Step {
  /** What appears in the conversation at this beat. */
  readonly kind: 'user' | 'think' | 'tool' | 'answer';
  readonly label?: string;
  readonly text: string;
  /** What the workbench's browser shows from this beat on. */
  readonly browser?: 'blank' | 'failing' | 'passing';
  /** How long this beat holds before the next, in ms. */
  readonly hold: number;
}

const STEPS: readonly Step[] = [
  { kind: 'user', text: 'The checkout page 500s on submit. Find it, fix it, and show me it works.', browser: 'blank', hold: 1500 },
  { kind: 'think', text: 'Reproduce first, then read the handler.', hold: 1100 },
  { kind: 'tool', label: 'Browser', text: 'open localhost:3000/checkout · click “Pay”', browser: 'failing', hold: 1500 },
  { kind: 'tool', label: 'Bash', text: 'pnpm test checkout  →  1 failed · total is NaN', hold: 1400 },
  { kind: 'tool', label: 'Edit', text: 'src/checkout/total.ts  +4 −2', hold: 1300 },
  { kind: 'tool', label: 'Bash', text: 'pnpm test checkout  →  12 passed', hold: 1300 },
  { kind: 'tool', label: 'Browser', text: 'reload · click “Pay” · order confirmed', browser: 'passing', hold: 1500 },
  { kind: 'answer', text: 'Fixed. A missing quantity made the total NaN; it now defaults to 1 and the form validates it. Tests pass and the page confirms the order.', hold: 4200 },
];

const RAIL = [
  { icon: 'ri-add-circle-line', label: 'New task' },
  { icon: 'ri-checkbox-multiple-line', label: 'Tasks' },
  { icon: 'ri-timer-flash-line', label: 'Automations' },
  { icon: 'ri-puzzle-line', label: 'Plugin marketplace' },
  { icon: 'ri-archive-line', label: 'Archive' },
];

const TOOL_ICON: Record<string, string> = {
  Browser: 'ri-global-line',
  Bash: 'ri-terminal-box-line',
  Edit: 'ri-edit-2-line',
};

/** Whether the visitor asked the system for less motion. */
function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined'
    && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** The page inside the workbench's browser. */
function BrowserPage({ state }: { state: 'blank' | 'failing' | 'passing' }) {
  if (state === 'blank') {
    return <div className="h-full flex items-center justify-center text-[10px] text-fog-600">about:blank</div>;
  }
  const failing = state === 'failing';
  return (
    <div className="h-full bg-[#F4F6F5] text-[#1B2420] p-3 flex flex-col">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-bold tracking-tight">acme store</span>
        <span className="text-[9px] text-[#66766C]">cart · 2</span>
      </div>
      <div className="mt-3 rounded border border-[#D5DDD8] bg-white p-2.5">
        <p className="text-[9px] text-[#66766C]">Order total</p>
        <p className={`text-base font-bold ${failing ? 'text-[#C0392B]' : 'text-[#1B2420]'}`}>{failing ? 'NaN' : '$48.00'}</p>
      </div>
      <div className={`mt-2 rounded px-2.5 py-1.5 text-[9px] font-semibold text-center text-white ${failing ? 'bg-[#9AA8A0]' : 'bg-[#179B57]'}`}>
        Pay
      </div>
      <div
        className={`mt-2 rounded border px-2 py-1.5 text-[9px] leading-snug ${
          failing ? 'border-[#F0B4AE] bg-[#FDECEA] text-[#A93226]' : 'border-[#A9E5C6] bg-[#E9F9F0] text-[#146C3F]'
        }`}
      >
        {failing ? '500 · Internal Server Error' : 'Order #1042 confirmed'}
      </div>
    </div>
  );
}

export default function ProductWindow() {
  const still = prefersReducedMotion();
  const [shown, setShown] = useState(still ? STEPS.length : 1);

  useEffect(() => {
    if (still) return;
    const current = STEPS[Math.min(shown, STEPS.length) - 1];
    const timer = setTimeout(
      () => { setShown(count => (count >= STEPS.length ? 1 : count + 1)); },
      current?.hold ?? 1500,
    );
    return () => { clearTimeout(timer); };
  }, [shown, still]);

  const visible = STEPS.slice(0, shown);
  const browser = [...visible].reverse().find(step => step.browser !== undefined)?.browser ?? 'blank';
  const running = shown < STEPS.length;

  return (
    <div
      className="product-window relative rounded-xl border border-void-500 bg-void-900 text-left shadow-[0_40px_120px_-20px_rgba(38,229,133,0.22)] overflow-hidden"
      role="img"
      aria-label="The Xlaunch Agent window: a task list on the left, a conversation with the agent's tool calls in the middle, and a workbench with a live browser on the right."
    >
      {/* title bar */}
      <div className="flex items-center gap-2 border-b border-void-600 bg-void-850 px-4 h-9">
        <span className="w-2.5 h-2.5 rounded-full bg-[#FF5F57]"></span>
        <span className="w-2.5 h-2.5 rounded-full bg-[#FEBC2E]"></span>
        <span className="w-2.5 h-2.5 rounded-full bg-[#28C840]"></span>
        <span className="ml-3 text-[11px] text-fog-500 truncate">Xlaunch Agent — acme-store</span>
        <span className={`ml-auto inline-flex items-center gap-1.5 text-[10px] ${running ? 'text-neon-400' : 'text-fog-500'}`}>
          <span className={`w-1.5 h-1.5 rounded-full ${running ? 'bg-neon-500 animate-pulse' : 'bg-fog-600'}`}></span>
          {running ? 'working' : 'done'}
        </span>
      </div>

      <div className="grid grid-cols-[1fr] md:grid-cols-[168px_1fr] lg:grid-cols-[168px_1fr_300px] h-[430px] md:h-[460px]">
        {/* rail */}
        <aside className="hidden md:flex flex-col border-r border-void-600 bg-void-850/70 p-3 gap-0.5">
          {RAIL.map((item, index) => (
            <div
              key={item.label}
              className={`flex items-center gap-2 rounded-md px-2 py-1.5 text-[11px] ${
                index === 0 ? 'border border-void-500 bg-void-800 text-fog-100 mb-2' : 'text-fog-400'
              }`}
            >
              <i className={`${item.icon} text-sm`}></i>
              <span className="truncate">{item.label}</span>
            </div>
          ))}
          <p className="mt-3 px-2 text-[9px] uppercase tracking-widest text-fog-600">Projects</p>
          <div className="flex items-center gap-2 px-2 py-1.5 text-[11px] text-neon-400">
            <i className="ri-folder-open-line text-sm"></i><span className="truncate">acme-store</span>
          </div>
          <div className="ml-4 rounded-md bg-void-700 px-2 py-1.5 text-[11px] text-fog-100 truncate">Fix checkout 500</div>
          <div className="ml-4 px-2 py-1.5 text-[11px] text-fog-500 truncate">Add order emails</div>
          <div className="flex items-center gap-2 px-2 py-1.5 text-[11px] text-fog-400">
            <i className="ri-folder-line text-sm"></i><span className="truncate">docs-site</span>
          </div>
        </aside>

        {/* conversation */}
        <div className="flex flex-col min-w-0">
          <div className="flex items-center gap-4 border-b border-void-600 px-4 h-9 text-[11px]">
            <span className="text-neon-400 border-b border-neon-500 h-full flex items-center">Chat</span>
            <span className="text-fog-500">Trajectory</span>
            <span className="text-fog-500">Session</span>
          </div>
          <div className="flex-1 min-h-0 overflow-hidden px-4 py-3 flex flex-col justify-end gap-2">
            {visible.map((step, index) => {
              const fresh = !still && index === visible.length - 1;
              if (step.kind === 'user') {
                return (
                  <div key={index} className={`self-end max-w-[85%] rounded-lg bg-void-700 px-3 py-2 text-[11.5px] leading-relaxed text-fog-100 ${fresh ? 'animate-fade-up' : ''}`}>
                    {step.text}
                  </div>
                );
              }
              if (step.kind === 'answer') {
                return (
                  <div key={index} className={`max-w-[92%] text-[11.5px] leading-relaxed text-fog-200 ${fresh ? 'animate-fade-up' : ''}`}>
                    {step.text}
                  </div>
                );
              }
              return (
                <div key={index} className={`flex items-center gap-2 text-[11px] ${fresh ? 'animate-fade-up' : ''}`}>
                  <i className={`${step.kind === 'think' ? 'ri-brain-line' : TOOL_ICON[step.label ?? ''] ?? 'ri-tools-line'} text-sm ${fresh && running ? 'text-neon-400' : 'text-fog-500'}`}></i>
                  <span className="text-fog-300 shrink-0">{step.kind === 'think' ? 'Think' : step.label}</span>
                  <span className="text-fog-600">·</span>
                  <span className="text-fog-500 truncate">{step.text}</span>
                </div>
              );
            })}
          </div>
          <div className="m-3 mt-0 rounded-lg border border-void-500 bg-void-850 px-3 py-2.5 flex items-center gap-2">
            <span className="text-[11px] text-fog-600 flex-1 truncate">Message or run a task…  / commands, @ files</span>
            <span className="text-[10px] text-fog-500 hidden sm:block">Workspace Write</span>
            <span className="w-6 h-6 rounded-full bg-neon-500 text-void-950 flex items-center justify-center"><i className="ri-arrow-up-line text-sm"></i></span>
          </div>
        </div>

        {/* workbench */}
        <aside className="hidden lg:flex flex-col border-l border-void-600 bg-void-850/70 min-w-0">
          <div className="flex items-center gap-1 border-b border-void-600 px-2 h-9">
            <span className="w-7 h-7 rounded-md bg-void-700 text-neon-400 flex items-center justify-center"><i className="ri-global-line text-sm"></i></span>
            <span className="w-7 h-7 rounded-md text-fog-500 flex items-center justify-center"><i className="ri-folder-open-line text-sm"></i></span>
            <span className="w-7 h-7 rounded-md text-fog-500 flex items-center justify-center"><i className="ri-terminal-box-line text-sm"></i></span>
            <span className="ml-1 text-[11px] text-fog-500">Browser</span>
            <i className="ri-close-line ml-auto text-fog-600 text-sm"></i>
          </div>
          <div className="p-2.5 flex-1 min-h-0 flex flex-col gap-2">
            <div className="rounded-md border border-void-500 bg-void-900 px-2.5 py-1.5 text-[10px] text-fog-400 truncate">
              {browser === 'blank' ? 'Enter a URL' : 'localhost:3000/checkout'}
            </div>
            <div className="flex-1 min-h-0 rounded-md border border-void-500 overflow-hidden bg-void-950">
              <BrowserPage state={browser} />
            </div>
            <p className="text-[10px] text-fog-500 flex items-center gap-1.5">
              <span className={`w-1.5 h-1.5 rounded-full ${browser === 'blank' ? 'bg-fog-600' : 'bg-neon-500'}`}></span>
              {browser === 'blank' ? 'Waiting for a page' : 'Live · you and the agent share this page'}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
