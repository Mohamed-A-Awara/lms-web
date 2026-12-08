import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { api, isDemo } from './api';
import type { User } from './types';

type Status = 'loading' | 'signed-out' | 'signed-in';

interface AuthContextValue {
  user: User | null;
  status: Status;
  signIn(email: string, password: string): Promise<void>;
  signUp(input: { name: string; email: string; password: string; role: 'student' | 'instructor' }): Promise<void>;
  signOut(): Promise<void>;
  demoSignIn(role: 'student' | 'instructor'): Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const DEMO_KEY = 'northlight.demo-role';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<Status>('loading');

  useEffect(() => {
    let cancelled = false;

    async function restore() {
      try {
        if (isDemo) {
          const role = sessionStorage.getItem(DEMO_KEY);
          if (role === 'student' || role === 'instructor') {
            const restored = await api.demoSignInAs!(role);
            if (!cancelled) {
              setUser(restored);
              setStatus('signed-in');
              return;
            }
          }
          if (!cancelled) setStatus('signed-out');
          return;
        }

        const restored = await api.me();
        if (!cancelled) {
          setUser(restored);
          setStatus('signed-in');
        }
      } catch {
        if (!cancelled) setStatus('signed-out');
      }
    }

    void restore();
    return () => {
      cancelled = true;
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const result = await api.login({ email, password });
    setUser(result.user);
    setStatus('signed-in');
  }, []);

  const signUp = useCallback(
    async (input: { name: string; email: string; password: string; role: 'student' | 'instructor' }) => {
      const result = await api.register(input);
      setUser(result.user);
      setStatus('signed-in');
    },
    [],
  );

  const signOut = useCallback(async () => {
    await api.logout();
    if (isDemo) sessionStorage.removeItem(DEMO_KEY);
    setUser(null);
    setStatus('signed-out');
  }, []);

  const demoSignIn = useCallback(async (role: 'student' | 'instructor') => {
    const next = await api.demoSignInAs!(role);
    sessionStorage.setItem(DEMO_KEY, role);
    setUser(next);
    setStatus('signed-in');
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, status, signIn, signUp, signOut, demoSignIn }),
    [user, status, signIn, signUp, signOut, demoSignIn],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
