import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { isDemo } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/Field';

export function Login() {
  const { signIn, demoSignIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<'form' | 'student' | 'instructor' | null>(null);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setBusy('form');
    setError(null);
    try {
      await signIn(email.trim(), password);
      navigate(from, { replace: true });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not sign in');
      setBusy(null);
    }
  }

  async function handleDemo(role: 'student' | 'instructor') {
    setBusy(role);
    setError(null);
    try {
      await demoSignIn(role);
      navigate(role === 'instructor' ? '/teach' : '/dashboard', { replace: true });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not sign in');
      setBusy(null);
    }
  }

  return (
    <div className="grid min-h-[calc(100vh-4rem)] lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-brand-900 p-12 text-white lg:flex">
        <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-brand-200/70">
          Northlight
        </p>
        <div>
          <p className="max-w-sm text-2xl font-semibold leading-snug">
            Learning works better when someone is keeping score honestly.
          </p>
          <p className="mt-4 max-w-sm text-[13.5px] leading-7 text-brand-100/70">
            Lessons in order, progress that sticks, and quizzes graded on the server so the answers
            never sit in the browser.
          </p>
        </div>
        <p className="text-[12px] text-brand-200/50">React · TypeScript · Node · MongoDB</p>
      </div>

      <div className="flex items-center justify-center px-5 py-16">
        <div className="w-full max-w-sm">
          <h1 className="text-2xl font-semibold">Welcome back</h1>
          <p className="mt-1.5 text-[13.5px] text-ink-500">Sign in to pick up where you left off.</p>

          {isDemo ? (
            <div className="mt-7 rounded-2xl border border-brand-100 bg-brand-50/60 p-4">
              <p className="text-[12.5px] font-medium text-brand-700">This is a demo.</p>
              <p className="mt-1 text-[12.5px] leading-6 text-brand-700/80">
                Jump straight in with a sample account.
              </p>
              <div className="mt-3 flex gap-2">
                <Button
                  size="sm"
                  className="flex-1"
                  onClick={() => void handleDemo('student')}
                  disabled={busy !== null}
                >
                  {busy === 'student' ? 'Opening…' : 'Enter as student'}
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  className="flex-1"
                  onClick={() => void handleDemo('instructor')}
                  disabled={busy !== null}
                >
                  {busy === 'instructor' ? 'Opening…' : 'As instructor'}
                </Button>
              </div>
            </div>
          ) : null}

          <form className="mt-7 space-y-4" onSubmit={(event) => void handleSubmit(event)}>
            <TextField
              label="Email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
            />
            <TextField
              label="Password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="••••••••"
            />
            {error ? <p className="text-[12.5px] text-red-600">{error}</p> : null}
            <Button type="submit" className="w-full" disabled={busy !== null}>
              {busy === 'form' ? 'Signing in…' : 'Sign in'}
            </Button>
          </form>

          <p className="mt-6 text-[13px] text-ink-500">
            No account yet?{' '}
            <Link to="/register" className="font-medium text-brand-600 hover:text-brand-700">
              Create one
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
