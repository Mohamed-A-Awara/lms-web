import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { api } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useAsync } from '@/lib/useAsync';
import type { NewQuestion, QuestionType, QuizInput, QuizSummary } from '@/lib/types';
import { AssignmentsManager } from '@/components/AssignmentsManager';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { SelectField, TextAreaField, TextField } from '@/components/ui/Field';
import { ErrorState, Loading } from '@/components/ui/States';

interface DraftQuestion {
  type: QuestionType;
  prompt: string;
  options: string[];
  correctIndex: number;
  points: number;
}

interface QuizDraft {
  title: string;
  /** The API still stores a description; the editor keeps whatever is there. */
  description: string;
  passingScore: number;
  timeLimitMinutes: number;
  questions: DraftQuestion[];
}

const TRUE_FALSE_OPTIONS = ['True', 'False'];
const MAX_OPTIONS = 6;

const blankQuestion = (): DraftQuestion => ({
  type: 'multiple_choice',
  prompt: '',
  options: ['', ''],
  correctIndex: 0,
  points: 1,
});

const blankDraft = (): QuizDraft => ({
  title: '',
  description: '',
  passingScore: 70,
  timeLimitMinutes: 15,
  questions: [blankQuestion()],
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

  const [builderOpen, setBuilderOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<QuizDraft>(blankDraft);
  const [confirmingDelete, setConfirmingDelete] = useState<string | null>(null);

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

  /* Quiz builder */

  function openNewQuiz() {
    setDraft(blankDraft());
    setEditingId(null);
    setBuilderOpen(true);
    setError(null);
    setNotice(null);
  }

  async function openEditQuiz(quiz: QuizSummary) {
    setBusy(`edit-${quiz.id}`);
    setError(null);
    setNotice(null);
    try {
      const full = await api.getQuiz(quiz.id);
      setDraft({
        title: full.title,
        description: full.description ?? '',
        passingScore: full.passingScore,
        timeLimitMinutes: full.timeLimitMinutes,
        questions: full.questions.map((question) => ({
          type: question.type,
          prompt: question.prompt,
          options: question.type === 'true_false' ? [...TRUE_FALSE_OPTIONS] : [...question.options],
          correctIndex: question.correctIndex ?? 0,
          points: question.points > 0 ? question.points : 1,
        })),
      });
      setEditingId(quiz.id);
      setBuilderOpen(true);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t('quiz.error.notFound'));
    } finally {
      setBusy(null);
    }
  }

  function closeBuilder() {
    setBuilderOpen(false);
    setEditingId(null);
    setDraft(blankDraft());
  }

  function updateQuestion(index: number, patch: Partial<DraftQuestion>) {
    setDraft((previous) => ({
      ...previous,
      questions: previous.questions.map((question, position) =>
        position === index ? { ...question, ...patch } : question,
      ),
    }));
  }

  function changeType(index: number, type: QuestionType) {
    const question = draft.questions[index];
    if (type === 'true_false') {
      updateQuestion(index, { type, options: [...TRUE_FALSE_OPTIONS], correctIndex: 0 });
      return;
    }
    const options = question.options.length >= 2 ? question.options : ['', ''];
    updateQuestion(index, { type, options, correctIndex: Math.min(question.correctIndex, options.length - 1) });
  }

  function moveQuestion(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= draft.questions.length) return;
    setDraft((previous) => {
      const questions = [...previous.questions];
      const [moved] = questions.splice(index, 1);
      questions.splice(target, 0, moved);
      return { ...previous, questions };
    });
  }

  function removeOption(questionIndex: number, optionIndex: number) {
    const question = draft.questions[questionIndex];
    if (question.options.length <= 2) return;
    const options = question.options.filter((_, position) => position !== optionIndex);
    const correctIndex =
      question.correctIndex === optionIndex
        ? 0
        : question.correctIndex > optionIndex
          ? question.correctIndex - 1
          : question.correctIndex;
    updateQuestion(questionIndex, { options, correctIndex });
  }

  function buildQuestions(): NewQuestion[] | { message: string } {
    const built: NewQuestion[] = [];
    for (const [index, question] of draft.questions.entries()) {
      const prompt = question.prompt.trim();
      if (prompt.length < 3) {
        return { message: t('teachCourse.validation', { number: index + 1, message: t('teachCourse.invalid.prompt') }) };
      }
      if (question.type === 'true_false') {
        built.push({
          type: 'true_false',
          prompt,
          options: [...TRUE_FALSE_OPTIONS],
          correctIndex: question.correctIndex === 1 ? 1 : 0,
          points: question.points > 0 ? Math.round(question.points) : 1,
        });
        continue;
      }
      const options = question.options.map((option) => option.trim());
      if (options.filter(Boolean).length < 2 || options.some((option) => option.length === 0)) {
        return { message: t('teachCourse.validation', { number: index + 1, message: t('teachCourse.invalid.options') }) };
      }
      if (question.correctIndex < 0 || question.correctIndex >= options.length) {
        return { message: t('teachCourse.validation', { number: index + 1, message: t('teachCourse.invalid.correct') }) };
      }
      built.push({
        type: 'multiple_choice',
        prompt,
        options,
        correctIndex: question.correctIndex,
        points: question.points > 0 ? Math.round(question.points) : 1,
      });
    }
    return built;
  }

  async function handleSaveQuiz(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setNotice(null);

    if (draft.title.trim().length < 3) {
      setError(t('teachCourse.invalid.title'));
      return;
    }
    if (!Number.isFinite(draft.passingScore) || draft.passingScore < 1 || draft.passingScore > 100) {
      setError(t('teachCourse.invalid.pass'));
      return;
    }
    if (
      !Number.isFinite(draft.timeLimitMinutes) ||
      draft.timeLimitMinutes < 0 ||
      draft.timeLimitMinutes > 180
    ) {
      setError(t('teachCourse.invalid.time'));
      return;
    }

    const built = buildQuestions();
    if (!Array.isArray(built)) {
      setError(built.message);
      return;
    }

    const payload: QuizInput = {
      title: draft.title.trim(),
      description: draft.description,
      passingScore: Math.round(draft.passingScore),
      timeLimitMinutes: Math.round(draft.timeLimitMinutes),
      questions: built,
    };

    setBusy('quiz');
    try {
      if (editingId) {
        await api.updateQuiz(editingId, payload);
      } else {
        await api.createQuiz(courseId, payload);
      }
      setNotice(t('teachCourse.quizSaved'));
      closeBuilder();
      quizzes.reload();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t('teachCourse.error.quizSave'));
    } finally {
      setBusy(null);
    }
  }

  async function handleDeleteQuiz(quizId: string) {
    setBusy(`delete-${quizId}`);
    setError(null);
    setNotice(null);
    try {
      await api.deleteQuiz(quizId);
      setConfirmingDelete(null);
      if (editingId === quizId) closeBuilder();
      setNotice(t('teachCourse.quizDeleted'));
      quizzes.reload();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t('teachCourse.error.quizDelete'));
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
              <Button variant="ghost" size="sm" onClick={openNewQuiz} disabled={builderOpen && !editingId}>
                {t('teachCourse.newQuiz')}
              </Button>
            </div>

            {quizzes.loading ? (
              <p className="mt-3 text-[13px] text-ink-400">{t('common.loading')}</p>
            ) : (quizzes.data ?? []).length === 0 ? (
              <p className="mt-3 rounded-2xl border border-dashed border-line bg-white/60 p-5 text-[13px] text-ink-500">
                {t('teachCourse.noQuizzes')}
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {(quizzes.data ?? []).map((quiz) => (
                  <li key={quiz.id} className="rounded-xl border border-line bg-white px-4 py-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <p dir="auto" className="text-[14px] font-medium text-ink-900">
                        {quiz.title}
                      </p>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => void openEditQuiz(quiz)}
                          disabled={busy !== null}
                        >
                          {busy === `edit-${quiz.id}` ? t('common.loading') : t('teachCourse.editQuiz')}
                        </Button>
                        {confirmingDelete === quiz.id ? (
                          <>
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={() => void handleDeleteQuiz(quiz.id)}
                              disabled={busy !== null}
                            >
                              {busy === `delete-${quiz.id}` ? t('teachCourse.deleting') : t('common.remove')}
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setConfirmingDelete(null)}
                              disabled={busy !== null}
                            >
                              {t('common.cancel')}
                            </Button>
                          </>
                        ) : (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setConfirmingDelete(quiz.id)}
                            disabled={busy !== null}
                          >
                            {t('teachCourse.deleteQuiz')}
                          </Button>
                        )}
                      </div>
                    </div>
                    <p className="mt-1 flex flex-wrap items-center gap-x-2 text-[12px] text-ink-400">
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
                  </li>
                ))}
              </ul>
            )}
          </section>

          {builderOpen ? (
            <form
              className="space-y-4 rounded-2xl border border-line bg-white p-5 shadow-card"
              onSubmit={(event) => void handleSaveQuiz(event)}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-[12px] font-semibold uppercase tracking-[0.1em] text-ink-400">
                  {editingId ? t('teachCourse.editingQuiz') : t('teachCourse.newQuiz')}
                </h3>
                <Button type="button" variant="ghost" size="sm" onClick={closeBuilder}>
                  {t('common.cancel')}
                </Button>
              </div>

              <TextField
                label={t('teachCourse.quizTitle')}
                required
                minLength={3}
                value={draft.title}
                onChange={(event) => setDraft((previous) => ({ ...previous, title: event.target.value }))}
                placeholder={t('teachCourse.quizTitlePlaceholder')}
              />

              <div className="grid grid-cols-2 gap-3">
                <TextField
                  label={t('teachCourse.passingScore')}
                  type="number"
                  min={1}
                  max={100}
                  value={draft.passingScore}
                  onChange={(event) =>
                    setDraft((previous) => ({ ...previous, passingScore: Number(event.target.value) }))
                  }
                />
                <TextField
                  label={t('teachCourse.timeLimit')}
                  type="number"
                  min={0}
                  max={180}
                  hint={t('teachCourse.timeLimitHint')}
                  value={draft.timeLimitMinutes}
                  onChange={(event) =>
                    setDraft((previous) => ({ ...previous, timeLimitMinutes: Number(event.target.value) }))
                  }
                />
              </div>

              <div className="space-y-4">
                {draft.questions.map((question, index) => (
                  <div key={index} className="rounded-xl border border-line p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[11.5px] font-semibold uppercase tracking-[0.1em] text-ink-400">
                        {t('teachCourse.question', { number: index + 1 })}
                      </p>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveQuestion(index, -1)}
                          disabled={index === 0}
                          aria-label={t('teachCourse.moveUp', { number: index + 1 })}
                          className="rounded-lg px-2 py-1 text-[13px] text-ink-500 hover:bg-ink-950/[0.05] disabled:opacity-30"
                        >
                          <span className="inline-block rtl:rotate-90" aria-hidden="true">
                            ↑
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => moveQuestion(index, 1)}
                          disabled={index === draft.questions.length - 1}
                          aria-label={t('teachCourse.moveDown', { number: index + 1 })}
                          className="rounded-lg px-2 py-1 text-[13px] text-ink-500 hover:bg-ink-950/[0.05] disabled:opacity-30"
                        >
                          <span className="inline-block rtl:rotate-90" aria-hidden="true">
                            ↓
                          </span>
                        </button>
                        {draft.questions.length > 1 ? (
                          <button
                            type="button"
                            onClick={() =>
                              setDraft((previous) => ({
                                ...previous,
                                questions: previous.questions.filter((_, position) => position !== index),
                              }))
                            }
                            className="ms-1 text-[12px] text-ink-400 hover:text-red-600"
                          >
                            {t('teachCourse.removeQuestion')}
                          </button>
                        ) : null}
                      </div>
                    </div>

                    <div className="mt-3 space-y-2">
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <SelectField
                          label={t('teachCourse.questionType')}
                          value={question.type}
                          onChange={(event) => changeType(index, event.target.value as QuestionType)}
                        >
                          <option value="multiple_choice">{t('teachCourse.type.mc')}</option>
                          <option value="true_false">{t('teachCourse.type.tf')}</option>
                        </SelectField>
                        <TextField
                          label={t('teachCourse.points')}
                          type="number"
                          min={1}
                          max={10}
                          value={question.points}
                          onChange={(event) =>
                            updateQuestion(index, { points: Number(event.target.value) })
                          }
                        />
                      </div>

                      <input
                        value={question.prompt}
                        onChange={(event) => updateQuestion(index, { prompt: event.target.value })}
                        placeholder={t('teachCourse.questionPlaceholder')}
                        dir="auto"
                        className="w-full rounded-lg border border-line px-3 py-2 text-[13.5px] focus:border-brand-600 focus:outline-none"
                      />

                      {question.type === 'true_false' ? (
                        <div className="space-y-2">
                          {TRUE_FALSE_OPTIONS.map((option, optionIndex) => (
                            <label key={option} className="flex items-center gap-2 text-[13px] text-ink-700">
                              <input
                                type="radio"
                                name={`correct-${index}`}
                                checked={question.correctIndex === optionIndex}
                                onChange={() => updateQuestion(index, { correctIndex: optionIndex })}
                                aria-label={t('teachCourse.markCorrect', { number: optionIndex + 1 })}
                              />
                              <span>
                                {optionIndex === 0 ? t('quiz.true') : t('quiz.false')}
                              </span>
                            </label>
                          ))}
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {question.options.map((option, optionIndex) => (
                            <div key={optionIndex} className="flex items-center gap-2">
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
                                dir="auto"
                                className="w-full rounded-lg border border-line px-3 py-2 text-[13px] focus:border-brand-600 focus:outline-none"
                              />
                              {question.options.length > 2 ? (
                                <button
                                  type="button"
                                  onClick={() => removeOption(index, optionIndex)}
                                  aria-label={t('teachCourse.removeOption', { number: optionIndex + 1 })}
                                  className="shrink-0 px-1 text-[15px] leading-none text-ink-400 hover:text-red-600"
                                >
                                  ×
                                </button>
                              ) : null}
                            </div>
                          ))}
                          {question.options.length < MAX_OPTIONS ? (
                            <button
                              type="button"
                              onClick={() =>
                                updateQuestion(index, { options: [...question.options, ''] })
                              }
                              className="text-[12.5px] font-medium text-brand-600 hover:text-brand-700"
                            >
                              {t('teachCourse.addOption')}
                            </button>
                          ) : null}
                        </div>
                      )}

                      <p className="text-[11.5px] leading-5 text-ink-400">{t('teachCourse.correctHint')}</p>
                    </div>
                  </div>
                ))}
              </div>

              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() =>
                  setDraft((previous) => ({
                    ...previous,
                    questions: [...previous.questions, blankQuestion()],
                  }))
                }
              >
                {t('teachCourse.addQuestion')}
              </Button>

              <div>
                <Button type="submit" disabled={busy !== null}>
                  {busy === 'quiz'
                    ? t('common.saving')
                    : editingId
                      ? t('teachCourse.saveChanges')
                      : t('teachCourse.saveQuiz')}
                </Button>
              </div>
            </form>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
