import { Link } from 'react-router-dom';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { useAsync } from '@/lib/useAsync';
import { CertificateTile } from '@/components/CertificateCard';
import { Badge } from '@/components/ui/Badge';
import { LinkButton } from '@/components/ui/Button';
import { Progress } from '@/components/ui/Progress';
import { StatCard } from '@/components/ui/StatCard';
import { EmptyState, ErrorState, Loading } from '@/components/ui/States';

export function Dashboard() {
  const { user } = useAuth();
  const { t, tn, dueState, dateTime } = useI18n();
  const enrollments = useAsync(() => api.myEnrollments(), []);
  const due = useAsync(() => api.upcomingAssignments(), []);
  const certificates = useAsync(() => api.myCertificates(), []);
  const certRows = certificates.data ?? [];

  const rows = enrollments.data ?? [];
  const lessonsDone = rows.reduce((sum, row) => sum + row.completedLessonIds.length, 0);
  const averageProgress =
    rows.length === 0 ? 0 : Math.round(rows.reduce((sum, row) => sum + row.progress, 0) / rows.length);
  const finished = rows.filter((row) => row.progress === 100).length;

  const openWork = (due.data ?? []).filter((row) => !row.submission).slice(0, 4);

  return (
    <div className="shell py-14">
      <p className="eyebrow">{t('dashboard.eyebrow')}</p>
      <h1 className="mt-3 text-3xl font-semibold">
        {user ? t('dashboard.greeting', { name: user.name.split(' ')[0] }) : t('dashboard.title')}
      </h1>

      <dl className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        <StatCard label={t('dashboard.stat.courses')} value={rows.length} />
        <StatCard label={t('dashboard.stat.lessonsDone')} value={lessonsDone} />
        <StatCard label={t('dashboard.stat.finished')} value={finished} />
      </dl>

      {rows.length > 0 ? (
        <div className="mt-4 rounded-2xl border border-line bg-white p-5 shadow-card">
          <div className="flex items-baseline justify-between">
            <span className="text-[11.5px] uppercase tracking-[0.1em] text-ink-400">
              {t('dashboard.average')}
            </span>
            <span className="text-[13px] font-semibold tabular-nums text-ink-950">
              {averageProgress}%
            </span>
          </div>
          <div className="mt-3">
            <Progress value={averageProgress} label={t('dashboard.averageLabel')} />
          </div>
        </div>
      ) : null}

      <div className="mt-12 grid gap-8 lg:grid-cols-[1fr_330px]">
        <div>
          <h2 className="text-[15px] font-semibold text-ink-950">{t('dashboard.title')}</h2>
          <div className="mt-3">
            {enrollments.loading ? (
              <Loading label={t('dashboard.loading')} />
            ) : enrollments.error ? (
              <ErrorState message={enrollments.error} onRetry={enrollments.reload} />
            ) : rows.length === 0 ? (
              <EmptyState
                title={t('dashboard.empty.title')}
                body={t('dashboard.empty.body')}
                action={<LinkButton to="/courses">{t('dashboard.empty.cta')}</LinkButton>}
              />
            ) : (
              <ul className="space-y-3">
                {rows.map((row) => (
                  <li key={row.id}>
                    <Link
                      to={`/courses/${row.course.id}`}
                      className="group block rounded-2xl border border-line bg-white p-5 shadow-card transition-all hover:-translate-y-0.5 hover:border-ink-400/40 hover:shadow-lift"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <h3 dir="auto" className="text-[15px] font-semibold text-ink-950 group-hover:text-brand-700">
                            {row.course.title}
                          </h3>
                          <p className="mt-1 text-[12.5px] text-ink-400">
                            {row.course.instructorName} · {tn('count.lessons', row.course.lessonsCount)}
                          </p>
                        </div>
                        <span className="text-[13px] font-semibold tabular-nums text-ink-950">
                          {row.progress}%
                        </span>
                      </div>
                      <div className="mt-4">
                        <Progress value={row.progress} label={`${row.course.title} — ${row.progress}%`} />
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <aside className="space-y-5">
          <div className="rounded-2xl border border-line bg-white p-6 shadow-card">
            <h2 className="text-[12px] font-semibold uppercase tracking-[0.1em] text-ink-400">
              {t('assign.duePanel.title')}
            </h2>
            <p className="mt-2 text-[12.5px] leading-6 text-ink-500">{t('assign.duePanel.body')}</p>

            {due.loading ? (
              <p className="mt-3 text-[13px] text-ink-400">{t('common.loading')}</p>
            ) : openWork.length === 0 ? (
              <p className="mt-3 rounded-xl bg-brand-50/60 px-3 py-2.5 text-[12.5px] text-brand-700">
                {t('assign.duePanel.allDone')}
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {openWork.map((row) => {
                  const state = dueState(row.dueAt);
                  return (
                    <li key={row.id}>
                      <Link
                        to={`/courses/${row.courseId}`}
                        className="block rounded-xl border border-line px-3.5 py-3 transition-colors hover:border-brand-400 hover:bg-brand-50/40"
                      >
                        <span className="block text-[13px] font-medium text-ink-900">{row.title}</span>
                        <span className="mt-0.5 block text-[11.5px] text-ink-400">{row.courseTitle}</span>
                        <span className="mt-1.5 flex items-center justify-between gap-2">
                          <span className="text-[11.5px] text-ink-400">
                            {t('assign.due', { date: dateTime(row.dueAt) })}
                          </span>
                          <Badge tone={state.tone === 'late' ? 'danger' : state.tone === 'soon' ? 'amber' : 'neutral'}>
                            {state.label}
                          </Badge>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="rounded-2xl border border-line bg-white p-6 shadow-card">
            <h2 className="text-[12px] font-semibold uppercase tracking-[0.1em] text-ink-400">
              {t('dashboard.orders.title')}
            </h2>
            <p className="mt-2 text-[12.5px] leading-6 text-ink-500">{t('dashboard.orders.body')}</p>
            <LinkButton to="/orders" variant="secondary" size="sm" className="mt-4">
              {t('dashboard.orders.cta')}
            </LinkButton>
          </div>
        </aside>
      </div>


      <section className="mt-14">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 className="text-[15px] font-semibold text-ink-950">{t('cert.title')}</h2>
          <p className="text-[12.5px] text-ink-400">{t('cert.body')}</p>
        </div>

        {certificates.loading ? (
          <p className="mt-4 text-[13px] text-ink-400">{t('common.loading')}</p>
        ) : certificates.error ? (
          <div className="mt-4">
            <ErrorState message={certificates.error} onRetry={certificates.reload} />
          </div>
        ) : certRows.length === 0 ? (
          <div className="mt-4">
            <EmptyState title={t('cert.empty.title')} body={t('cert.empty.body')} />
          </div>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {certRows.map((certificate) => (
              <CertificateTile key={certificate.id} certificate={certificate} />
            ))}
          </div>
        )}
      </section>

      {user && user.role !== 'student' ? (
        <div className="mt-12 rounded-2xl border border-brand-100 bg-brand-50/60 p-6">
          <h2 className="text-[15px] font-semibold text-brand-900">{t('dashboard.teach.title')}</h2>
          <p className="mt-1.5 max-w-lg text-[13.5px] leading-6 text-brand-700/80">
            {t('dashboard.teach.body')}
          </p>
          <LinkButton to="/teach" size="sm" className="mt-4">
            {t('dashboard.teach.cta')}
          </LinkButton>
        </div>
      ) : null}
    </div>
  );
}
