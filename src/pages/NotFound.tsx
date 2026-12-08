import { useI18n } from '@/lib/i18n';
import { LinkButton } from '@/components/ui/Button';

export function NotFound() {
  const { t } = useI18n();
  return (
    <div className="shell py-24 text-center">
      <p className="eyebrow">{t('notFound.eyebrow')}</p>
      <h1 className="mt-3 text-3xl font-semibold">{t('notFound.title')}</h1>
      <p className="mx-auto mt-2 max-w-sm text-[14px] leading-7 text-ink-500">{t('notFound.body')}</p>
      <div className="mt-7 flex justify-center">
        <LinkButton to="/courses">{t('notFound.cta')}</LinkButton>
      </div>
    </div>
  );
}
