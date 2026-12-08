import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useI18n } from '@/lib/i18n';
import type { TranslationKey } from '@/lib/i18n/en';
import { notificationDestination, useNotifications } from '@/lib/notifications';
import { relativeTime } from '@/lib/relativeTime';
import type { AppNotification } from '@/lib/types';

type Translate = (key: TranslationKey, vars?: Record<string, string | number>) => string;

function lineOf(notification: AppNotification, t: Translate): { title: string; body: string } {
  switch (notification.type) {
    case 'assignment.created':
      return {
        title: t('notif.assignment.created.title'),
        body: t('notif.assignment.created.body', {
          title: notification.data.title,
          courseTitle: notification.data.courseTitle,
        }),
      };
    case 'submission.received':
      return {
        title: t('notif.submission.received.title'),
        body: t('notif.submission.received.body', {
          studentName: notification.data.studentName,
          assignmentTitle: notification.data.assignmentTitle,
        }),
      };
    case 'submission.graded':
      return {
        title: t('notif.submission.graded.title'),
        body: t('notif.submission.graded.body', {
          assignmentTitle: notification.data.assignmentTitle,
          grade: notification.data.grade,
          maxPoints: notification.data.maxPoints,
        }),
      };
    case 'order.confirmed':
      return {
        title: t('notif.order.confirmed.title'),
        body: t('notif.order.confirmed.body', {
          courseTitle: notification.data.courseTitle,
          reference: notification.data.reference,
        }),
      };
  }
}

