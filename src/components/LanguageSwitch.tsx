import { useI18n, type Lang } from '@/lib/i18n';

const options: Array<{ value: Lang; label: string }> = [
  { value: 'en', label: 'EN' },
  { value: 'ar', label: 'ع' },
];

export function LanguageSwitch() {
  const { lang, setLang, t } = useI18n();

  return (
    <div
      role="group"
      aria-label={t('common.language')}
      className="flex items-center rounded-full border border-line bg-white p-0.5"
    >
      {options.map((option) => {
        const active = option.value === lang;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => setLang(option.value)}
            aria-pressed={active}
            className={`grid h-7 min-w-8 place-items-center rounded-full px-2 text-[12px] font-medium transition-colors ${
              active ? 'bg-ink-950 text-white' : 'text-ink-500 hover:text-ink-900'
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
