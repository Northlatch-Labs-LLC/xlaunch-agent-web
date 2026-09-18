export default function Logo() {
  return (
    <div className="flex items-center gap-2.5 cursor-pointer select-none">
      <div className="w-8 h-8 flex items-center justify-center rounded-md bg-void-700 border border-void-500 font-mono text-neon-500 font-bold text-sm">
        ❯
      </div>
      <span className="font-display text-lg font-bold text-fog-100 tracking-tight">xlaunch</span>
      {/* Xlaunch is the apex; Agent is the module, and reads as smaller. */}
      <span className="font-mono text-[11px] text-fog-500 tracking-wider border border-void-600 rounded px-1.5 py-0.5">
        agent
      </span>
      <span className="cursor-block"></span>
    </div>
  );
}