function Icon({ type, className = '' }: { type: AppNotification['type']; className?: string }) {
  const common = {
    viewBox: '0 0 20 20',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.6,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    className: `h-4 w-4 ${className}`,
    'aria-hidden': true,
  };

  if (type === 'assignment.created') {
    return (
      <svg {...common}>
        <rect x="3.5" y="3" width="13" height="14" rx="2" />
        <path d="M7 7h6M7 10.5h6M7 14h3" />
      </svg>
    );
  }
  if (type === 'submission.received') {
    return (
      <svg {...common}>
        <path d="M10 13V3.5" />
        <path d="M6.5 7 10 3.5 13.5 7" />
        <path d="M3.5 12.5v2.5a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2v-2.5" />
      </svg>
    );
  }
  if (type === 'submission.graded') {
    return (
      <svg {...common}>
        <circle cx="10" cy="10" r="7" />
        <path d="m6.8 10.2 2.2 2.2 4.2-4.6" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <rect x="2.5" y="5" width="15" height="10.5" rx="2" />
      <path d="M2.5 8.5h15" />
      <path d="M6 12.5h3" />
    </svg>
  );
}

const iconTone: Record<AppNotification['type'], string> = {
  'assignment.created': 'bg-brand-50 text-brand-700',
  'submission.received': 'bg-amber-400/15 text-amber-700',
  'submission.graded': 'bg-brand-50 text-brand-700',
  'order.confirmed': 'bg-brand-900/[0.06] text-brand-900',
};

export function NotificationBell() {
  const { t, locale } = useI18n();
  const { items, unread, loading, open, setOpen, markRead, markAllRead } = useNotifications();
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, setOpen]);

  async function handleOpen(notification: AppNotification) {
    markRead(notification.id);
    setOpen(false);
    navigate(await notificationDestination(notification));
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-label={t('notif.open')}
        aria-expanded={open}
        aria-haspopup="dialog"
        className={`relative grid h-9 w-9 place-items-center rounded-full border border-transparent transition-colors hover:bg-ink-950/[0.05] ${
          open ? 'bg-ink-950/[0.06] text-ink-900' : 'text-ink-600'
        }`}
      >
        <svg
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.6}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-[18px] w-[18px]"
          aria-hidden="true"
        >
          <path d="M5.5 8a4.5 4.5 0 0 1 9 0c0 2.2.5 3.5 1.2 4.4.4.5 0 1.1-.6 1.1H4.9c-.6 0-1-.6-.6-1.1C5 11.5 5.5 10.2 5.5 8Z" />
          <path d="M8 16.2a2.2 2.2 0 0 0 4 0" />
        </svg>
        {unread > 0 ? (
          <span className="absolute -end-0.5 -top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-brand-600 px-1 text-[10px] font-semibold leading-none text-white tabular-nums ring-2 ring-canvas">
            {unread > 9 ? '9+' : unread}
          </span>
        ) : null}
      </button>

      {open ? (
        <>
          <div
            className="fixed inset-0 z-40 bg-ink-950/[0.06] sm:bg-transparent"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-label={t('notif.title')}
            className="absolute end-0 top-11 z-50 w-[min(22rem,calc(100vw-1.5rem))] overflow-hidden rounded-2xl border border-line bg-white shadow-[0_18px_44px_-18px_rgba(12,32,27,0.35)]"
          >
            <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
              <p className="text-[13px] font-semibold text-ink-950">{t('notif.title')}</p>
              <div className="flex items-center gap-1">
                {unread > 0 ? (
                  <button
                    type="button"
                    onClick={markAllRead}
                    className="rounded-full px-2 py-1 text-[11.5px] font-medium text-brand-700 transition-colors hover:bg-brand-50"
                  >
                    {t('notif.markAll')}
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label={t('notif.close')}
                  className="grid h-6 w-6 place-items-center rounded-full text-ink-400 transition-colors hover:bg-ink-950/[0.05] hover:text-ink-700"
                >
                  <svg
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.7}
                    strokeLinecap="round"
                    className="h-3.5 w-3.5"
                    aria-hidden="true"
                  >
                    <path d="m4 4 8 8M12 4l-8 8" />
                  </svg>
                </button>
              </div>
            </div>

            <div className="max-h-[min(24rem,60vh)] overflow-y-auto">
              {loading && items.length === 0 ? (
                <p className="px-4 py-6 text-center text-[12.5px] text-ink-400">{t('notif.loading')}</p>
              ) : items.length === 0 ? (
                <div className="px-5 py-8 text-center">
                  <p className="text-[13px] font-medium text-ink-900">{t('notif.empty.title')}</p>
                  <p className="mx-auto mt-1 max-w-[15rem] text-[12px] leading-5 text-ink-400">
                    {t('notif.empty.body')}
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-line">
                  {items.map((notification) => {
                    const line = lineOf(notification, t);
                    return (
                      <li key={notification.id}>
                        <button
                          type="button"
                          onClick={() => void handleOpen(notification)}
                          className={`flex w-full items-start gap-3 px-4 py-3 text-start transition-colors hover:bg-canvas/70 ${
                            notification.read ? '' : 'bg-brand-50/40'
                          }`}
                        >
                          <span
                            className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full ${
                              iconTone[notification.type]
                            }`}
                          >
                            <Icon type={notification.type} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-start justify-between gap-2">
                              <span className="text-[12.5px] font-semibold text-ink-950">{line.title}</span>
                              {notification.read ? null : (
                                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-600" />
                              )}
                            </span>
                            <span dir="auto" className="mt-0.5 block text-[12px] leading-5 text-ink-500">
                              {line.body}
                            </span>
                            <span className="mt-0.5 block text-[11px] text-ink-400">
                              {relativeTime(notification.createdAt, locale, t('time.justNow'))}
                            </span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}

/** The live half of the feature: one toast per arriving notification. */
export function NotificationToast() {
  const { t, locale } = useI18n();
  const { toast, dismissToast, markRead } = useNotifications();
  const navigate = useNavigate();

  if (!toast) return null;
  const line = lineOf(toast, t);

  return (
    <div className="pointer-events-none fixed inset-x-3 bottom-4 z-[60] flex justify-center">
      <div
        role="status"
        className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border border-line bg-white px-4 py-3 shadow-[0_18px_44px_-18px_rgba(12,32,27,0.4)]"
      >
        <span className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full ${iconTone[toast.type]}`}>
          <Icon type={toast.type} />
        </span>
        <button
          type="button"
          onClick={() => {
            markRead(toast.id);
            dismissToast();
            void notificationDestination(toast).then((to) => navigate(to));
          }}
          className="min-w-0 flex-1 text-start"
        >
          <span className="block text-[10.5px] font-semibold uppercase tracking-[0.1em] text-brand-700">
            {t('notif.toast.new')}
          </span>
          <span className="mt-0.5 block text-[13px] font-semibold text-ink-950">{line.title}</span>
          <span dir="auto" className="mt-0.5 block text-[12px] leading-5 text-ink-500">
            {line.body}
          </span>
          <span className="mt-0.5 block text-[11px] text-ink-400">
            {relativeTime(toast.createdAt, locale, t('time.justNow'))}
          </span>
        </button>
        <button
          type="button"
          onClick={dismissToast}
          aria-label={t('notif.close')}
          className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-ink-400 transition-colors hover:bg-ink-950/[0.05] hover:text-ink-700"
        >
          <svg
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.7}
            strokeLinecap="round"
            className="h-3.5 w-3.5"
            aria-hidden="true"
          >
            <path d="m4 4 8 8M12 4l-8 8" />
          </svg>
        </button>
      </div>
    </div>
  );
}
