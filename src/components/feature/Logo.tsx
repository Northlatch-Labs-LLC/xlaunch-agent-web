import { useId } from 'react';

/** The X glyph from the Xlaunch brand source, in a 78×100 box. */
const X_GLYPH = 'M0 0 28 0 78 100 50 100 Z M50 0 78 0 28 100 0 100 Z';

/**
 * The Xlaunch mark: the X with its four corner nodes, drawn from the brand's
 * vector source in the dark-surface palette this site uses.
 */
function Mark({ size }: { size: number }) {
  const gradient = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 512 512" aria-hidden="true" className="block shrink-0">
      <defs>
        <linearGradient id={gradient} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#B2FFDC" />
          <stop offset="1" stopColor="#0FA968" />
        </linearGradient>
      </defs>
      <g transform="translate(150.7 127) scale(2.7)">
        <path d={X_GLYPH} fill={`url(#${gradient})`} />
      </g>
      <circle cx="152.86" cy="91.36" r="13" fill="#7DFFC0" />
      <circle cx="359.14" cy="91.36" r="13" fill="#7DFFC0" />
      <circle cx="152.86" cy="432.64" r="13" fill="#7DFFC0" />
      <circle cx="359.14" cy="432.64" r="13" fill="#7DFFC0" />
    </svg>
  );
}

export default function Logo() {
  return (
    <div className="flex items-center gap-2 cursor-pointer select-none">
      <Mark size={34} />
      <span className="font-display text-lg font-bold text-fog-100 tracking-tight">Xlaunch</span>
      {/* Xlaunch is the apex; Agent is the module, and reads as smaller. */}
      <span className="font-mono text-[11px] font-semibold tracking-wider rounded px-1.5 py-0.5 bg-gradient-to-r from-neon-500 to-neon-700 text-void-950">
        AGENT
      </span>
    </div>
  );
}
