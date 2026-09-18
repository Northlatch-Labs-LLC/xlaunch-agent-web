import { useEffect, useRef, useState } from 'react';

type Kind = 'cmd' | 'ok' | 'dim' | 'out' | 'blank';
type Line = { kind: Kind; text: string };

const SCRIPT: Line[] = [
  { kind: 'cmd', text: 'npm i -g @xlaunch/cli && xlaunch web' },
  { kind: 'ok', text: 'workspace ~/code/acme · preset workspace-write' },
  { kind: 'ok', text: 'route xlaunch · 48 providers · 111 models' },
  { kind: 'ok', text: '21 tools · mcp client · acp server · 3 skills' },
  { kind: 'blank', text: '' },
  { kind: 'cmd', text: 'fix the failing checkout tests' },
  { kind: 'out', text: 'bash      pnpm test checkout        14 failed' },
  { kind: 'out', text: 'lsp       findReferences(applyTax)  9 call sites' },
  { kind: 'out', text: 'edit      lib/entitlement.ts        +18 -6' },
  { kind: 'out', text: 'bash      pnpm test checkout        all passed' },
  { kind: 'out', text: '→ 4 files changed · session checkpointed' },
];

function LineView({ line }: { line: Line }) {
  if (line.kind === 'cmd')
    return (
      <div>
        <span className="text-neon-500">❯ </span>
        <span className="text-fog-100 font-medium">{line.text}</span>
      </div>
    );
  if (line.kind === 'ok')
    return (
      <div>
        <span className="text-neon-500">✓ </span>
        <span className="text-fog-300">{line.text}</span>
      </div>
    );
  if (line.kind === 'dim') return <div className="text-fog-500">{line.text}</div>;
  if (line.kind === 'blank') return <div>&nbsp;</div>;
  if (line.text.includes('→')) return <div className="text-amber-400">{line.text}</div>;
  return <div className="text-fog-400">{line.text}</div>;
}

export default function TerminalDemo() {
  const [done, setDone] = useState<Line[]>([]);
  const [current, setCurrent] = useState('');
  const [typing, setTyping] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    let cancelled = false;
    const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

    async function run() {
      await wait(500);
      const acc: Line[] = [];
      for (const line of SCRIPT) {
        if (cancelled) return;
        if (line.kind === 'cmd') {
          for (let i = 0; i <= line.text.length; i++) {
            if (cancelled) return;
            setCurrent(line.text.slice(0, i));
            setTyping(true);
            await wait(26);
          }
          await wait(220);
          acc.push(line);
          setDone([...acc]);
          setCurrent('');
          setTyping(false);
        } else {
          await wait(line.kind === 'blank' ? 140 : 190);
          if (cancelled) return;
          acc.push(line);
          setDone([...acc]);
        }
      }
      await wait(5200);
      if (!cancelled) {
        setDone([]);
        setCurrent('');
        setTyping(false);
        run();
      }
    }

    run();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="scanlines rounded-lg overflow-hidden border border-void-600 bg-void-950/85 glow-green">
      <div className="flex items-center gap-2 px-4 py-3 border-b border-void-600 bg-void-800">
        <span className="w-3 h-3 rounded-full bg-danger-500/80"></span>
        <span className="w-3 h-3 rounded-full bg-amber-500/80"></span>
        <span className="w-3 h-3 rounded-full bg-neon-500/80"></span>
        <span className="ml-3 text-xs text-fog-500 font-mono">xl@prod — zsh — 80×24</span>
        <span className="ml-auto flex items-center gap-1.5 text-[10px] text-neon-500 font-mono uppercase tracking-widest">
          <span className="w-1.5 h-1.5 rounded-full bg-neon-500 animate-pulse"></span>live
        </span>
      </div>
      <div className="p-5 font-mono text-[13px] leading-7 min-h-[340px] text-left">
        {done.map((line, i) => (
          <LineView key={i} line={line} />
        ))}
        {typing && (
          <div>
            <span className="text-neon-500">❯ </span>
            <span className="text-fog-100">{current}</span>
            <span className="cursor-block"></span>
          </div>
        )}
        {!typing && (
          <div>
            <span className="text-neon-500">❯ </span>
            <span className="cursor-block"></span>
          </div>
        )}
      </div>
    </div>
  );
}