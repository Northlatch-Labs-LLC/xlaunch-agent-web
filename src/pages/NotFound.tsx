import { Link, useLocation } from 'react-router-dom';
import Logo from '@/components/feature/Logo';

/** The page for an address this site does not serve, in the site's own terminal voice. */
export default function NotFound() {
  const location = useLocation();

  return (
    <main className="min-h-screen bg-void-950 text-fog-200 flex flex-col">
      <header className="px-5 md:px-8 h-16 flex items-center">
        <Link to="/" aria-label="Xlaunch home"><Logo /></Link>
      </header>

      <div className="flex-1 flex items-center justify-center px-5 pb-16">
        <div className="w-full max-w-md">
          <p className="font-mono text-neon-500 text-sm mb-3">$ xlaunch open {location.pathname}</p>
          <h1 className="font-display text-3xl md:text-4xl font-bold text-fog-100 tracking-tight">
            Nothing lives at this address
          </h1>
          <p className="mt-3 font-mono text-sm text-fog-400">exit code 404</p>
          <div className="mt-8 flex flex-col sm:flex-row gap-3">
            <Link
              to="/"
              className="rounded-md bg-neon-500 text-void-950 font-semibold font-mono text-sm px-6 py-3 text-center hover:bg-neon-400 transition"
            >
              back to the start
            </Link>
            <Link
              to="/account"
              className="rounded-md border border-void-500 text-fog-200 font-mono text-sm px-6 py-3 text-center hover:border-neon-600 hover:text-neon-400 transition"
            >
              your account
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
