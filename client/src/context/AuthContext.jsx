import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, setUnauthenticatedHandler } from '../api/client.js';
import { AuthContext } from './useAuth.js';

const SIGNED_OUT = { status: 'ready', user: null, error: null };

/** Asks the server who is signed in. The cookie is httpOnly, so the page cannot tell. */
async function fetchSession() {
  try {
    const { user } = await api.get('/auth/me');
    return { status: 'ready', user, error: null };
  } catch (error) {
    return error.status === 401 ? SIGNED_OUT : { status: 'error', user: null, error };
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState({ status: 'loading', user: null, error: null });

  useEffect(() => {
    setUnauthenticatedHandler(() => setSession(SIGNED_OUT));
    fetchSession().then(setSession);
  }, []);

  const restoreSession = useCallback(async () => {
    setSession({ status: 'loading', user: null, error: null });
    setSession(await fetchSession());
  }, []);

  const signIn = useCallback(async (mode, details) => {
    const { user } = await api.post(`/auth/${mode}`, details);
    setSession({ status: 'ready', user, error: null });
  }, []);

  const signOut = useCallback(async () => {
    await api.post('/auth/logout');
    setSession(SIGNED_OUT);
  }, []);

  const value = useMemo(
    () => ({ ...session, restoreSession, signIn, signOut }),
    [session, restoreSession, signIn, signOut],
  );
  return <AuthContext value={value}>{children}</AuthContext>;
}
