import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useAsync } from '@/lib/useAsync';
import { Badge } from '@/components/ui/Badge';
import { Progress } from '@/components/ui/Progress';
import { LinkButton } from '@/components/ui/Button';
import { EmptyState, ErrorState, Loading } from '@/components/ui/States';

export function Teach() {
  const { user } = useAuth();
  const courses = useAsync(() => api.listMyCourses(), []);
  const [selected, setSelected] = useState<string | null>(null);

  const own = (courses.data ?? []).filter((course) => course.instructorName === user?.name);
  const pool = [...(own.length > 0 ? own : (courses.data ?? []))].sort(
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

  const active = pool.find((course) => course.id === activeId) ?? null;
  const passRate =
    stats.data && stats.data.attempts > 0
      ? Math.round((stats.data.passed / stats.data.attempts) * 100)
      : 0;

  return (
    <div className="shell py-14">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="eyebrow">Teaching</p>
          <h1 className="mt-3 text-3xl font-semibold">How your courses are going</h1>
          <p className="mt-2 max-w-xl text-[14.5px] leading-7 text-ink-500">
            The roster shows how far each student got. The quiz report shows what the group actually
            understood.
          </p>
        </div>
        <LinkButton to="/teach/new" size="sm" className="shrink-0">
          New course
        </LinkButton>
      </div>

      {courses.loading ? (
        <Loading label="Loading your courses" />
      ) : courses.error ? (
        <ErrorState message={courses.error} onRetry={courses.reload} />
      ) : pool.length === 0 ? (
        <div className="mt-10">
          <EmptyState
            title="No courses yet"
            body="Create one, add a few lessons, and publish it when it is ready."
            action={<LinkButton to="/teach/new">Create a course</LinkButton>}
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
                  <span className="ml-2 text-[11px] uppercase tracking-[0.08em] opacity-70">draft</span>
                ) : null}
              </button>
            ))}
            {activeId ? (
              <Link
                to={`/teach/${activeId}`}
                className="ml-1 text-[13px] font-medium text-brand-600 hover:text-brand-700"
              >
                Edit course →
              </Link>
            ) : null}
          </div>

          {active ? (
            <>
              <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  ['Enrolled', roster.data?.length ?? 0],
                  ['Quizzes', stats.data?.quizzes ?? 0],
                  ['Attempts', stats.data?.attempts ?? 0],
                  ['Pass rate', `${passRate}%`],
                ].map(([label, value]) => (
                  <div key={String(label)} className="rounded-2xl border border-line bg-white p-5 shadow-card">
                    <p className="text-[12px] uppercase tracking-[0.1em] text-ink-400">{label}</p>
                    <p className="mt-1.5 text-2xl font-semibold tabular-nums text-ink-950">{value}</p>
                  </div>
                ))}
              </div>

              <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_320px]">
                <div>
                  <h2 className="text-[15px] font-semibold text-ink-950">Roster</h2>
                  <div className="mt-3 overflow-hidden rounded-2xl border border-line bg-white">
                    {roster.loading ? (
                      <p className="p-6 text-[13px] text-ink-400">Loading…</p>
                    ) : (roster.data ?? []).length === 0 ? (
                      <p className="p-6 text-[13px] text-ink-500">Nobody has enrolled yet.</p>
                    ) : (
                      <table className="w-full text-left text-[13.5px]">
                        <thead className="bg-canvas/70 text-[11.5px] uppercase tracking-[0.08em] text-ink-400">
                          <tr>
                            <th className="px-4 py-2.5 font-medium">Student</th>
                            <th className="px-4 py-2.5 font-medium">Lessons</th>
                            <th className="w-40 px-4 py-2.5 font-medium">Progress</th>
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
                                    <Progress value={row.progress} label="Student progress" />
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
                    )}
                  </div>
                </div>

                <aside className="space-y-5">
                  <div className="rounded-2xl border border-line bg-white p-6 shadow-card">
                    <h2 className="text-[12px] font-semibold uppercase tracking-[0.1em] text-ink-400">
                      Quiz report
                    </h2>
                    <p className="mt-3 text-3xl font-semibold tabular-nums text-ink-950">
                      {stats.data?.averagePercentage ?? 0}%
                    </p>
                    <p className="mt-1 text-[12.5px] text-ink-400">average score across attempts</p>
                  </div>

                  <div className="rounded-2xl border border-line bg-white p-6 shadow-card">
                    <h2 className="text-[12px] font-semibold uppercase tracking-[0.1em] text-ink-400">
                      Quizzes
                    </h2>
                    {quizzes.loading ? (
                      <p className="mt-3 text-[13px] text-ink-400">Loading…</p>
                    ) : (quizzes.data ?? []).length === 0 ? (
                      <p className="mt-3 text-[13px] leading-6 text-ink-500">
                        No quiz on this course yet.
                      </p>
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
                                {quiz.questionsCount} questions
                                <Badge tone="neutral">pass {quiz.passingScore}%</Badge>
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
