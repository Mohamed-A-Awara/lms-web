import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useAsync } from '@/lib/useAsync';
import type { Attempt } from '@/lib/types';
import { Badge } from '@/components/ui/Badge';
import { Button, LinkButton } from '@/components/ui/Button';
import { ErrorState, Loading } from '@/components/ui/States';

const dateFormat = new Intl.DateTimeFormat('en', {
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

export function QuizPage() {
  const { quizId = '' } = useParams();
  const { user, status } = useAuth();
  const quiz = useAsync(() => api.getQuiz(quizId), [quizId]);

  const isStaff = Boolean(user && user.role !== 'student');
  const attempts = useAsync(
    () => (status === 'signed-in' ? (isStaff ? api.quizAttempts(quizId) : api.myAttempts(quizId)) : Promise.resolve([])),
    [status, quizId, isStaff],
  );

  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [result, setResult] = useState<Attempt | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit() {
    setSubmitting(true);
    setError(null);
    try {
      const payload = Object.entries(answers).map(([questionId, selectedIndex]) => ({
        questionId,
        selectedIndex,
      }));
      const attempt = await api.submitAttempt(quizId, payload);
      setResult(attempt);
      setAnswers({});
      attempts.reload();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not submit the quiz');
    } finally {
      setSubmitting(false);
    }
  }

  if (quiz.loading) {
    return (
      <div className="shell">
        <Loading label="Loading the quiz" />
      </div>
    );
  }

  if (quiz.error || !quiz.data) {
    return (
      <div className="shell py-14">
        <ErrorState message={quiz.error ?? 'Quiz not found'} onRetry={quiz.reload} />
      </div>
    );
  }

  const data = quiz.data;
  const answeredCount = Object.keys(answers).length;
  const allAnswered = answeredCount === data.questions.length;

  return (
    <div className="shell max-w-3xl py-12">
      <Link to="/courses" className="text-[13px] text-ink-400 hover:text-ink-700">
        ← Courses
      </Link>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <Badge tone="brand">{data.questions.length} questions</Badge>
        <Badge tone="neutral">Pass at {data.passingScore}%</Badge>
      </div>
      <h1 className="mt-4 text-3xl font-semibold leading-tight">{data.title}</h1>
      <p className="mt-2 text-[14.5px] leading-7 text-ink-500">{data.description}</p>

      {result ? (
        <div
          className={`mt-8 rounded-2xl border p-6 ${
            result.passed ? 'border-brand-200 bg-brand-50' : 'border-amber-400/30 bg-amber-400/10'
          }`}
        >
          <p className="text-[13px] font-semibold uppercase tracking-[0.1em] text-ink-500">
            {result.passed ? 'Passed' : 'Not passed yet'}
          </p>
          <p className="mt-2 text-3xl font-semibold text-ink-950">{result.percentage}%</p>
          <p className="mt-1 text-[13.5px] text-ink-500">
            {result.score} of {result.totalPoints} points
            {result.passed
              ? '. Nice work.'
              : `. You need ${data.passingScore}% to pass. Read the lessons again and retake it.`}
          </p>
          <div className="mt-5 flex gap-2">
            <Button variant="secondary" size="sm" onClick={() => setResult(null)}>
              Take it again
            </Button>
            <LinkButton to="/dashboard" variant="ghost" size="sm">
              My learning
            </LinkButton>
          </div>
        </div>
      ) : null}

      <ol className="mt-10 space-y-5">
          {data.questions.map((question, index) => (
            <li key={question.id} className="rounded-2xl border border-line bg-white p-6 shadow-card">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 text-[12px] font-semibold tabular-nums text-brand-600">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <div className="flex-1">
                  <p className="text-[15px] font-medium leading-6 text-ink-950">{question.text}</p>

                  <div className="mt-4 space-y-2">
                    {question.options.map((option, optionIndex) => {
                      const selected = answers[question.id] === optionIndex;
                      const isCorrect = question.correctIndex === optionIndex;
                      return (
                        <label
                          key={option}
                          className={`flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3 text-[13.5px] transition-colors ${
                            selected
                              ? 'border-brand-600 bg-brand-50/60 text-ink-950'
                              : 'border-line text-ink-700 hover:border-ink-400/50'
                          }`}
                        >
                          <input
                            type="radio"
                            name={question.id}
                            className="sr-only"
                            checked={selected}
                            disabled={isStaff || status !== 'signed-in'}
                            onChange={() =>
                              setAnswers((previous) => ({ ...previous, [question.id]: optionIndex }))
                            }
                          />
                          <span
                            className={`mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full border ${
                              selected ? 'border-brand-600 bg-brand-600' : 'border-line bg-white'
                            }`}
                            aria-hidden="true"
                          >
                            {selected ? <span className="h-1.5 w-1.5 rounded-full bg-white" /> : null}
                          </span>
                          <span>{option}</span>
                          {isStaff && isCorrect ? <Badge tone="brand">correct</Badge> : null}
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>
            </li>
          ))}
      </ol>

      {status === 'signed-in' && !isStaff ? (
        <div className="mt-8 flex items-center justify-between gap-4 rounded-2xl border border-line bg-white p-5">
          <p className="text-[13px] text-ink-500">
            {answeredCount} of {data.questions.length} answered
          </p>
          <Button onClick={() => void handleSubmit()} disabled={!allAnswered || submitting}>
            {submitting ? 'Grading…' : 'Submit answers'}
          </Button>
        </div>
      ) : status !== 'signed-in' ? (
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-brand-100 bg-brand-50/60 p-5">
          <p className="text-[13px] text-brand-700">
            Sign in to answer and have your score saved.
          </p>
          <LinkButton to="/login" size="sm">
            Sign in
          </LinkButton>
        </div>
      ) : null}

      {error ? <p className="mt-4 text-[13px] text-red-600">{error}</p> : null}

      {(attempts.data ?? []).length > 0 ? (
        <div className="mt-12">
          <h2 className="text-[13px] font-semibold uppercase tracking-[0.1em] text-ink-400">
            {isStaff ? 'Every attempt' : 'Your attempts'}
          </h2>
          <div className="mt-3 overflow-hidden rounded-2xl border border-line bg-white">
            <table className="w-full text-left text-[13.5px]">
              <thead className="bg-canvas/70 text-[11.5px] uppercase tracking-[0.08em] text-ink-400">
                <tr>
                  {isStaff ? <th className="px-4 py-2.5 font-medium">Student</th> : null}
                  <th className="px-4 py-2.5 font-medium">Score</th>
                  <th className="px-4 py-2.5 font-medium">Result</th>
                  <th className="px-4 py-2.5 font-medium">When</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {(attempts.data ?? []).map((attempt) => (
                  <tr key={attempt.id}>
                    {isStaff ? (
                      <td className="px-4 py-3 text-ink-900">{attempt.student?.name ?? '—'}</td>
                    ) : null}
                    <td className="px-4 py-3 tabular-nums text-ink-700">
                      {attempt.score}/{attempt.totalPoints} · {attempt.percentage}%
                    </td>
                    <td className="px-4 py-3">
                      {attempt.passed ? (
                        <Badge tone="brand">passed</Badge>
                      ) : (
                        <Badge tone="danger">failed</Badge>
                      )}
                    </td>
                    <td className="px-4 py-3 text-ink-400">{dateFormat.format(new Date(attempt.createdAt))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </div>
  );
}
