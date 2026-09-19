/**
 * Sign in and create account: one page, two modes.
 *
 * An Xlaunch account is a Gateway account. The same email and password open the
 * balance, the keys and the harness's model route, so there is one identity to
 * remember and nothing to link.
 */

import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import Logo from '@/components/feature/Logo';
import { accountsConfigured } from '@/lib/api';
import { useSession } from '@/lib/session';

/** The Gateway's own minimum; stated here so the form can say it before the round trip. */
const MIN_PASSWORD_LENGTH = 10;

export default function AuthPage({ mode }: { mode: 'signin' | 'signup' }) {
  const { session, signIn, signUp } = useSession();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);

  // Where the visitor was headed (a plan they picked), carried through sign-in.
  const next = params.get('next');
  const destination = next !== null && next.startsWith('/') && !next.startsWith('//') ? next : '/account';

  if (session !== undefined) return <Navigate to={destination} replace />;

  const creating = mode === 'signup';
  const tooShort = creating && password.length > 0 && password.length < MIN_PASSWORD_LENGTH;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy || tooShort) return;
    setBusy(true);
    setError(undefined);
    const reading = await (creating ? signUp : signIn)(email.trim(), password);
    setBusy(false);
    if (reading.ok) navigate(destination, { replace: true });
    else setError(reading.failure.message);
  };

  return (
    <main className="min-h-screen bg-void-950 text-fog-200 flex flex-col">
      <header className="px-5 md:px-8 h-16 flex items-center">
        <Link to="/" aria-label="Xlaunch home"><Logo /></Link>
      </header>

      <div className="flex-1 flex items-center justify-center px-5 pb-16">
        <div className="w-full max-w-md">
          <p className="font-mono text-neon-500 text-sm mb-3">
            $ xlaunch {creating ? 'account create' : 'login'}
          </p>
          <h1 className="font-display text-3xl md:text-4xl font-bold text-fog-100 tracking-tight">
            {creating ? 'Create your account' : 'Welcome back'}
          </h1>
          <p className="mt-3 text-sm text-fog-400 leading-relaxed">
            {creating
              ? 'One account for the harness, your API keys and your Gateway credit.'
              : 'Sign in to see your balance, manage keys and add credit.'}
          </p>

          {!accountsConfigured && (
            <p role="alert" className="mt-6 rounded-md border border-amber-600/50 bg-amber-500/10 px-4 py-3 text-sm text-amber-300">
              Accounts are not connected on this build yet, so signing in cannot work here.
            </p>
          )}

          <form onSubmit={submit} className="mt-8 space-y-5" noValidate>
            <label className="block">
              <span className="block text-xs font-mono text-fog-400 mb-2">email</span>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="w-full rounded-md bg-void-850 border border-void-500 px-4 py-3 text-fog-100 placeholder-fog-600 outline-none focus:border-neon-500 focus:ring-1 focus:ring-neon-500 transition"
                placeholder="you@company.com"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-mono text-fog-400 mb-2">password</span>
              <input
                type="password"
                required
                autoComplete={creating ? 'new-password' : 'current-password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                aria-invalid={tooShort}
                aria-describedby={creating ? 'password-rule' : undefined}
                className="w-full rounded-md bg-void-850 border border-void-500 px-4 py-3 text-fog-100 outline-none focus:border-neon-500 focus:ring-1 focus:ring-neon-500 transition"
              />
              {creating && (
                <span id="password-rule" className={`mt-2 block text-xs ${tooShort ? 'text-danger-400' : 'text-fog-500'}`}>
                  At least {MIN_PASSWORD_LENGTH} characters.
                </span>
              )}
            </label>

            {error !== undefined && (
              <p role="alert" className="rounded-md border border-danger-500/40 bg-danger-500/10 px-4 py-3 text-sm text-danger-400">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy || tooShort || email.trim() === '' || password === ''}
              className="w-full rounded-md bg-neon-500 text-void-950 font-semibold py-3 hover:bg-neon-400 transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              {busy ? 'One moment…' : creating ? 'Create account' : 'Sign in'}
            </button>
          </form>

          <p className="mt-6 text-sm text-fog-400">
            {creating ? 'Already have an account? ' : 'New to Xlaunch? '}
            <Link
              to={`${creating ? '/signin' : '/signup'}${next === null ? '' : `?next=${encodeURIComponent(next)}`}`}
              className="text-neon-400 hover:text-neon-300 underline underline-offset-4"
            >
              {creating ? 'Sign in' : 'Create an account'}
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
