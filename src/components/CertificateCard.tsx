import { useState } from 'react';
import { Link } from 'react-router-dom';
import { saveCertificatePdf } from '@/lib/certificates';
import { useI18n } from '@/lib/i18n';
import type { Certificate } from '@/lib/types';
import { Button } from './ui/Button';

function Seal({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="9.5" r="5.5" />
      <path d="m8.6 14.2-1.1 6 4.5-2.3 4.5 2.3-1.1-6" />
      <path d="m10.2 9.6 1.3 1.3 2.4-2.6" />
    </svg>
  );
}

/** The card a finished course shows: the code, the PDF, and the public page. */
export function CertificateReady({ certificate }: { certificate: Certificate }) {
  const { t, date } = useI18n();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDownload() {
    setBusy(true);
    setError(null);
    try {
      await saveCertificatePdf(certificate);
    } catch {
      setError(t('cert.downloadError'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-2xl border border-brand-200 bg-brand-50/50 p-6 shadow-card">
      <div className="flex items-center gap-2 text-brand-700">
        <Seal className="h-4 w-4" />
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em]">{t('cert.page.eyebrow')}</p>
      </div>

      <p className="mt-2 text-[14px] font-semibold text-ink-950">{t('cert.ready.title')}</p>
      <p className="mt-1 text-[12.5px] leading-6 text-ink-500">{t('cert.ready.body')}</p>

      <div className="mt-3 rounded-xl border border-brand-200 bg-white px-3.5 py-2.5">
        <p className="text-[10.5px] uppercase tracking-[0.1em] text-brand-700">{t('cert.code')}</p>
        <p dir="ltr" className="mt-0.5 font-mono text-[15px] font-semibold tracking-[0.1em] text-brand-900">
          {certificate.code}
        </p>
        <p className="mt-0.5 text-[11px] text-ink-400">
          {t('cert.issued', { date: date(certificate.issuedAt) })}
        </p>
      </div>

      <Button size="sm" className="mt-3 w-full" onClick={() => void handleDownload()} disabled={busy}>
        {busy ? t('cert.downloading') : t('cert.download')}
      </Button>
      <Link
        to={`/verify/${certificate.code}`}
        className="mt-2 block text-center text-[12px] font-medium text-brand-700 hover:underline"
      >
        {t('cert.view')}
      </Link>
      {error ? <p className="mt-2 text-[11.5px] text-red-600">{error}</p> : null}
    </div>
  );
}

/** The dashboard list row: smaller, one per finished course. */
export function CertificateTile({ certificate }: { certificate: Certificate }) {
  const { t, date } = useI18n();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDownload() {
    setBusy(true);
    setError(null);
    try {
      await saveCertificatePdf(certificate);
    } catch {
      setError(t('cert.downloadError'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="flex h-full flex-col justify-between rounded-2xl border border-line bg-white p-5 shadow-card">
      <div>
        <div className="flex items-start gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-700">
            <Seal className="h-[18px] w-[18px]" />
          </span>
          <div className="min-w-0">
            <h3 dir="auto" className="text-[14px] font-semibold leading-6 text-ink-950">
              {certificate.courseTitle}
            </h3>
            <p className="mt-0.5 text-[11.5px] text-ink-400">
              {t('cert.issued', { date: date(certificate.issuedAt) })}
            </p>
          </div>
        </div>

        <p className="mt-3 text-[10.5px] uppercase tracking-[0.1em] text-ink-400">{t('cert.code')}</p>
        <p dir="ltr" className="font-mono text-[13px] font-semibold tracking-[0.1em] text-brand-900">
          {certificate.code}
        </p>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button size="sm" variant="secondary" onClick={() => void handleDownload()} disabled={busy}>
          {busy ? t('cert.downloading') : t('cert.download')}
        </Button>
        <Link
          to={`/verify/${certificate.code}`}
          className="text-[12px] font-medium text-brand-700 hover:underline"
        >
          {t('cert.verify')}
        </Link>
      </div>
      {error ? <p className="mt-2 text-[11.5px] text-red-600">{error}</p> : null}
    </article>
  );
}
