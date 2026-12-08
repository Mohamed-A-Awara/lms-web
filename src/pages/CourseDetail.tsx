import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useAsync } from '@/lib/useAsync';
import { Badge } from '@/components/ui/Badge';
import { Button, buttonClass } from '@/components/ui/Button';
import { Progress } from '@/components/ui/Progress';
import { ErrorState, Loading } from '@/components/ui/States';

export function CourseDetail() {
  const { courseId = '' } = useParams();
  const { user, status } = useAuth();
  const course = useAsync(() => api.getCourse(courseId), [courseId]);
  const quizzes = useAsync(() => api.listCourseQuizzes(courseId), [courseId]);
  const enrollments = useAsync(
    () => (status === 'signed-in' ? api.myEnrollments() : Promise.resolve([])),
    [status],
  );

  const [openLesson, setOpenLesson] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const enrollment = useMemo(
    () => (enrollments.data ?? []).find((row) => row.course.id === courseId) ?? null,
    [enrollments.data, courseId],
  );

  const isOwner = Boolean(
    user && user.role !== 'student' && course.data && course.data.instructorName === user.name,
  );

  const completed = enrollment?.completedLessonIds ?? [];
  const total = course.data?.lessons?.length ?? 0;
  const progress = total === 0 ? 0 : Math.round((completed.length / total) * 100);

  async function handleEnroll() {
    setBusy(true);
    setNotice(null);
    try {
      await api.enroll(courseId);
      enrollments.reload();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Could not enroll');
    } finally {
      setBusy(false);
    }
  }

  async function handleToggle(lessonId: string) {
    setBusy(true);
    setNotice(null);
    try {
      await api.toggleLesson(courseId, lessonId);
      enrollments.reload();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Could not update progress');
    } finally {
      setBusy(false);
    }
  }

  if (course.loading) {
    return (
      <div className="shell">
        <Loading label="Loading the course" />
      </div>
    );
  }

  if (course.error || !course.data) {
    return (
      <div className="shell py-14">
        <ErrorState message={course.error ?? 'Course not found'} onRetry={course.reload} />
      </div>
    );
  }

  const data = course.data;

  return (
    <div className="shell py-12">
      <Link to="/courses" className="text-[13px] text-ink-400 hover:text-ink-700">
        ← All courses
      </Link>

      <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_320px]">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="brand">{data.lessonsCount} lessons</Badge>
            {enrollment ? <Badge tone="neutral">Enrolled</Badge> : null}
            {isOwner ? <Badge tone="amber">You teach this</Badge> : null}
          </div>

          <h1 className="mt-4 text-3xl font-semibold leading-tight sm:text-4xl">{data.title}</h1>
          <p className="mt-3 max-w-2xl text-[15px] leading-7 text-ink-500">{data.description}</p>
          <p className="mt-4 text-[13px] text-ink-400">Taught by {data.instructorName}</p>

          <div className="mt-10">
            <div className="flex items-baseline justify-between">
              <h2 className="text-[15px] font-semibold text-ink-950">Lessons</h2>
              {enrollment ? (
                <span className="text-[12.5px] text-ink-400">
                  {completed.length} of {total} done
                </span>
              ) : null}
            </div>

            <ol className="mt-4 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
              {(data.lessons ?? []).map((lesson, index) => {
                const isDone = completed.includes(lesson.id);
                const isOpen = openLesson === lesson.id;
                return (
                  <li key={lesson.id}>
                    <div className="flex items-start gap-4 p-4">
                      {enrollment && !isOwner ? (
                        <button
                          type="button"
                          aria-label={isDone ? `Mark ${lesson.title} as not done` : `Mark ${lesson.title} as done`}
                          onClick={() => void handleToggle(lesson.id)}
                          disabled={busy}
                          className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border transition-colors ${
                            isDone
                              ? 'border-brand-600 bg-brand-600 text-white'
                              : 'border-line bg-white text-transparent hover:border-brand-400'
                          }`}
                        >
                          <svg viewBox="0 0 20 20" className="h-3 w-3" fill="none" aria-hidden="true">
                            <path
                              d="M4 10.5 8 14.5 16 6"
                              stroke="currentColor"
                              strokeWidth="2.4"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </button>
                      ) : (
                        <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border border-line text-[10.5px] font-semibold text-ink-400">
                          {index + 1}
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => setOpenLesson(isOpen ? null : lesson.id)}
                        className="flex flex-1 items-center justify-between gap-3 text-left"
                        aria-expanded={isOpen}
                      >
                        <span
                          className={`text-[14.5px] font-medium ${
                            isDone ? 'text-ink-400 line-through decoration-ink-400/40' : 'text-ink-900'
                          }`}
                        >
                          {lesson.title}
                        </span>
                        <svg
                          viewBox="0 0 20 20"
                          className={`h-4 w-4 shrink-0 text-ink-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                          fill="none"
                          aria-hidden="true"
                        >
                          <path
                            d="M6 8l4 4 4-4"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </button>
                    </div>

                    {isOpen ? (
                      <div className="prose-body border-t border-line bg-canvas/60 px-4 py-5 sm:px-14">
                        {lesson.content.split('\n\n').map((paragraph) => (
                          <p key={paragraph.slice(0, 24)}>{paragraph}</p>
                        ))}
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ol>
          </div>
        </div>

        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-line bg-white p-6 shadow-card">
            {isOwner ? (
              <>
                <p className="text-[13px] text-ink-500">
                  You teach this course. Manage the roster and quiz reports from the teaching
                  dashboard.
                </p>
                <Link
                  to="/teach"
                  className="mt-4 inline-block text-[13.5px] font-medium text-brand-600 hover:text-brand-700"
                >
                  Open teaching dashboard →
                </Link>
              </>
            ) : enrollment ? (
              <>
                <div className="flex items-baseline justify-between">
                  <span className="text-[13px] font-medium text-ink-700">Your progress</span>
                  <span className="text-[13px] font-semibold tabular-nums text-ink-950">
                    {progress}%
                  </span>
                </div>
                <div className="mt-3">
                  <Progress value={progress} label="Course progress" />
                </div>
                <p className="mt-4 text-[12.5px] leading-6 text-ink-400">
                  {progress === 100
                    ? 'Every lesson is done. The quiz is next.'
                    : 'Tick a lesson as you finish it. Your progress is saved.'}
                </p>
              </>
            ) : (
              <>
                <p className="text-[13.5px] leading-6 text-ink-500">
                  Enroll to track your progress through the lessons and take the quiz.
                </p>
                {status === 'signed-in' ? (
                  <Button className="mt-4 w-full" onClick={() => void handleEnroll()} disabled={busy}>
                    {busy ? 'Enrolling…' : 'Enroll in this course'}
                  </Button>
                ) : (
                  <Link to="/login" className={buttonClass('primary', 'md', 'mt-4 w-full')}>
                    Sign in to enroll
                  </Link>
                )}
              </>
            )}
            {notice ? <p className="mt-3 text-[12.5px] text-red-600">{notice}</p> : null}
          </div>

          <div className="rounded-2xl border border-line bg-white p-6 shadow-card">
            <h2 className="text-[13px] font-semibold uppercase tracking-[0.1em] text-ink-400">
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
                      <span className="mt-0.5 block text-[12px] text-ink-400">
                        {quiz.questionsCount} questions · pass at {quiz.passingScore}%
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
