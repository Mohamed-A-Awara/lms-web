import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { useAsync } from '@/lib/useAsync';
import { Badge } from '@/components/ui/Badge';
import { Progress } from '@/components/ui/Progress';
import { LinkButton } from '@/components/ui/Button';
import { StatCard } from '@/components/ui/StatCard';
import { EmptyState, ErrorState, Loading } from '@/components/ui/States';

export function Teach() {
  const { user } = useAuth();
  const { t, tn } = useI18n();
  const courses = useAsync(() => api.listMyCourses(), []);
  const [selected, setSelected] = useState<string | null>(null);

  const own = (courses.data ?? []).filter((course) => course.instructorName === user?.name);
  const pool = [...(own.length > 0 ? own : courses.data ?? [])].sort(
    (a, b) => b.lessonsCount - a.lessonsCount,
  );
  const activeId = selected ?? pool[0]?.id ?? null;

  const roster = useAsync(
    () => (activeId ? api.courseRoster(activeId) : Promise.resolve([])),
    [activeId],
  );
  const stats = useAsync(
    () => (activeId ? api.quizStats(activeId) : Promise.resolve(null)),
    [activeId],
  );
  const quizzes = useAsync(
    () => (activeId ? api.listCourseQuizzes(activeId) : Promise.resolve([])),
    [activeId],
  );
  const assignments = useAsync(
    () => (activeId ? api.listAssignments(activeId) : Promise.resolve([])),
    [activeId],
  );

  const active = pool.find((course) => course.id === activeId) ?? null;
  const passRate =
    stats.data && stats.data.attempts > 0
      ? Math.round((stats.data.passed / stats.data.attempts) * 100)
      : 0;
  const toGrade = (assignments.data ?? []).reduce((sum, row) => sum + row.ungradedCount, 0);

  return (
    <div className="shell py-14">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="eyebrow">{t('teach.eyebrow')}</p>
          <h1 className="mt-3 text-3xl font-semibold">{t('teach.title')}</h1>
          <p className="mt-2 max-w-xl text-[14.5px] leading-7 text-ink-500">{t('teach.body')}</p>
        </div>
        <LinkButton to="/teach/new" size="sm" className="shrink-0">
          {t('teach.newCourse')}
        </LinkButton>
      </div>

      {courses.loading ? (
        <Loading label={t('teach.loading')} />
      ) : courses.error ? (
        <ErrorState message={courses.error} onRetry={courses.reload} />
      ) : pool.length === 0 ? (
        <div className="mt-10">
          <EmptyState
            title={t('teach.empty.title')}
            body={t('teach.empty.body')}
            action={<LinkButton to="/teach/new">{t('teach.empty.cta')}</LinkButton>}
          />
        </div>
      ) : (
        <>
          <div className="mt-9 flex flex-wrap items-center gap-2">
            {pool.map((course) => (
              <button
                key={course.id}
                type="button"
                onClick={() => setSelected(course.id)}
                className={`rounded-full border px-4 py-2 text-[13px] transition-colors ${
                  course.id === activeId
                    ? 'border-brand-600 bg-brand-600 text-white'
                    : 'border-line bg-white text-ink-700 hover:border-ink-400/50'
                }`}
              >
                {course.title}
                {course.status === 'draft' ? (
                  <span className="ms-2 text-[11px] uppercase tracking-[0.08em] opacity-70">
                    {t('teach.draft')}
                  </span>
                ) : null}
              </button>
            ))}
            {activeId ? (
              <Link
                to={`/teach/${activeId}`}
                className="ms-1 text-[13px] font-medium text-brand-600 hover:text-brand-700"
              >
                {t('teach.edit')}{' '}
                <span className="inline-block rtl:rotate-180" aria-hidden="true">
                  →
                </span>
              </Link>
            ) : null}
          </div>

          {active ? (
            <>
              <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
                <StatCard label={t('teach.stat.enrolled')} value={roster.data?.length ?? 0} />
                <StatCard label={t('teach.stat.toGrade')} value={toGrade} tone={toGrade > 0 ? 'amber' : 'plain'} />
                <StatCard label={t('teach.stat.quizzes')} value={stats.data?.quizzes ?? 0} />
                <StatCard label={t('teach.stat.attempts')} value={stats.data?.attempts ?? 0} />
                <StatCard label={t('teach.stat.passRate')} value={`${passRate}%`} />
              </div>

              <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_320px]">
                <div>
                  <h2 className="text-[15px] font-semibold text-ink-950">{t('teach.roster')}</h2>
                  <div className="mt-3 overflow-hidden rounded-2xl border border-line bg-white shadow-card">
                    {roster.loading ? (
                      <p className="p-6 text-[13px] text-ink-400">{t('common.loading')}</p>
                    ) : (roster.data ?? []).length === 0 ? (
                      <p className="p-6 text-[13px] text-ink-500">{t('teach.roster.empty')}</p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-start text-[13.5px]">
                          <thead className="bg-canvas/70 text-[11.5px] uppercase tracking-[0.08em] text-ink-400">
                            <tr>
                              <th className="px-4 py-2.5 text-start font-medium">{t('teach.roster.student')}</th>
                              <th className="px-4 py-2.5 text-start font-medium">{t('teach.roster.lessons')}</th>
                              <th className="w-40 px-4 py-2.5 text-start font-medium">{t('teach.roster.progress')}</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-line">
                            {(roster.data ?? []).map((row) => (
                              <tr key={row.student.id}>
                                <td className="px-4 py-3">
                                  <span className="block font-medium text-ink-900">{row.student.name}</span>
                                  <span className="block text-[12px] text-ink-400">{row.student.email}</span>
                                </td>
                                <td className="px-4 py-3 tabular-nums text-ink-700">
                                  {row.completedLessonIds.length}/{active.lessonsCount}
                                </td>
                                <td className="px-4 py-3">
                                  <div className="flex items-center gap-3">
                                    <div className="w-24">
                                      <Progress value={row.progress} label={t('teach.roster.progress')} />
                                    </div>
                                    <span className="text-[12.5px] tabular-nums text-ink-500">
                                      {row.progress}%
                                    </span>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>

                <aside className="space-y-5">
                  <div className="rounded-2xl border border-line bg-white p-6 shadow-card">
                    <h2 className="text-[11.5px] font-semibold uppercase tracking-[0.1em] text-ink-400">
                      {t('teach.quizReport')}
                    </h2>
                    <p className="mt-3 text-3xl font-semibold tabular-nums text-ink-950">
                      {stats.data?.averagePercentage ?? 0}%
                    </p>
                    <p className="mt-1 text-[12.5px] leading-5 text-ink-400">{t('teach.quizReport.average')}</p>
                  </div>

                  <div className="rounded-2xl border border-line bg-white p-6 shadow-card">
                    <h2 className="text-[11.5px] font-semibold uppercase tracking-[0.1em] text-ink-400">
                      {t('teach.quizzes')}
                    </h2>
                    {quizzes.loading ? (
                      <p className="mt-3 text-[13px] text-ink-400">{t('common.loading')}</p>
                    ) : (quizzes.data ?? []).length === 0 ? (
                      <p className="mt-3 text-[13px] leading-6 text-ink-500">{t('teach.noQuiz')}</p>
                    ) : (
                      <ul className="mt-3 space-y-3">
                        {(quizzes.data ?? []).map((quiz) => (
                          <li key={quiz.id}>
                            <Link
                              to={`/quizzes/${quiz.id}`}
                              className="block rounded-xl border border-line px-4 py-3 transition-colors hover:border-brand-400 hover:bg-brand-50/40"
                            >
                              <span className="block text-[13.5px] font-medium text-ink-900">
                                {quiz.title}
                              </span>
                              <span className="mt-0.5 flex items-center gap-2 text-[12px] text-ink-400">
                                {tn('count.questions', quiz.questionsCount)}
                                <Badge tone="neutral">
                                  {t('teach.passAt', { score: quiz.passingScore })}
                                </Badge>
                              </span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </aside>
              </div>
            </>
          ) : null}
        </>
      )}
    </div>
  );
}
