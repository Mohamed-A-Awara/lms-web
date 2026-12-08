import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { api } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useAsync } from '@/lib/useAsync';
import type { NewQuestion } from '@/lib/types';
import { AssignmentsManager } from '@/components/AssignmentsManager';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { TextAreaField, TextField } from '@/components/ui/Field';
import { ErrorState, Loading } from '@/components/ui/States';

interface DraftQuestion {
  text: string;
  options: string[];
  correctIndex: number;
}

const blankQuestion = (): DraftQuestion => ({
  text: '',
  options: ['', '', '', ''],
  correctIndex: 0,
});

type Tab = 'lessons' | 'assignments' | 'quizzes';

export function TeachCourse() {
  const { courseId = '' } = useParams();
  const { t, tn, money } = useI18n();
  const course = useAsync(() => api.getCourse(courseId), [courseId]);
  const quizzes = useAsync(() => api.listCourseQuizzes(courseId), [courseId]);

  const [params] = useSearchParams();
  const [tab, setTab] = useState<Tab>(() => {
    const wanted = params.get('tab');
    return wanted === 'assignments' || wanted === 'quizzes' ? wanted : 'lessons';
  });
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonContent, setLessonContent] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const [building, setBuilding] = useState(false);
  const [quizTitle, setQuizTitle] = useState('');
  const [quizDescription, setQuizDescription] = useState('');
  const [passingScore, setPassingScore] = useState(70);
  const [questions, setQuestions] = useState<DraftQuestion[]>([blankQuestion()]);

  async function handleAddLesson(event: React.FormEvent) {
    event.preventDefault();
    setBusy('lesson');
    setError(null);
    setNotice(null);
    try {
      await api.addLesson(courseId, {
        title: lessonTitle.trim(),
        content: lessonContent.trim(),
      });
      setLessonTitle('');
      setLessonContent('');
      setNotice(t('teachCourse.lessonAdded'));
      course.reload();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t('teachCourse.error.lesson'));
    } finally {
      setBusy(null);
    }
  }

  async function handleStatus(next: 'draft' | 'published') {
    setBusy('status');
    setError(null);
    setNotice(null);
    try {
      await api.updateCourseStatus(courseId, next);
      setNotice(next === 'published' ? t('teachCourse.published') : t('teachCourse.unpublished'));
      course.reload();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t('teachCourse.error.status'));
    } finally {
      setBusy(null);
    }
  }

  function updateQuestion(index: number, patch: Partial<DraftQuestion>) {
    setQuestions((previous) =>
      previous.map((question, position) => (position === index ? { ...question, ...patch } : question)),
    );
  }

  function buildQuestions(): NewQuestion[] | string {
    const built: NewQuestion[] = [];
    for (const [index, question] of questions.entries()) {
      const text = question.text.trim();
      const options = question.options.map((option) => option.trim());
      const filled = options.filter(Boolean);

      if (text.length < 3) return `Question ${index + 1}: ${t('teachCourse.questionPlaceholder')}`;
      if (filled.length < 2) return `Question ${index + 1}: 2 × ${t('teachCourse.optionPlaceholder', { number: '' })}`;

      const firstGap = options.findIndex((option) => option.length === 0);
      if (firstGap !== -1 && options.slice(firstGap).some(Boolean)) {
        return `Question ${index + 1}: ${t('teachCourse.correctHint')}`;
      }
      if (question.correctIndex >= filled.length) {
        return `Question ${index + 1}: ${t('teachCourse.correctHint')}`;
      }

      built.push({
        text,
        options: filled,
        correctIndex: question.correctIndex,
        points: 1,
      });
    }
    return built;
  }

  async function handleCreateQuiz(event: React.FormEvent) {
    event.preventDefault();
    setBusy('quiz');
    setError(null);
    setNotice(null);

    const built = buildQuestions();
    if (typeof built === 'string') {
      setError(built);
      setBusy(null);
      return;
    }

    try {
      await api.createQuiz(courseId, {
        title: quizTitle.trim(),
        description: quizDescription.trim(),
        passingScore,
        questions: built,
      });
      setQuizTitle('');
      setQuizDescription('');
      setPassingScore(70);
      setQuestions([blankQuestion()]);
      setBuilding(false);
      setNotice(t('teachCourse.quizCreated'));
      quizzes.reload();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t('teachCourse.error.quiz'));
    } finally {
      setBusy(null);
    }
  }

  if (course.loading) {
    return (
      <div className="shell">
        <Loading label={t('teachCourse.loading')} />
      </div>
    );
  }

  if (course.error || !course.data) {
    return (
      <div className="shell py-14">
        <ErrorState message={course.error ?? t('teachCourse.error.notFound')} onRetry={course.reload} />
      </div>
    );
  }

  const data = course.data;
  const lessons = data.lessons ?? [];

  const tabs: Array<{ value: Tab; label: string }> = [
    { value: 'lessons', label: t('teachCourse.lessons') },
    { value: 'assignments', label: t('grading.title') },
    { value: 'quizzes', label: t('teachCourse.quizzes') },
  ];

  return (
    <div className="shell py-12">
      <Link to="/teach" className="text-[13px] text-ink-400 hover:text-ink-700">
        <span className="inline-block rtl:rotate-180" aria-hidden="true">
          ←
        </span>{' '}
        {t('teachCourse.back')}
      </Link>

      <div className="mt-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={data.status === 'published' ? 'brand' : 'amber'}>
              {data.status === 'published' ? t('course.status.published') : t('course.status.draft')}
            </Badge>
            <Badge tone="neutral">{tn('count.lessons', lessons.length)}</Badge>
            <Badge tone="neutral">
              {data.price > 0 ? money(data.price, data.currency) : t('price.free')}
            </Badge>
          </div>
          <h1 className="mt-3 text-3xl font-semibold">{data.title}</h1>
          <p dir="auto" className="mt-2 max-w-xl text-[14px] leading-7 text-ink-500">
            {data.description}
          </p>
        </div>

        <div className="flex gap-2">
          {data.status === 'published' ? (
            <>
              <Link
                to={`/courses/${data.id}`}
                className="inline-flex h-9 items-center rounded-full border border-line bg-white px-4 text-[13px] text-ink-700 transition-colors hover:border-ink-400/50"
              >
                {t('teachCourse.viewPublic')}
              </Link>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => void handleStatus('draft')}
                disabled={busy !== null}
              >
                {t('teachCourse.unpublish')}
              </Button>
            </>
          ) : (
            <Button size="sm" onClick={() => void handleStatus('published')} disabled={busy !== null}>
              {busy === 'status' ? t('teachCourse.publishing') : t('teachCourse.publish')}
            </Button>
          )}
        </div>
      </div>

      {notice ? <p className="mt-4 text-[13px] text-brand-700">{notice}</p> : null}
      {error ? <p className="mt-4 text-[13px] text-red-600">{error}</p> : null}

      <div className="mt-8 flex flex-wrap items-center gap-1 border-b border-line pb-3">
        {tabs.map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => setTab(item.value)}
            aria-pressed={tab === item.value}
            className={`rounded-full px-4 py-1.5 text-[13px] transition-colors ${
              tab === item.value
                ? 'bg-ink-950 font-medium text-white'
                : 'text-ink-500 hover:bg-ink-950/[0.05] hover:text-ink-900'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'lessons' ? (
        <div className="mt-8 grid gap-8 lg:grid-cols-2">
          <section>
            <h2 className="text-[15px] font-semibold text-ink-950">{t('teachCourse.lessons')}</h2>

            {lessons.length === 0 ? (
              <p className="mt-3 rounded-2xl border border-dashed border-line bg-white/60 p-5 text-[13px] text-ink-500">
                {t('teachCourse.noLessons')}
              </p>
            ) : (
              <ol className="mt-3 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
                {lessons.map((lesson, index) => (
                  <li key={lesson.id} className="flex items-start gap-3 px-4 py-3">
                    <span className="mt-0.5 text-[11.5px] font-semibold tabular-nums text-ink-400">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <div>
                      <p className="text-[14px] font-medium text-ink-900">{lesson.title}</p>
                      <p className="mt-0.5 line-clamp-1 text-[12px] text-ink-400">{lesson.content}</p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>

          <section>
            <form
              className="space-y-3 rounded-2xl border border-line bg-white p-5 shadow-card"
              onSubmit={(event) => void handleAddLesson(event)}
            >
              <h3 className="text-[12px] font-semibold uppercase tracking-[0.1em] text-ink-400">
                {t('teachCourse.addLesson')}
              </h3>
              <TextField
                label={t('teachCourse.lessonTitle')}
                required
                minLength={3}
                value={lessonTitle}
                onChange={(event) => setLessonTitle(event.target.value)}
                placeholder={t('teachCourse.lessonTitlePlaceholder')}
              />
              <TextAreaField
                label={t('teachCourse.lessonContent')}
                required
                minLength={10}
                hint={t('teachCourse.lessonContentHint')}
                value={lessonContent}
                onChange={(event) => setLessonContent(event.target.value)}
                placeholder={t('teachCourse.lessonContentPlaceholder')}
              />
              <Button type="submit" variant="secondary" disabled={busy !== null}>
                {busy === 'lesson' ? t('teachCourse.adding') : t('teachCourse.addLessonCta')}
              </Button>
            </form>
          </section>
        </div>
      ) : null}

      {tab === 'assignments' ? (
        <div className="mt-8">
          <AssignmentsManager courseId={courseId} />
        </div>
      ) : null}

      {tab === 'quizzes' ? (
        <div className="mt-8 grid gap-8 lg:grid-cols-2">
          <section>
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-ink-950">{t('teachCourse.quizzes')}</h2>
              <Button variant="ghost" size="sm" onClick={() => setBuilding((value) => !value)}>
                {building ? t('common.cancel') : t('teachCourse.newQuiz')}
              </Button>
            </div>

            {quizzes.loading ? (
              <p className="mt-3 text-[13px] text-ink-400">{t('common.loading')}</p>
            ) : (quizzes.data ?? []).length === 0 ? (
              <p className="mt-3 rounded-2xl border border-dashed border-line bg-white/60 p-5 text-[13px] text-ink-500">
                {t('teachCourse.noQuiz')}
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {(quizzes.data ?? []).map((quiz) => (
                  <li key={quiz.id} className="rounded-xl border border-line bg-white px-4 py-3">
                    <p className="text-[14px] font-medium text-ink-900">{quiz.title}</p>
                    <p className="mt-0.5 text-[12px] text-ink-400">
                      {t('course.quizMeta', { count: quiz.questionsCount, score: quiz.passingScore })}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {building ? (
            <form
              className="space-y-4 rounded-2xl border border-line bg-white p-5 shadow-card"
              onSubmit={(event) => void handleCreateQuiz(event)}
            >
              <h3 className="text-[12px] font-semibold uppercase tracking-[0.1em] text-ink-400">
                {t('teachCourse.newQuiz')}
              </h3>
              <TextField
                label={t('teachCourse.quizTitle')}
                required
                minLength={3}
                value={quizTitle}
                onChange={(event) => setQuizTitle(event.target.value)}
                placeholder={t('teachCourse.quizTitlePlaceholder')}
              />
              <TextField
                label={t('teachCourse.quizDescription')}
                value={quizDescription}
                onChange={(event) => setQuizDescription(event.target.value)}
                placeholder={t('teachCourse.quizDescriptionPlaceholder')}
              />
              <TextField
                label={t('teachCourse.passingScore')}
                type="number"
                min={0}
                max={100}
                value={passingScore}
                onChange={(event) => setPassingScore(Number(event.target.value))}
              />

              <div className="space-y-4">
                {questions.map((question, index) => (
                  <div key={index} className="rounded-xl border border-line p-4">
                    <div className="flex items-center justify-between">
                      <p className="text-[11.5px] font-semibold uppercase tracking-[0.1em] text-ink-400">
                        {t('teachCourse.question', { number: index + 1 })}
                      </p>
                      {questions.length > 1 ? (
                        <button
                          type="button"
                          onClick={() =>
                            setQuestions((previous) => previous.filter((_, position) => position !== index))
                          }
                          className="text-[12px] text-ink-400 hover:text-red-600"
                        >
                          {t('teachCourse.removeQuestion')}
                        </button>
                      ) : null}
                    </div>

                    <div className="mt-3 space-y-2">
                      <input
                        value={question.text}
                        onChange={(event) => updateQuestion(index, { text: event.target.value })}
                        placeholder={t('teachCourse.questionPlaceholder')}
                        className="w-full rounded-lg border border-line px-3 py-2 text-[13.5px] focus:border-brand-600 focus:outline-none"
                      />
                      {question.options.map((option, optionIndex) => (
                        <label key={optionIndex} className="flex items-center gap-2">
                          <input
                            type="radio"
                            name={`correct-${index}`}
                            checked={question.correctIndex === optionIndex}
                            onChange={() => updateQuestion(index, { correctIndex: optionIndex })}
                            aria-label={t('teachCourse.markCorrect', { number: optionIndex + 1 })}
                          />
                          <input
                            value={option}
                            onChange={(event) => {
                              const options = [...question.options];
                              options[optionIndex] = event.target.value;
                              updateQuestion(index, { options });
                            }}
                            placeholder={t('teachCourse.optionPlaceholder', { number: optionIndex + 1 })}
                            className="w-full rounded-lg border border-line px-3 py-2 text-[13px] focus:border-brand-600 focus:outline-none"
                          />
                        </label>
                      ))}
                      <p className="text-[11.5px] leading-5 text-ink-400">{t('teachCourse.correctHint')}</p>
                    </div>
                  </div>
                ))}
              </div>

              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setQuestions((previous) => [...previous, blankQuestion()])}
              >
                {t('teachCourse.addQuestion')}
              </Button>

              <div>
                <Button type="submit" disabled={busy !== null}>
                  {busy === 'quiz' ? t('teachCourse.creating') : t('teachCourse.createQuiz')}
                </Button>
              </div>
            </form>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
