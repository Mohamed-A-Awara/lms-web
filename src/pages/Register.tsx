import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { Button } from '@/components/ui/Button';
import { SelectField, TextField } from '@/components/ui/Field';

export function Register() {
  const { signUp } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'student' | 'instructor'>('student');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await signUp({ name: name.trim(), email: email.trim(), password, role });
      navigate(role === 'instructor' ? '/teach' : '/dashboard', { replace: true });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t('auth.error.signUp'));
      setBusy(false);
    }
  }

  return (
    <div className="shell max-w-md py-16">
      <h1 className="text-2xl font-semibold">{t('auth.register.title')}</h1>
      <p className="mt-1.5 text-[13.5px] leading-6 text-ink-500">{t('auth.register.subtitle')}</p>

      <form className="mt-8 space-y-4" onSubmit={(event) => void handleSubmit(event)}>
        <TextField
          label={t('auth.name')}
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder={t('auth.namePlaceholder')}
        />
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
          autoComplete="new-password"
          required
          minLength={8}
          hint={t('auth.passwordHint')}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="••••••••"
        />
        <SelectField
          label={t('auth.roleLabel')}
          value={role}
          onChange={(event) => setRole(event.target.value as 'student' | 'instructor')}
        >
          <option value="student">{t('auth.roleStudent')}</option>
          <option value="instructor">{t('auth.roleInstructor')}</option>
        </SelectField>

        {error ? <p className="text-[12.5px] text-red-600">{error}</p> : null}
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? t('auth.creating') : t('auth.createAccount')}
        </Button>
      </form>

      <p className="mt-6 text-[13px] text-ink-500">
        {t('auth.haveAccount')}{' '}
        <Link to="/login" className="font-medium text-brand-600 hover:text-brand-700">
          {t('auth.signIn')}
        </Link>
      </p>
    </div>
  );
}
