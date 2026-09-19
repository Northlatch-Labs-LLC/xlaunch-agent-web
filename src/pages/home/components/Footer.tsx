import Logo from '@/components/feature/Logo';

const columns = [
  { title: 'product', links: ['features', 'pricing', 'download', 'changelog'] },
  { title: 'resources', links: ['docs', 'guides', 'api reference', 'community'] },
  { title: 'company', links: ['about', 'blog', 'careers', 'contact'] },
];

export default function Footer() {
  return (
    <>
      <section className="ambient relative py-24 md:py-32 overflow-hidden">
        <div className="max-w-4xl mx-auto px-5 md:px-8 text-center">
          <div className="bg-void-850 border border-void-600 rounded-2xl py-14 md:py-16 px-6 term-grid relative overflow-hidden">
            <div className="absolute inset-0 pointer-events-none">
              <div className="absolute -top-20 left-1/2 -translate-x-1/2 w-[500px] h-[300px] bg-neon-500/10 blur-[100px] rounded-full"></div>
            </div>
            <div className="relative">
              <p className="font-mono text-neon-500 text-sm">$ xlaunch web && get_to_work</p>
              <h2 className="font-display text-3xl md:text-5xl font-bold text-fog-100 leading-tight mt-4">
                Put AI to work for you — today
              </h2>
              <p className="mt-4 text-fog-400 font-mono">Start free, ship your first agent in minutes.</p>
              <div className="mt-8 flex flex-col sm:flex-row gap-3 items-center justify-center">
                <a
                  href="#pricing"
                  className="bg-neon-500 text-void-950 px-7 py-3.5 rounded-md font-semibold font-mono text-sm hover:bg-neon-400 transition cursor-pointer whitespace-nowrap"
                >
                  <i className="ri-rocket-2-line mr-2"></i>start free
                </a>
                <a
                  href="#gateway"
                  className="text-fog-200 border border-void-500 hover:border-neon-600 hover:text-neon-400 px-7 py-3.5 rounded-md font-mono text-sm transition cursor-pointer whitespace-nowrap"
                >
                  explore the gateway
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-void-600 pt-16 pb-8 bg-void-900">
        <div className="max-w-6xl mx-auto px-5 md:px-8 grid md:grid-cols-4 gap-8">
          <div>
            <Logo />
            <p className="mt-4 text-sm text-fog-500 font-mono max-w-xs">
              The production runtime for shipping AI agents — for creators, coders, writers, and automation.
            </p>
          </div>
          {columns.map((col) => (
            <div key={col.title}>
              <h4 className="font-mono text-xs text-neon-500 uppercase tracking-widest mb-4">
                <a href="#" className="cursor-pointer">
                  ./{col.title}
                </a>
              </h4>
              <ul className="space-y-2.5">
                {col.links.map((l) => (
                  <li key={l}>
                    <a
                      href="#"
                      className="text-sm font-mono text-fog-500 hover:text-neon-400 cursor-pointer"
                    >
                      {l}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="max-w-6xl mx-auto px-5 md:px-8 mt-12 pt-6 border-t border-void-600 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="font-mono text-xs text-fog-500">
            © 2026 Xlaunch Labs, Inc. — <span className="text-neon-500">exit code 0</span>
          </p>
          <div className="flex items-center gap-3">
            <a
              href="#"
              className="w-9 h-9 flex items-center justify-center rounded-md text-fog-500 hover:text-neon-400 hover:bg-void-800 cursor-pointer transition"
            >
              <i className="ri-github-fill text-lg"></i>
            </a>
            <a
              href="#"
              className="w-9 h-9 flex items-center justify-center rounded-md text-fog-500 hover:text-neon-400 hover:bg-void-800 cursor-pointer transition"
            >
              <i className="ri-twitter-x-fill text-lg"></i>
            </a>
            <a
              href="#"
              className="w-9 h-9 flex items-center justify-center rounded-md text-fog-500 hover:text-neon-400 hover:bg-void-800 cursor-pointer transition"
            >
              <i className="ri-discord-fill text-lg"></i>
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}