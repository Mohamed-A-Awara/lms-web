import { useState } from 'react';
import { api } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import type { AssignmentView, Submission } from '@/lib/types';
import { useAsync } from '@/lib/useAsync';
import { Badge } from './ui/Badge';
import { Button } from './ui/Button';
import { TextAreaField, TextField } from './ui/Field';
import { EmptyState, ErrorState, Loading } from './ui/States';

const toLocalInput = (iso: string): string => {
  const date = new Date(iso);
  const pad = (value: number): string => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;
};

/**
 * The instructor side of assignments: create the work, then read every
 * submission and mark it out of the assignment's points. Submissions are read
 * per assignment, which is the shape the API answers in.
 */
export function AssignmentsManager({ courseId }: { courseId: string }) {
  const { t, tn, dateTime, dueState } = useI18n();
  const assignments = useAsync(() => api.listAssignments(courseId), [courseId]);

  const [building, setBuilding] = useState(false);
  const [title, setTitle] = useState('');
  const [instructions, setInstructions] = useState('');
  const [due, setDue] = useState(() => toLocalInput(new Date(Date.now() + 7 * 86_400_000).toISOString()));
  const [points, setPoints] = useState(10);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleCreate(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await api.createAssignment(courseId, {
        title: title.trim(),
        instructions: instructions.trim(),
        dueAt: new Date(due).toISOString(),
        points: Math.max(1, Math.round(points)),
      });
      setTitle('');
      setInstructions('');
      setPoints(10);
      setBuilding(false);
      setNotice(t('grading.created'));
      assignments.reload();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t('grading.error.create'));
    } finally {
      setBusy(false);
    }
  }

  if (assignments.loading) return <Loading label={t('assign.loading')} />;
  if (assignments.error) {
    return <ErrorState message={assignments.error} onRetry={assignments.reload} />;
  }

  const rows: AssignmentView[] = assignments.data ?? [];

  return (
    <section>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-semibold text-ink-950">{t('grading.title')}</h2>
          <p className="mt-1 text-[13px] leading-6 text-ink-500">{t('grading.body')}</p>
        </div>
        <Button size="sm" variant={building ? 'ghost' : 'secondary'} onClick={() => setBuilding((v) => !v)}>
          {building ? t('common.cancel') : t('grading.new')}
        </Button>
      </div>

      {notice ? <p className="mt-3 text-[13px] text-brand-700">{notice}</p> : null}
      {error ? <p className="mt-3 text-[13px] text-red-600">{error}</p> : null}

      {building ? (
        <form
          className="mt-5 space-y-3 rounded-2xl border border-line bg-white p-5 shadow-card"
          onSubmit={(event) => void handleCreate(event)}
        >
          <TextField
            label={t('grading.form.title')}
            required
            minLength={3}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder={t('grading.form.titlePlaceholder')}
          />
          <TextAreaField
            label={t('grading.form.instructions')}
            required
            minLength={10}
            value={instructions}
            onChange={(event) => setInstructions(event.target.value)}
            placeholder={t('grading.form.instructionsPlaceholder')}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <TextField
              label={t('grading.form.due')}
              type="datetime-local"
              required
              value={due}
              onChange={(event) => setDue(event.target.value)}
            />
            <TextField
              label={t('grading.form.points')}
              type="number"
              min={1}
              max={100}
              required
              value={points}
              onChange={(event) => setPoints(Number(event.target.value))}
            />
          </div>
          <Button type="submit" disabled={busy}>
            {busy ? t('grading.form.creating') : t('grading.form.create')}
          </Button>
        </form>
      ) : null}

      {rows.length === 0 ? (
        <div className="mt-5">
          <EmptyState title={t('grading.title')} body={t('grading.empty')} />
        </div>
      ) : (
        <div className="mt-5 space-y-4">
          {rows.map((assignment) => {
            const state = dueState(assignment.dueAt);
            return (
              <article key={assignment.id} className="rounded-2xl border border-line bg-white shadow-card">
                <header className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4">
                  <div className="min-w-0">
                    <h3 className="text-[14.5px] font-semibold text-ink-950">{assignment.title}</h3>
                    <p className="mt-1 text-[12px] text-ink-400">
                      {t('assign.due', { date: dateTime(assignment.dueAt) })} ·{' '}
                      {tn('count.points', assignment.points)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={state.tone === 'late' ? 'danger' : state.tone === 'soon' ? 'amber' : 'neutral'}>
                      {state.label}
                    </Badge>
                    <Badge tone={assignment.ungradedCount > 0 ? 'amber' : 'neutral'}>
                      {tn('count.submissions', assignment.submissionsCount)}
                    </Badge>
                  </div>
                </header>
                <SubmissionsList assignment={assignment} onGraded={assignments.reload} />
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

function SubmissionsList({
  assignment,
  onGraded,
}: {
  assignment: AssignmentView;
  onGraded: () => void;
}) {
  const { t, dateTime, fileSize } = useI18n();
  const submissions = useAsync(() => api.submissionsFor(assignment.id), [assignment.id]);
  const [drafts, setDrafts] = useState<Record<string, { grade: string; feedback: string }>>({});
  const [saving, setSaving] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleGrade(submission: Submission) {
    const draft = drafts[submission.id];
    const value = Number(draft?.grade ?? submission.grade ?? 0);
    setSaving(submission.id);
    setError(null);
    setNotice(null);
    try {
      await api.gradeSubmission(submission.id, {
        grade: Number.isFinite(value) ? value : 0,
        feedback: draft?.feedback ?? submission.feedback ?? '',
      });
      setNotice(t('grading.saved'));
      submissions.reload();
      onGraded();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t('grading.error.grade'));
    } finally {
      setSaving(null);
    }
  }

  async function handleDownload(submission: Submission) {
    setError(null);
    try {
      const blob = await api.downloadSubmission(submission.id, submission.fileName);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = submission.fileName || 'submission';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch {
      setError(t('grading.downloadError'));
    }
  }

  if (submissions.loading) return <div className="px-5 py-4"><Loading label={t('assign.loading')} /></div>;
  if (submissions.error) {
    return (
      <div className="px-5 py-4">
        <ErrorState message={submissions.error} onRetry={submissions.reload} />
      </div>
    );
  }

  const rows = submissions.data ?? [];

  return (
    <div className="px-5 py-4">
      {notice ? <p className="mb-2 text-[12.5px] text-brand-700">{notice}</p> : null}
      {error ? <p className="mb-2 text-[12.5px] text-red-600">{error}</p> : null}

      {rows.length === 0 ? (
        <p className="text-[12.5px] text-ink-400">{t('grading.noSubmissions')}</p>
      ) : (
        <ul className="divide-y divide-line">
          {rows.map((submission) => {
            const draft = drafts[submission.id];
            const gradeValue = draft?.grade ?? (submission.grade === null ? '' : String(submission.grade));
            const feedbackValue = draft?.feedback ?? submission.feedback ?? '';
            return (
              <li key={submission.id} className="py-3 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[13.5px] font-medium text-ink-900">{submission.studentName}</p>
                    <p className="flex flex-wrap items-center gap-x-2 text-[11.5px] text-ink-400">
                      <span className="truncate" title={submission.fileName} dir="auto">
                        {submission.fileName}
                      </span>
                      <span>· {fileSize(submission.fileSize)}</span>
                      <button
                        type="button"
                        onClick={() => void handleDownload(submission)}
                        className="font-medium text-brand-700 underline decoration-brand-200 underline-offset-2 hover:decoration-brand-600"
                      >
                        {t('grading.download')}
                      </button>
                    </p>
                    <p className="text-[11.5px] text-ink-400">
                      {t('assign.submittedAt', { date: dateTime(submission.submittedAt) })}
                    </p>
                  </div>
                  {submission.grade === null ? (
                    <Badge tone="amber">{t('grading.toGrade')}</Badge>
                  ) : (
                    <Badge tone="brand">
                      {t('assign.gradeOf', { grade: submission.grade, points: assignment.points })}
                    </Badge>
                  )}
                </div>

                {submission.note ? (
                  <p dir="auto" className="mt-1.5 text-[12px] leading-6 text-ink-500">
                    <span className="font-medium text-ink-700">{t('grading.note')}: </span>
                    {submission.note}
                  </p>
                ) : null}

                <div className="mt-2.5 grid gap-2 sm:grid-cols-[88px_1fr_auto] sm:items-start">
                  <input
                    type="number"
                    min={0}
                    max={assignment.points}
                    value={gradeValue}
                    onChange={(event) =>
                      setDrafts((previous) => ({
                        ...previous,
                        [submission.id]: { grade: event.target.value, feedback: feedbackValue },
                      }))
                    }
                    aria-label={`${t('grading.grade')} — ${submission.studentName}`}
                    placeholder={t('grading.gradePlaceholder')}
                    className="h-9 w-full rounded-lg border border-line bg-white px-2.5 text-[13px] tabular-nums text-ink-900 focus:border-brand-600 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={feedbackValue}
                    onChange={(event) =>
                      setDrafts((previous) => ({
                        ...previous,
                        [submission.id]: { grade: gradeValue, feedback: event.target.value },
                      }))
                    }
                    aria-label={`${t('assign.feedback')} — ${submission.studentName}`}
                    placeholder={t('grading.feedbackPlaceholder')}
                    className="h-9 w-full rounded-lg border border-line bg-white px-2.5 text-[13px] text-ink-900 placeholder:text-ink-400 focus:border-brand-600 focus:outline-none"
                  />
                  <Button
                    size="sm"
                    onClick={() => void handleGrade(submission)}
                    disabled={saving === submission.id}
                  >
                    {saving === submission.id ? t('common.saving') : t('grading.saveGrade')}
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
