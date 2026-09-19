import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Logo from '@/components/feature/Logo';
import { useSession } from '@/lib/session';

const nav = [
  { label: 'who-it\'s-for', href: '#personas' },
  { label: 'workbench', href: '#workbench' },
  { label: 'capabilities', href: '#capabilities' },
  { label: 'gateway', href: '#gateway' },
  { label: 'pricing', href: '#pricing' },
  { label: 'faq', href: '#faq' },
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const { session } = useSession();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
        scrolled ? 'bg-void-900/90 backdrop-blur border-b border-void-600' : 'bg-transparent'
      }`}
    >
      <div className="mx-auto px-5 md:px-8 h-16 flex items-center justify-between">
        <a href="#top" className="cursor-pointer">
          <Logo />
        </a>
        <nav className="hidden md:flex items-center gap-7">
          {nav.map((n) => (
            <a
              key={n.href}
              href={n.href}
              className="text-[13px] text-fog-400 hover:text-neon-400 transition cursor-pointer whitespace-nowrap"
            >
              <span className="text-neon-600">./</span>
              {n.label}
            </a>
          ))}
        </nav>
        <div className="hidden md:flex items-center gap-4">
          {session === undefined
            ? (
              <>
                <Link to="/signin" className="text-[13px] text-fog-400 hover:text-fog-100 cursor-pointer whitespace-nowrap">
                  sign in
                </Link>
                <Link
                  to="/signup"
                  className="text-[13px] font-semibold bg-neon-500 text-void-950 px-4 py-2 rounded-md hover:bg-neon-400 transition cursor-pointer whitespace-nowrap"
                >
                  start free
                </Link>
              </>
            )
            : (
              <Link
                to="/account"
                className="text-[13px] font-semibold bg-neon-500 text-void-950 px-4 py-2 rounded-md hover:bg-neon-400 transition cursor-pointer whitespace-nowrap"
              >
                account
              </Link>
            )}
        </div>
        <button
          className="md:hidden w-10 h-10 flex items-center justify-center cursor-pointer text-fog-200"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          <i className={`${menuOpen ? 'ri-close-line' : 'ri-menu-line'} text-2xl`}></i>
        </button>
      </div>
      {menuOpen && (
        <div className="md:hidden bg-void-900 border-t border-void-600 px-5 py-4 flex flex-col gap-3">
          {nav.map((n) => (
            <a
              key={n.href}
              href={n.href}
              onClick={() => setMenuOpen(false)}
              className="text-fog-300 py-2 cursor-pointer font-mono text-sm"
            >
              {n.label}
            </a>
          ))}
          <Link
            to={session === undefined ? '/signup' : '/account'}
            className="mt-2 bg-neon-500 text-void-950 px-4 py-2.5 rounded-md text-center cursor-pointer font-semibold"
          >
            {session === undefined ? 'start free' : 'account'}
          </Link>
        </div>
      )}
    </header>
  );
}
