import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { isDemo } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import type { Role } from '@/lib/types';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/Field';

export function Login() {
  const { signIn, demoSignIn } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<'form' | Role | null>(null);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setBusy('form');
    setError(null);
    try {
      await signIn(email.trim(), password);
      navigate(from, { replace: true });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t('auth.error.signIn'));
      setBusy(null);
    }
  }

  async function handleDemo(role: Role) {
    setBusy(role);
    setError(null);
    try {
      await demoSignIn(role);
      navigate(role === 'student' ? '/dashboard' : role === 'instructor' ? '/teach' : '/admin', {
        replace: true,
      });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t('auth.error.signIn'));
      setBusy(null);
    }
  }

  const demoButtons: Array<{ role: Role; label: string; variant: 'primary' | 'secondary' }> = [
    { role: 'student', label: t('auth.demo.student'), variant: 'primary' },
    { role: 'instructor', label: t('auth.demo.instructor'), variant: 'secondary' },
    { role: 'admin', label: t('auth.demo.admin'), variant: 'secondary' },
  ];

  return (
    <div className="grid min-h-[calc(100vh-4rem)] lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-brand-900 p-12 text-white lg:flex">
        <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-brand-200/70">
          {t('app.name')}
        </p>
        <div>
          <p className="max-w-sm text-2xl font-semibold leading-snug">{t('auth.login.quote')}</p>
          <p className="mt-4 max-w-sm text-[13.5px] leading-7 text-brand-100/70">
            {t('auth.login.quoteBody')}
          </p>
        </div>
        <p className="text-[12px] text-brand-200/50">React · TypeScript · Node · MongoDB</p>
      </div>

      <div className="flex items-center justify-center px-5 py-16">
        <div className="w-full max-w-sm">
          <h1 className="text-2xl font-semibold">{t('auth.login.title')}</h1>
          <p className="mt-1.5 text-[13.5px] text-ink-500">{t('auth.login.subtitle')}</p>

          {isDemo ? (
            <div className="mt-7 rounded-2xl border border-brand-100 bg-brand-50/60 p-4">
              <p className="text-[12.5px] font-medium text-brand-700">{t('auth.demo.title')}</p>
              <p className="mt-1 text-[12.5px] leading-6 text-brand-700/80">{t('auth.demo.body')}</p>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {demoButtons.map((button) => (
                  <Button
                    key={button.role}
                    size="sm"
                    variant={button.variant}
                    className="px-2"
                    onClick={() => void handleDemo(button.role)}
                    disabled={busy !== null}
                  >
                    {busy === button.role ? t('auth.demo.opening') : button.label}
                  </Button>
                ))}
              </div>
            </div>
          ) : null}

          <form className="mt-7 space-y-4" onSubmit={(event) => void handleSubmit(event)}>
            <TextField
              label={t('auth.email')}
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
            />
            <TextField
              label={t('auth.password')}
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="••••••••"
            />
            {error ? <p className="text-[12.5px] text-red-600">{error}</p> : null}
            <Button type="submit" className="w-full" disabled={busy !== null}>
              {busy === 'form' ? t('auth.signingIn') : t('auth.signIn')}
            </Button>
          </form>

          <p className="mt-6 text-[13px] text-ink-500">
            {t('auth.noAccount')}{' '}
            <Link to="/register" className="font-medium text-brand-600 hover:text-brand-700">
              {t('auth.createOne')}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
