import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { Button } from '@/components/ui/Button';
import { TextAreaField, TextField } from '@/components/ui/Field';

export function TeachNew() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const course = await api.createCourse({
        title: title.trim(),
        description: description.trim(),
        price: Number.isFinite(price) ? Math.max(0, Math.round(price)) : 0,
      });
      navigate(`/teach/${course.id}`, { replace: true });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t('teachNew.error'));
      setBusy(false);
    }
  }

  return (
    <div className="shell max-w-xl py-14">
      <Link to="/teach" className="text-[13px] text-ink-400 hover:text-ink-700">
        <span className="inline-block rtl:rotate-180" aria-hidden="true">
          ←
        </span>{' '}
        {t('teachNew.back')}
      </Link>

      <h1 className="mt-6 text-3xl font-semibold">{t('teachNew.title')}</h1>
      <p className="mt-2 text-[14px] leading-7 text-ink-500">{t('teachNew.body')}</p>

      <form className="mt-8 space-y-4" onSubmit={(event) => void handleSubmit(event)}>
        <TextField
          label={t('teachNew.titleLabel')}
          required
          minLength={3}
          maxLength={140}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder={t('teachNew.titlePlaceholder')}
        />
        <TextAreaField
          label={t('teachNew.descriptionLabel')}
          required
          maxLength={1000}
          hint={t('teachNew.descriptionHint')}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder={t('teachNew.descriptionPlaceholder')}
        />
        <TextField
          label={t('teachNew.priceLabel')}
          type="number"
          min={0}
          step={50}
          hint={t('teachNew.priceHint')}
          value={price}
          onChange={(event) => setPrice(Number(event.target.value))}
        />
        {error ? <p className="text-[12.5px] text-red-600">{error}</p> : null}
        <Button type="submit" disabled={busy}>
          {busy ? t('teachNew.submitting') : t('teachNew.submit')}
        </Button>
      </form>
    </div>
  );
}
