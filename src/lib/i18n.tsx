import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { en, type Dictionary, type TranslationKey } from './i18n/en';
import { ar } from './i18n/ar';

export type Lang = 'en' | 'ar';

/** The counted-noun families: every key that has a `.other` plural form. */
export type PluralKey = {
  [K in TranslationKey]: K extends `${infer Base}.other` ? Base : never;
}[TranslationKey];
export type Dir = 'ltr' | 'rtl';

const dictionaries: Record<Lang, Dictionary & Record<string, string>> = { en, ar };

const STORAGE_KEY = 'northlight.lang';

function readLang(): Lang {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'ar' || stored === 'en') return stored;
  } catch {
    /* storage can be unavailable in private modes */
  }
  return 'en';
}

function interpolate(template: string, vars?: Record<string, string | number>): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? String(vars[name]) : match,
  );
}

export interface I18nValue {
  lang: Lang;
  dir: Dir;
  setLang(lang: Lang): void;
  /** Translate a key, with {placeholders} filled in. */
  t(key: TranslationKey, vars?: Record<string, string | number>): string;
  /** Translate a counted noun, choosing the plural form the language uses. */
  tn(key: PluralKey, count: number, vars?: Record<string, string | number>): string;
  /** Money in the course currency, in the reader's number format. */
  money(amount: number, currency?: string): string;
  date(iso: string): string;
  dateTime(iso: string): string;
  fileSize(bytes: number): string;
  /** How an assignment deadline reads: today, in N days, or overdue. */
  dueState(iso: string): { label: string; tone: 'soon' | 'late' | 'later' };
  locale: string;
}

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(readLang);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('lang', lang);
    root.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      /* ignore */
    }
  }, [lang]);

  const setLang = useCallback((next: Lang) => setLangState(next), []);

  const value = useMemo<I18nValue>(() => {
    const dict = dictionaries[lang];
    const fallback = dictionaries.en;
    const locale = lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-US';
    const plurals = new Intl.PluralRules(lang);

    const lookup = (key: string): string | undefined => dict[key] ?? fallback[key];

    const t = (key: TranslationKey, vars?: Record<string, string | number>): string =>
      interpolate(lookup(key) ?? key, vars);

    const tn = (key: PluralKey, count: number, vars?: Record<string, string | number>): string => {
      const rule = plurals.select(count);
      const template = lookup(`${key}.${rule}`) ?? lookup(`${key}.other`) ?? lookup(key) ?? key;
      return interpolate(template, { count, ...vars });
    };

    /* The currency code goes after the number: a symbol like E£ reorders badly
       inside an RTL line, and EGP reads the same in both languages. */
    const money = (amount: number, currency = 'EGP'): string => {
      const value = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(amount);
      return `${value} ${currency}`;
    };

    const date = (iso: string): string =>
      new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric' }).format(new Date(iso));

    const dateTime = (iso: string): string =>
      new Intl.DateTimeFormat(locale, {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      }).format(new Date(iso));

    const fileSize = (bytes: number): string => {
      if (bytes < 1024) return `${bytes} B`;
      if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
      return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    };

    const dueState = (iso: string): { label: string; tone: 'soon' | 'late' | 'later' } => {
      const due = new Date(iso).getTime();
      const days = Math.ceil((due - Date.now()) / 86_400_000);
      if (days < 0) return { label: t('assign.overdue'), tone: 'late' };
      if (days === 0) return { label: t('assign.dueToday'), tone: 'soon' };
      if (days <= 3) return { label: t('assign.dueIn', { days: tn('count.days', days) }), tone: 'soon' };
      return { label: t('assign.dueIn', { days: tn('count.days', days) }), tone: 'later' };
    };

    return { lang, dir: lang === 'ar' ? 'rtl' : 'ltr', setLang, t, tn, money, date, dateTime, fileSize, dueState, locale };
  }, [lang, setLang]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const context = useContext(I18nContext);
  if (!context) throw new Error('useI18n must be used inside I18nProvider');
  return context;
}

export type { TranslationKey };
