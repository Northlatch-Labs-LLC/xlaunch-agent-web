/**
 * The signed-in session, shared across the site.
 *
 * The session is the Gateway's bearer token plus the email it was issued to.
 * It is kept in localStorage so a customer stays signed in across visits, and
 * every access is guarded: a private window or blocked storage degrades to
 * "signed in for this tab only", never to a crash.
 *
 * The token is a credential. It is never logged and never placed in a URL.
 */

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { api, type Reading, type Session } from './api';

const STORAGE_KEY = 'xlaunch.session';

/** Read the stored session, or undefined when there is none or storage is closed. */
function readStored(): Session | undefined {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return undefined;
    const parsed = JSON.parse(raw) as Partial<Session>;
    return typeof parsed.token === 'string' && typeof parsed.email === 'string'
      ? { token: parsed.token, email: parsed.email }
      : undefined;
  } catch {
    return undefined;
  }
}

/** Persist or clear the session; a storage failure leaves the in-memory session working. */
function writeStored(session: Session | undefined): void {
  try {
    if (session === undefined) localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Signed in for this tab only.
  }
}

interface SessionContextValue {
  readonly session: Session | undefined;
  readonly signIn: (email: string, password: string) => Promise<Reading<Session>>;
  readonly signUp: (email: string, password: string) => Promise<Reading<Session>>;
  readonly signOut: () => Promise<void>;
  /** Drop a session the Gateway no longer honours, without calling it. */
  readonly expire: () => void;
}

const SessionContext = createContext<SessionContextValue | undefined>(undefined);

/** Provide the session to the tree. */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | undefined>(readStored);

  const adopt = useCallback((reading: Reading<Session>): Reading<Session> => {
    if (reading.ok) {
      setSession(reading.value);
      writeStored(reading.value);
    }
    return reading;
  }, []);

  const value = useMemo<SessionContextValue>(() => ({
    session,
    signIn: async (email, password) => adopt(await api.signIn(email, password)),
    signUp: async (email, password) => adopt(await api.signUp(email, password)),
    signOut: async () => {
      const token = session?.token;
      setSession(undefined);
      writeStored(undefined);
      // Best effort: the local session is already gone either way.
      if (token !== undefined) await api.signOut(token);
    },
    expire: () => {
      setSession(undefined);
      writeStored(undefined);
    },
  }), [session, adopt]);

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

/** Read the session and its actions. */
// The hook lives beside its provider on purpose: they share one private context.
// eslint-disable-next-line react-refresh/only-export-components
export function useSession(): SessionContextValue {
  const value = useContext(SessionContext);
  if (value === undefined) throw new Error('useSession must be used inside SessionProvider');
  return value;
}
