import { Link, useParams } from 'react-router-dom';
import { ApiError, api } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import type { CertificateVerification } from '@/lib/types';
import { useAsync } from '@/lib/useAsync';
import { ErrorState, Loading } from '@/components/ui/States';

/**
 * The page a stranger opens from the code on a PDF. It has to read well with no
 * account, no context, and on paper.
 */
export function VerifyCertificate() {
  const { code = '' } = useParams();
  const { t, date } = useI18n();

  const result = useAsync<CertificateVerification | null>(async () => {
    try {
      return await api.verifyCertificate(code);
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return null;
      throw error;
    }
  }, [code]);

  return (
    <div className="shell py-16 sm:py-24">
      <div className="mx-auto max-w-xl">
        <p className="text-center text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-400">
          {t('app.name')}
        </p>

        {result.loading ? (
          <div className="mt-10">
            <Loading label={t('cert.page.loading')} />
          </div>
        ) : result.error ? (
          <div className="mt-10">
            <ErrorState message={result.error} onRetry={result.reload} />
          </div>
        ) : result.data ? (
          <article className="mt-6 rounded-3xl border border-line bg-white p-7 shadow-card print:border-line print:shadow-none sm:p-10">
            <div className="flex items-center gap-2 text-brand-700">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-50">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.6}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-[18px] w-[18px]"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="9" />
                  <path d="m8.2 12.3 2.6 2.6 5-5.4" />
                </svg>
              </span>
              <p className="text-[12px] font-semibold uppercase tracking-[0.1em]">
                {t('cert.page.valid')}
              </p>
            </div>

            <h1 dir="auto" className="mt-5 text-2xl font-semibold leading-snug text-ink-950 sm:text-3xl">
              {result.data.studentName}
            </h1>
            <p dir="auto" className="mt-2 text-[15px] leading-7 text-ink-500">
              {t('cert.page.completed', { courseTitle: result.data.courseTitle })}
            </p>

            <dl className="mt-7 space-y-3 border-t border-line pt-6 text-[13.5px]">
              <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                <dt className="text-ink-400">{t('cert.page.course')}</dt>
                <dd dir="auto" className="text-end font-medium text-ink-900">
                  {result.data.courseTitle}
                </dd>
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                <dt className="text-ink-400">{t('cert.page.instructor')}</dt>
                <dd dir="auto" className="text-end font-medium text-ink-900">
                  {result.data.instructorName}
                </dd>
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                <dt className="text-ink-400">{t('cert.page.issued')}</dt>
                <dd className="text-end font-medium text-ink-900">{date(result.data.issuedAt)}</dd>
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                <dt className="text-ink-400">{t('cert.page.code')}</dt>
                <dd dir="ltr" className="font-mono text-[13px] font-semibold tracking-[0.1em] text-brand-900">
                  {code}
                </dd>
              </div>
            </dl>

            <p className="mt-7 border-t border-line pt-5 text-[11.5px] leading-5 text-ink-400">
              {t('cert.page.checked')}
            </p>
          </article>
        ) : (
          <article className="mt-6 rounded-3xl border border-line bg-white p-7 text-center shadow-card sm:p-10">
            <span className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-canvas text-ink-400">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.6}
                strokeLinecap="round"
                className="h-5 w-5"
                aria-hidden="true"
              >
                <path d="m7 7 10 10M17 7 7 17" />
              </svg>
            </span>
            <h1 className="mt-4 text-xl font-semibold text-ink-950">{t('cert.page.invalid.title')}</h1>
            <p className="mx-auto mt-2 max-w-sm text-[13.5px] leading-6 text-ink-500">
              {t('cert.page.invalid.body')}
            </p>
            <p dir="ltr" className="mt-3 font-mono text-[12.5px] tracking-[0.1em] text-ink-400">
              {code}
            </p>
          </article>
        )}

        <p className="mt-8 text-center">
          <Link to="/" className="text-[12.5px] font-medium text-brand-700 hover:underline">
            {t('cert.page.back')}
          </Link>
        </p>
      </div>
    </div>
  );
}
