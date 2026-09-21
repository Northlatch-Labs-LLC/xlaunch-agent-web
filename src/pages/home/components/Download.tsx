import { useMemo, useRef, useState } from 'react';
import { ALL_INSTALLS, detectPlatform } from '@/lib/platform';
import { DESKTOP_DOWNLOADS } from '@/lib/runtime-config';

/** The card button's look: the visitor's own platform is the filled one. */
function buttonClass(isMine: boolean): string {
  return `mt-5 w-full py-2.5 rounded-md font-mono text-sm font-semibold cursor-pointer transition ${
    isMine
      ? 'bg-neon-500 text-void-950 hover:bg-neon-400'
      : 'bg-void-700 text-fog-100 border border-void-500 hover:bg-void-600'
  }`;
}

/**
 * The download section: the visitor's own platform first, as one button, with
 * the other two beside it and the terminal install underneath for people who
 * prefer it.
 */
export default function Download() {
  const mine = useMemo(() => detectPlatform(), []);
  const [copied, setCopied] = useState(false);
  const commandRef = useRef<HTMLDivElement>(null);

  /** Copy the install command and bring it into view, so the visitor sees what they now hold. */
  const install = async (): Promise<void> => {
    await copy();
    commandRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(mine.command);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard unavailable; the command is printed in full below */
    }
  };

  return (
    <section id="download" className="ambient relative py-24 md:py-32 overflow-hidden">
      <div className="max-w-5xl mx-auto px-5 md:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="font-mono text-neon-500 text-sm mb-3">$ xlaunch download</p>
          <h2 className="font-display text-3xl md:text-5xl font-bold tracking-tight leading-[1.1] text-fog-100">
            Get Xlaunch for your machine
          </h2>
          <p className="mt-4 text-fog-400 font-mono text-sm md:text-base">
            Free to start. No account needed to install.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          {ALL_INSTALLS.map((p) => {
            const isMine = p.id === mine.id;
            return (
              <div
                key={p.id}
                className={`rounded-lg p-7 border transition ${
                  isMine
                    ? 'bg-void-850 border-neon-600 glow-green'
                    : 'bg-void-850 border-void-600 hover:border-void-500'
                }`}
              >
                {isMine ? (
                  <span className="inline-block text-[10px] bg-neon-500 text-void-950 px-2 py-0.5 rounded font-mono font-semibold mb-3">
                    your machine
                  </span>
                ) : null}
                <div className="w-12 h-12 flex items-center justify-center rounded-md bg-void-700 text-neon-500 border border-void-500 mb-5">
                  <i className={`${p.icon} text-2xl`}></i>
                </div>
                <h3 className="font-display text-xl font-bold text-fog-100">
                  {p.label.replace('Download for ', '')}
                </h3>
                <p className="text-sm text-fog-500 font-mono mt-1">{p.app}</p>
                <p className="text-xs text-fog-600 font-mono mt-1">{p.note}</p>
                {DESKTOP_DOWNLOADS[p.id] !== '' ? (
                  <a href={DESKTOP_DOWNLOADS[p.id]} download className={`block text-center ${buttonClass(isMine)}`}>
                    Download
                  </a>
                ) : (
                  // No hosted build for this platform yet: the button does the
                  // install that works everywhere, and shows where it went.
                  <button type="button" onClick={() => { void install(); }} className={buttonClass(isMine)}>
                    {copied ? 'Command copied' : 'Install with npm'}
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <div ref={commandRef} className="mt-8 rounded-lg border border-void-600 bg-void-950 px-5 py-4">
          <p className="font-mono text-xs text-fog-500 mb-2">or install the CLI</p>
          <div className="flex items-center gap-3">
            <span className="font-mono text-neon-500">$</span>
            <code className="font-mono text-sm text-fog-200 overflow-x-auto whitespace-nowrap flex-1">
              {mine.command}
            </code>
            <button
              onClick={() => { void copy(); }}
              className="shrink-0 flex items-center gap-1 font-mono text-xs text-fog-500 hover:text-neon-400 transition cursor-pointer"
            >
              <i className={copied ? 'ri-check-line' : 'ri-file-copy-line'}></i>
              <span>{copied ? 'copied' : 'copy'}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
