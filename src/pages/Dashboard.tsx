import { Link } from 'react-router-dom';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useAsync } from '@/lib/useAsync';
import { LinkButton } from '@/components/ui/Button';
import { Progress } from '@/components/ui/Progress';
import { EmptyState, ErrorState, Loading } from '@/components/ui/States';

export function Dashboard() {
  const { user } = useAuth();
  const enrollments = useAsync(() => api.myEnrollments(), []);

  const rows = enrollments.data ?? [];
  const lessonsDone = rows.reduce((sum, row) => sum + row.completedLessonIds.length, 0);
  const averageProgress =
    rows.length === 0 ? 0 : Math.round(rows.reduce((sum, row) => sum + row.progress, 0) / rows.length);
  const finished = rows.filter((row) => row.progress === 100).length;

  return (
    <div className="shell py-14">
      <p className="eyebrow">My learning</p>
      <h1 className="mt-3 text-3xl font-semibold">
        {user ? `${user.name.split(' ')[0]}, here is where you stand.` : 'Your courses'}
      </h1>

      <dl className="mt-8 grid gap-4 sm:grid-cols-3">
        {[
          ['Courses', rows.length],
          ['Lessons done', lessonsDone],
          ['Finished', finished],
        ].map(([label, value]) => (
          <div key={String(label)} className="rounded-2xl border border-line bg-white p-5 shadow-card">
            <dt className="text-[12px] uppercase tracking-[0.1em] text-ink-400">{label}</dt>
            <dd className="mt-1.5 text-2xl font-semibold tabular-nums text-ink-950">{value}</dd>
          </div>
        ))}
      </dl>

      {rows.length > 0 ? (
        <div className="mt-4 rounded-2xl border border-line bg-white p-5 shadow-card">
          <div className="flex items-baseline justify-between">
            <span className="text-[12px] uppercase tracking-[0.1em] text-ink-400">Average progress</span>
            <span className="text-[13px] font-semibold tabular-nums text-ink-950">
              {averageProgress}%
            </span>
          </div>
          <div className="mt-3">
            <Progress value={averageProgress} label="Average progress" />
          </div>
        </div>
      ) : null}

      <div className="mt-12">
        {enrollments.loading ? (
          <Loading label="Loading your courses" />
        ) : enrollments.error ? (
          <ErrorState message={enrollments.error} onRetry={enrollments.reload} />
        ) : rows.length === 0 ? (
          <EmptyState
            title="You have not enrolled in anything yet"
            body="Pick a course from the catalog and it will show up here with your progress."
            action={<LinkButton to="/courses">Browse courses</LinkButton>}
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
                      <h2 className="text-[15px] font-semibold text-ink-950 group-hover:text-brand-700">
                        {row.course.title}
                      </h2>
                      <p className="mt-1 text-[12.5px] text-ink-400">
                        {row.course.instructorName} · {row.course.lessonsCount} lessons
                      </p>
                    </div>
                    <span className="text-[13px] font-semibold tabular-nums text-ink-950">
                      {row.progress}%
                    </span>
                  </div>
                  <div className="mt-4">
                    <Progress value={row.progress} label={`${row.course.title} progress`} />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      {user && user.role !== 'student' ? (
        <div className="mt-12 rounded-2xl border border-brand-100 bg-brand-50/60 p-6">
          <h2 className="text-[15px] font-semibold text-brand-900">You also teach here.</h2>
          <p className="mt-1.5 max-w-lg text-[13.5px] leading-6 text-brand-700/80">
            The teaching dashboard has the roster for each of your courses and the quiz report for
            the ones with a quiz.
          </p>
          <LinkButton to="/teach" size="sm" className="mt-4">
            Open teaching dashboard
          </LinkButton>
        </div>
      ) : null}
    </div>
  );
}
