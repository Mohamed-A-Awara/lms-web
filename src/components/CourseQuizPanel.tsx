import { Link } from 'react-router-dom';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { useAsync } from '@/lib/useAsync';
import type { Attempt, QuizSummary } from '@/lib/types';
import { Badge } from '@/components/ui/Badge';
import { LinkButton } from '@/components/ui/Button';

/**
 * The quiz card on a course page: what the quiz asks of you, the best attempt
 * so far, and the way in. The attempt history is here because that is where a
 * student looks after a result, not on the quiz screen they just left.
 */
export function CourseQuizPanel({ courseId, enrolled }: { courseId: string; enrolled: boolean }) {
  const { t } = useI18n();
  const quizzes = useAsync(() => api.listCourseQuizzes(courseId), [courseId]);

  return (
    <div className="rounded-2xl border border-line bg-white p-6 shadow-card">
      <h2 className="text-[12px] font-semibold uppercase tracking-[0.1em] text-ink-400">
        {t('course.quizzes')}
      </h2>

      {quizzes.loading ? (
        <p className="mt-3 text-[13px] text-ink-400">{t('common.loading')}</p>
      ) : quizzes.error ? (
        <p className="mt-3 text-[13px] text-ink-500">{quizzes.error}</p>
      ) : (quizzes.data ?? []).length === 0 ? (
        <p className="mt-3 text-[13px] leading-6 text-ink-500">{t('course.noQuiz')}</p>
      ) : (
        <ul className="mt-3 space-y-4">
          {(quizzes.data ?? []).map((quiz) => (
            <li key={quiz.id}>
              <QuizCard quiz={quiz} enrolled={enrolled} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function QuizCard({ quiz, enrolled }: { quiz: QuizSummary; enrolled: boolean }) {
  const { t, tn, dateTime } = useI18n();
  const { user, status } = useAuth();
  const signedIn = status === 'signed-in';
  const isStaff = Boolean(user && user.role !== 'student');

  const attempts = useAsync(
    () =>
      signedIn && !isStaff ? api.myAttempts(quiz.id) : Promise.resolve([] as Attempt[]),
    [signedIn, isStaff, quiz.id],
  );

  const mine = attempts.data ?? [];
  const best = mine.reduce<Attempt | null>(
    (top, item) => (top === null || item.percentage > top.percentage ? item : top),
    null,
  );
  const passed = mine.some((item) => item.passed);

  const cta = !signedIn
    ? t('quiz.signIn')
    : isStaff
      ? t('courseQuiz.open')
      : best
        ? t('courseQuiz.retake')
        : t('courseQuiz.take');

  return (
    <div className="rounded-xl border border-line px-4 py-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p dir="auto" className="text-[14px] font-medium text-ink-950">
          {quiz.title}
        </p>
        {passed ? <Badge tone="brand">{t('courseQuiz.passed')}</Badge> : null}
      </div>

      <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-ink-400">
        <span>{tn('count.questions', quiz.questionsCount)}</span>
        <span aria-hidden="true">·</span>
        <span>{t('courseQuiz.passMark', { score: quiz.passingScore })}</span>
        <span aria-hidden="true">·</span>
        <span>
          {quiz.timeLimitMinutes > 0
            ? t('courseQuiz.timeLimit', { minutes: quiz.timeLimitMinutes })
            : t('courseQuiz.untimed')}
        </span>
      </p>

      {best ? (
        <p className="mt-2 text-[12.5px] text-ink-600">
          {t('courseQuiz.best', { score: best.percentage })}
        </p>
      ) : null}

      <div className="mt-3">
        <LinkButton
          to={signedIn ? `/quizzes/${quiz.id}` : '/login'}
          variant={best ? 'secondary' : 'primary'}
          size="sm"
          className="w-full"
        >
          {cta}
        </LinkButton>
      </div>

      {enrolled && mine.length > 0 ? (
        <div className="mt-4 border-t border-line pt-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-400">
            {t('courseQuiz.attempts')}
          </p>
          <ul className="mt-2 space-y-1.5">
            {mine.slice(0, 4).map((attempt) => (
              <li
                key={attempt.id}
                className="flex items-center justify-between gap-2 text-[12.5px] text-ink-600"
              >
                <span className="tabular-nums">{attempt.percentage}%</span>
                <span className="flex items-center gap-2">
                  <Badge tone={attempt.passed ? 'brand' : 'danger'}>
                    {attempt.passed ? t('quiz.passedBadge') : t('quiz.failedBadge')}
                  </Badge>
                  <span className="text-ink-400">
                    {dateTime(attempt.submittedAt ?? attempt.createdAt)}
                  </span>
                </span>
              </li>
            ))}
          </ul>
          {mine.length > 4 ? (
            <Link
              to={`/quizzes/${quiz.id}`}
              className="mt-2 inline-block text-[12.5px] font-medium text-brand-600 hover:text-brand-700"
            >
              {t('quiz.yourAttempts')}
            </Link>
          ) : null}
        </div>
      ) : null}

      {!enrolled && !isStaff ? (
        <p className="mt-2 text-[12px] leading-5 text-ink-400">{t('courseQuiz.locked')}</p>
      ) : null}
    </div>
  );
}
