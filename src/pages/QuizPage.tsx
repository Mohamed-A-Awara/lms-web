import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { useAsync } from '@/lib/useAsync';
import type { Attempt, Question, Quiz, QuizAttempt } from '@/lib/types';
import { Badge } from '@/components/ui/Badge';
import { Button, LinkButton } from '@/components/ui/Button';
import { ErrorState, Loading, Spinner } from '@/components/ui/States';

type Phase = 'intro' | 'taking' | 'result';

/** mm:ss, with the minutes uncapped so a long quiz never shows 00:00 early. */
function clock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function QuizPage() {
  const { quizId = '' } = useParams();
  const { user, status } = useAuth();
  const { t, tn } = useI18n();

  const quiz = useAsync(() => api.getQuiz(quizId), [quizId]);
  const signedIn = status === 'signed-in';
  const isStaff = Boolean(user && user.role !== 'student');

  const attempts = useAsync(
    () =>
      signedIn
        ? isStaff
          ? api.quizAttempts(quizId)
          : api.myAttempts(quizId)
        : Promise.resolve([] as Attempt[]),
    [signedIn, quizId, isStaff],
  );
  const reloadAttempts = attempts.reload;

  const [phase, setPhase] = useState<Phase>('intro');
  const [attempt, setAttempt] = useState<QuizAttempt | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [current, setCurrent] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const [confirming, setConfirming] = useState(false);
  const [result, setResult] = useState<Attempt | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  /* The timer callback fires outside React's render, so it reads the newest
     answers from a ref rather than a stale closure. */
  const answersRef = useRef<Record<string, number>>({});
  answersRef.current = answers;
  const autoSubmitted = useRef(false);

  const data = quiz.data;

  const optionLabel = useCallback(
    (question: Question, index: number): string =>
      question.type === 'true_false'
        ? t(index === 0 ? 'quiz.true' : 'quiz.false')
        : (question.options[index] ?? ''),
    [t],
  );

  const submit = useCallback(
    async (auto: boolean) => {
      if (!attempt) return;
      setBusy(true);
      setConfirming(false);
      setError(null);
      try {
        const payload = Object.entries(answersRef.current).map(([questionId, selectedIndex]) => ({
          questionId,
          selectedIndex,
        }));
        const graded = await api.submitAttempt(quizId, attempt.id, payload);
        setResult(graded);
        setAttempt(null);
        setPhase('result');
        setNotice(auto || graded.expired ? t('quiz.timeUp') : null);
        reloadAttempts();
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : t('quiz.error.submit'));
        setPhase('intro');
        setAttempt(null);
      } finally {
        setBusy(false);
      }
    },
    [attempt, quizId, reloadAttempts, t],
  );

  /* One interval owns the countdown and the expiry. The server has the same
     deadline, so a clock that stops here only costs the automatic submit. */
  useEffect(() => {
    if (phase !== 'taking' || !attempt) return;
    const deadline = new Date(attempt.expiresAt).getTime();
    const tick = () => {
      const left = deadline - Date.now();
      setRemaining(Math.max(0, left));
      if (left <= 0 && !autoSubmitted.current) {
        autoSubmitted.current = true;
        void submit(true);
      }
    };
    tick();
    const id = window.setInterval(tick, 500);
    return () => window.clearInterval(id);
  }, [phase, attempt, submit]);

  async function start() {
    setBusy(true);
    setError(null);
    setNotice(null);
    setResult(null);
    autoSubmitted.current = false;
    try {
      const opened = await api.startAttempt(quizId);
      const restored: Record<string, number> = {};
      for (const answer of opened.answers) restored[answer.questionId] = answer.selectedIndex;
      setAttempt(opened);
      setAnswers(restored);
      setCurrent(0);
      setRemaining(Math.max(0, new Date(opened.expiresAt).getTime() - Date.now()));
      setPhase('taking');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t('quiz.error.start'));
    } finally {
      setBusy(false);
    }
  }

  if (quiz.loading) {
    return (
      <div className="shell">
        <Loading label={t('quiz.loading')} />
      </div>
    );
  }

  if (quiz.error || !data) {
    return (
      <div className="shell py-14">
        <ErrorState message={quiz.error ?? t('quiz.error.notFound')} onRetry={quiz.reload} />
      </div>
    );
  }

  const answeredCount = Object.keys(answers).length;
  const timed = data.timeLimitMinutes > 0;
  const best = (attempts.data ?? []).reduce<Attempt | null>(
    (top, item) => (top === null || item.percentage > top.percentage ? item : top),
    null,
  );

  return (
    <div className="shell max-w-3xl py-10 sm:py-12">
      <Link
        to={`/courses/${data.courseId}`}
        className="text-[13px] text-ink-400 hover:text-ink-700"
      >
        <span className="inline-block rtl:rotate-180" aria-hidden="true">
          ←
        </span>{' '}
        {t('quiz.back')}
      </Link>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <Badge tone="brand">{tn('count.questions', data.questions.length)}</Badge>
        <Badge tone="neutral">{t('quiz.passAt', { score: data.passingScore })}</Badge>
        <Badge tone="neutral">
          {timed ? t('quiz.minutes', { minutes: data.timeLimitMinutes }) : t('quiz.untimed')}
        </Badge>
      </div>
      <h1 dir="auto" className="mt-3 text-2xl font-semibold leading-tight sm:text-3xl">
        {data.title}
      </h1>
      {data.description ? (
        <p dir="auto" className="mt-2 text-[14px] leading-7 text-ink-500">
          {data.description}
        </p>
      ) : null}

      {error ? (
        <p className="mt-4 rounded-xl border border-red-100 bg-red-50/70 px-4 py-3 text-[13px] text-red-700">
          {error}
        </p>
      ) : null}

      {phase === 'intro' ? (
        <IntroPanel
          quiz={data}
          timed={timed}
          best={best}
          signedIn={signedIn}
          isStaff={isStaff}
          busy={busy}
          onStart={() => void start()}
        />
      ) : null}

      {phase === 'taking' && attempt ? (
        <section className="mt-8">
          <div className="sticky top-16 z-10 -mx-1 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white/95 px-4 py-3 shadow-card backdrop-blur">
            <div className="flex items-center gap-2">
              <span className="text-[12px] font-medium uppercase tracking-[0.08em] text-ink-400">
                {t('quiz.timeLeft')}
              </span>
              <span
                dir="ltr"
                className={`text-[15px] font-semibold tabular-nums ${
                  timed && remaining <= 60_000 ? 'text-red-600' : 'text-ink-950'
                }`}
              >
                {timed ? clock(remaining) : '—'}
              </span>
            </div>
            <span className="text-[12.5px] text-ink-500">
              {t('quiz.answeredOf', { answered: answeredCount, total: data.questions.length })}
            </span>
          </div>

          <nav aria-label={t('quiz.navigator')} className="mt-5">
            <ol className="flex flex-wrap gap-2">
              {data.questions.map((question, index) => {
                const answered = answers[question.id] !== undefined;
                const active = index === current;
                return (
                  <li key={question.id}>
                    <button
                      type="button"
                      onClick={() => setCurrent(index)}
                      aria-current={active ? 'true' : undefined}
                      aria-label={t('quiz.questionOf', {
                        current: index + 1,
                        total: data.questions.length,
                      })}
                      className={`grid h-9 w-9 place-items-center rounded-xl border text-[13px] font-medium tabular-nums transition-colors ${
                        active
                          ? 'border-ink-950 bg-ink-950 text-white'
                          : answered
                            ? 'border-brand-200 bg-brand-50 text-brand-700'
                            : 'border-line bg-white text-ink-500 hover:border-ink-400/50'
                      }`}
                    >
                      {index + 1}
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>

          <QuestionCard
            question={data.questions[current]}
            index={current}
            total={data.questions.length}
            selected={answers[data.questions[current].id]}
            optionLabel={optionLabel}
            onSelect={(optionIndex) =>
              setAnswers((previous) => ({
                ...previous,
                [data.questions[current].id]: optionIndex,
              }))
            }
          />

          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
            <Button
              variant="secondary"
              onClick={() => setCurrent((value) => Math.max(0, value - 1))}
              disabled={current === 0}
              className="w-full sm:w-auto"
            >
              {t('quiz.prev')}
            </Button>
            {current < data.questions.length - 1 ? (
              <Button
                onClick={() => setCurrent((value) => Math.min(data.questions.length - 1, value + 1))}
                className="w-full sm:w-auto"
              >
                {t('quiz.next')}
              </Button>
            ) : (
              <Button
                onClick={() => setConfirming(true)}
                disabled={busy}
                className="w-full sm:w-auto"
              >
                {busy ? <Spinner /> : null}
                {t('quiz.review')}
              </Button>
            )}
          </div>
          {current < data.questions.length - 1 ? (
            <div className="mt-3 text-center sm:text-end">
              <button
                type="button"
                onClick={() => setConfirming(true)}
                disabled={busy}
                className="text-[13px] font-medium text-brand-600 hover:text-brand-700 disabled:opacity-50"
              >
                {t('quiz.review')}
              </button>
            </div>
          ) : null}
        </section>
      ) : null}

      {phase === 'result' && result ? (
        <ResultPanel
          quiz={data}
          result={result}
          notice={notice}
          optionLabel={optionLabel}
          onRetake={() => void start()}
          busy={busy}
        />
      ) : null}

      {confirming && attempt ? (
        <ConfirmDialog
          answered={answeredCount}
          total={data.questions.length}
          busy={busy}
          onCancel={() => setConfirming(false)}
          onConfirm={() => void submit(false)}
        />
      ) : null}

      {isStaff && data.questions.length > 0 ? (
        <p className="mt-8 rounded-xl border border-line bg-canvas/60 px-4 py-3 text-[12.5px] text-ink-500">
          {t('quiz.staffNote')}
        </p>
      ) : null}

      {phase !== 'taking' && (attempts.data ?? []).length > 0 ? (
        <AttemptsTable attempts={attempts.data ?? []} isStaff={isStaff} />
      ) : null}
    </div>
  );
}

function IntroPanel({
  quiz,
  timed,
  best,
  signedIn,
  isStaff,
  busy,
  onStart,
}: {
  quiz: Quiz;
  timed: boolean;
  best: Attempt | null;
  signedIn: boolean;
  isStaff: boolean;
  busy: boolean;
  onStart(): void;
}) {
  const { t } = useI18n();

  if (!signedIn) {
    return (
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-brand-100 bg-brand-50/60 p-5">
        <p className="text-[13px] text-brand-700">{t('quiz.signInBody')}</p>
        <LinkButton to="/login" size="sm">
          {t('quiz.signIn')}
        </LinkButton>
      </div>
    );
  }

  return (
    <>
      <div className="mt-6 rounded-2xl border border-line bg-white p-5 shadow-card sm:p-6">
        <p className="text-[14px] leading-7 text-ink-600">
          {timed ? t('quiz.intro') : t('quiz.introUntimed')}
        </p>
        {best ? (
          <p className="mt-3 text-[13px] text-ink-500">
            {t('courseQuiz.best', { score: best.percentage })}
            {best.passed ? (
              <span className="ms-2">
                <Badge tone="brand">{t('courseQuiz.passed')}</Badge>
              </span>
            ) : null}
          </p>
        ) : null}
        {!isStaff ? (
          <Button onClick={onStart} disabled={busy} className="mt-5 w-full sm:w-auto">
            {busy ? <Spinner /> : null}
            {busy ? t('quiz.starting') : t('quiz.start')}
          </Button>
        ) : null}
      </div>

      {isStaff ? (
        <ol className="mt-8 space-y-4">
          {quiz.questions.map((question, index) => (
            <li
              key={question.id}
              className="rounded-2xl border border-line bg-white p-5 shadow-card sm:p-6"
            >
              <p className="text-[11.5px] font-semibold uppercase tracking-[0.1em] text-ink-400">
                {t('quiz.questionOf', { current: index + 1, total: quiz.questions.length })}
              </p>
              <p dir="auto" className="mt-2 text-[15px] font-medium leading-6 text-ink-950">
                {question.prompt}
              </p>
              <ul className="mt-3 space-y-2">
                {question.options.map((option, optionIndex) => {
                  const correct = question.correctIndex === optionIndex;
                  return (
                    <li
                      key={`${question.id}-${optionIndex}`}
                      className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-2.5 text-[13.5px] ${
                        correct
                          ? 'border-brand-200 bg-brand-50/60 text-ink-950'
                          : 'border-line text-ink-600'
                      }`}
                    >
                      <span dir="auto">
                        {question.type === 'true_false'
                          ? t(optionIndex === 0 ? 'quiz.true' : 'quiz.false')
                          : option}
                      </span>
                      {correct ? <Badge tone="brand">{t('quiz.correct')}</Badge> : null}
                    </li>
                  );
                })}
              </ul>
            </li>
          ))}
        </ol>
      ) : null}
    </>
  );
}

function QuestionCard({
  question,
  index,
  total,
  selected,
  optionLabel,
  onSelect,
}: {
  question: Question;
  index: number;
  total: number;
  selected: number | undefined;
  optionLabel(question: Question, index: number): string;
  onSelect(optionIndex: number): void;
}) {
  const { t } = useI18n();
  return (
    <div className="mt-5 rounded-2xl border border-line bg-white p-5 shadow-card sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <span className="text-[11.5px] font-semibold uppercase tracking-[0.1em] text-ink-400">
          {t('quiz.questionOf', { current: index + 1, total })}
        </span>
        <Badge tone="neutral">
          {question.type === 'true_false' ? t('teachCourse.type.tf') : t('teachCourse.type.mc')}
        </Badge>
      </div>
      <p dir="auto" className="mt-3 text-[15.5px] font-medium leading-7 text-ink-950">
        {question.prompt}
      </p>

      <div className="mt-4 space-y-2">
        {question.options.map((_, optionIndex) => {
          const active = selected === optionIndex;
          return (
            <label
              key={`${question.id}-${optionIndex}`}
              className={`flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3 text-[13.5px] transition-colors ${
                active
                  ? 'border-brand-600 bg-brand-50/60 text-ink-950'
                  : 'border-line text-ink-700 hover:border-ink-400/50'
              }`}
            >
              <input
                type="radio"
                name={question.id}
                className="sr-only"
                checked={active}
                onChange={() => onSelect(optionIndex)}
              />
              <span
                className={`mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full border ${
                  active ? 'border-brand-600 bg-brand-600' : 'border-line bg-white'
                }`}
                aria-hidden="true"
              >
                {active ? <span className="h-1.5 w-1.5 rounded-full bg-white" /> : null}
              </span>
              <span dir="auto">{optionLabel(question, optionIndex)}</span>
            </label>
          );
        })}
      </div>
    </div>
  );
}

function ResultPanel({
  quiz,
  result,
  notice,
  optionLabel,
  onRetake,
  busy,
}: {
  quiz: Quiz;
  result: Attempt;
  notice: string | null;
  optionLabel(question: Question, index: number): string;
  onRetake(): void;
  busy: boolean;
}) {
  const { t } = useI18n();
  const byId = useMemo(
    () => new Map(quiz.questions.map((question) => [question.id, question])),
    [quiz.questions],
  );
  const review = result.review ?? [];
  const wrong = review.filter((line) => !line.correct).length;

  return (
    <section className="mt-8">
      {notice ? (
        <p className="mb-4 rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-[13px] text-amber-500">
          {notice}
        </p>
      ) : null}

      <div
        className={`rounded-2xl border p-6 ${
          result.passed ? 'border-brand-200 bg-brand-50/70' : 'border-amber-400/30 bg-amber-400/10'
        }`}
      >
        <p className="text-[11.5px] font-semibold uppercase tracking-[0.1em] text-ink-500">
          {t('quiz.result.eyebrow')}
        </p>
        <div className="mt-2 flex flex-wrap items-baseline gap-3">
          <p className="text-4xl font-semibold tabular-nums text-ink-950">{result.percentage}%</p>
          <Badge tone={result.passed ? 'brand' : 'amber'}>
            {result.passed ? t('quiz.passed') : t('quiz.notPassed')}
          </Badge>
        </div>
        <p className="mt-1 text-[13.5px] text-ink-600">
          {t('quiz.result.points', { score: result.score, total: result.totalPoints })}
        </p>
        <p className="mt-3 text-[14px] leading-7 text-ink-700">
          {result.passed
            ? t('quiz.result.passedTitle') + ' ' + t('quiz.result.passedBody')
            : t('quiz.result.failedTitle') + ' ' + t('quiz.result.failedBody', { score: quiz.passingScore })}
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={onRetake} disabled={busy}>
            {t('quiz.result.retake')}
          </Button>
          <LinkButton to={`/courses/${quiz.courseId}`} variant="ghost" size="sm">
            {t('quiz.result.back')}
          </LinkButton>
        </div>
      </div>

      <h2 className="mt-10 text-[12px] font-semibold uppercase tracking-[0.1em] text-ink-400">
        {t('quiz.result.review')}
        {wrong > 0 ? ` · ${t('quiz.wrong')} ${wrong}` : null}
      </h2>

      <ol className="mt-3 space-y-3">
        {review.map((line, index) => {
          const question = byId.get(line.questionId);
          if (!question) return null;
          return (
            <li
              key={line.questionId}
              className={`rounded-2xl border p-5 ${
                line.correct ? 'border-line bg-white' : 'border-red-100 bg-red-50/40'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <span className="text-[11.5px] font-semibold tabular-nums text-ink-400">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <Badge tone={line.correct ? 'brand' : 'danger'}>
                  {line.correct ? t('quiz.correct') : t('quiz.wrong')}
                </Badge>
              </div>
              <p dir="auto" className="mt-1.5 text-[14.5px] font-medium leading-6 text-ink-950">
                {question.prompt}
              </p>

              <dl className="mt-3 space-y-1.5 text-[13px]">
                <div className="flex flex-wrap gap-x-2">
                  <dt className="text-ink-400">{t('quiz.result.yourAnswer')}:</dt>
                  <dd dir="auto" className={line.correct ? 'text-ink-700' : 'text-red-700'}>
                    {line.selectedIndex === null
                      ? t('quiz.result.notAnswered')
                      : optionLabel(question, line.selectedIndex)}
                  </dd>
                </div>
                {line.correct ? null : (
                  <div className="flex flex-wrap gap-x-2">
                    <dt className="text-ink-400">{t('quiz.result.correctAnswer')}:</dt>
                    <dd dir="auto" className="text-brand-700">
                      {optionLabel(question, line.correctIndex)}
                    </dd>
                  </div>
                )}
              </dl>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function ConfirmDialog({
  answered,
  total,
  busy,
  onCancel,
  onConfirm,
}: {
  answered: number;
  total: number;
  busy: boolean;
  onCancel(): void;
  onConfirm(): void;
}) {
  const { t } = useI18n();
  const unanswered = total - answered;

  return (
    <div className="fixed inset-0 z-40 grid place-items-center bg-ink-950/40 px-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="quiz-confirm-title"
        className="w-full max-w-sm rounded-2xl border border-line bg-white p-6 shadow-card"
      >
        <h2 id="quiz-confirm-title" className="text-[16px] font-semibold text-ink-950">
          {t('quiz.confirm.title')}
        </h2>
        <p className="mt-2 text-[13.5px] leading-6 text-ink-600">
          {t('quiz.confirm.body', { answered, total })}
        </p>
        {unanswered > 0 ? (
          <p className="mt-2 text-[13px] font-medium text-amber-500">
            {t('quiz.confirm.left', { count: unanswered })}
          </p>
        ) : null}
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onCancel} disabled={busy} className="w-full sm:w-auto">
            {t('quiz.confirm.cancel')}
          </Button>
          <Button onClick={onConfirm} disabled={busy} className="w-full sm:w-auto">
            {busy ? <Spinner /> : null}
            {busy ? t('quiz.grading') : t('quiz.confirm.submit')}
          </Button>
        </div>
      </div>
    </div>
  );
}

function AttemptsTable({ attempts, isStaff }: { attempts: Attempt[]; isStaff: boolean }) {
  const { t, dateTime } = useI18n();
  return (
    <div className="mt-12">
      <h2 className="text-[12px] font-semibold uppercase tracking-[0.1em] text-ink-400">
        {isStaff ? t('quiz.everyAttempt') : t('quiz.yourAttempts')}
      </h2>
      <div className="mt-3 overflow-hidden rounded-2xl border border-line bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-start text-[13.5px]">
            <thead className="bg-canvas/70 text-[11.5px] uppercase tracking-[0.08em] text-ink-400">
              <tr>
                {isStaff ? (
                  <th className="px-4 py-2.5 text-start font-medium">{t('quiz.col.student')}</th>
                ) : null}
                <th className="px-4 py-2.5 text-start font-medium">{t('quiz.col.score')}</th>
                <th className="px-4 py-2.5 text-start font-medium">{t('quiz.col.result')}</th>
                <th className="px-4 py-2.5 text-start font-medium">{t('quiz.col.when')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {attempts.map((attempt) => (
                <tr key={attempt.id}>
                  {isStaff ? (
                    <td className="px-4 py-3 text-ink-900">{attempt.student?.name ?? '—'}</td>
                  ) : null}
                  <td className="px-4 py-3 tabular-nums text-ink-700">
                    {attempt.score}/{attempt.totalPoints} · {attempt.percentage}%
                  </td>
                  <td className="px-4 py-3">
                    {attempt.passed ? (
                      <Badge tone="brand">{t('quiz.passedBadge')}</Badge>
                    ) : (
                      <Badge tone="danger">{t('quiz.failedBadge')}</Badge>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-ink-400">
                    {dateTime(attempt.submittedAt ?? attempt.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
