import { useState } from 'react';
import { api } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import type { AssignmentView } from '@/lib/types';
import { useAsync } from '@/lib/useAsync';
import { Badge } from './ui/Badge';
import { Button } from './ui/Button';
import { FileInput } from './ui/FileInput';
import { TextAreaField } from './ui/Field';
import { EmptyState, ErrorState, Loading } from './ui/States';

/**
 * The student side of assignments: what is due, what they handed in, and the
 * grade and feedback once the instructor has marked it.
 */
export function AssignmentsPanel({ courseId, canSubmit }: { courseId: string; canSubmit: boolean }) {
  const { t } = useI18n();
  const assignments = useAsync(() => api.listAssignments(courseId), [courseId]);

  if (assignments.loading) return <Loading label={t('assign.loading')} />;
  if (assignments.error) return <ErrorState message={assignments.error} onRetry={assignments.reload} />;

  const rows = assignments.data ?? [];
  if (rows.length === 0) {
    return <EmptyState title={t('assign.title')} body={t('assign.empty')} />;
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-[15px] font-semibold text-ink-950">{t('assign.title')}</h2>
        <p className="mt-1 text-[13px] leading-6 text-ink-500">{t('assign.subtitle')}</p>
      </div>
      <ul className="space-y-4">
        {rows.map((assignment) => (
          <li key={assignment.id}>
            <AssignmentCard assignment={assignment} canSubmit={canSubmit} onChanged={assignments.reload} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function AssignmentCard({
  assignment,
  canSubmit,
  onChanged,
}: {
  assignment: AssignmentView;
  canSubmit: boolean;
  onChanged(): void;
}) {
  const { t, tn, date, dateTime, fileSize, dueState } = useI18n();
  const [file, setFile] = useState<File | null>(null);
  const [note, setNote] = useState('');
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const due = dueState(assignment.dueAt);
  const submission = assignment.submission;
  const showForm = canSubmit && (open || !submission);

  async function handleSubmit() {
    if (!file) {
      setError(t('assign.error.noFile'));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await api.submitAssignment(assignment.id, { file, note: note.trim() });
      setFile(null);
      setNote('');
      setOpen(false);
      setNotice(t('assign.uploaded'));
      onChanged();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t('common.somethingWrong'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="rounded-2xl border border-line bg-white p-5 shadow-card">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-[15px] font-semibold text-ink-950">{assignment.title}</h3>
          <p className="mt-1 text-[12.5px] text-ink-400">
            {t('assign.due', { date: dateTime(assignment.dueAt) })} ·{' '}
            {tn('count.points', assignment.points)}
          </p>
        </div>
        <Badge tone={due.tone === 'late' ? 'danger' : due.tone === 'soon' ? 'amber' : 'neutral'}>
          {due.label}
        </Badge>
      </div>

      <p dir="auto" className="mt-3 text-[13.5px] leading-6 text-ink-500">
        {assignment.instructions}
      </p>

      <div className="mt-4 rounded-xl border border-line bg-canvas/50 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-ink-400">
            {t('assign.yours')}
          </p>
          {submission ? (
            submission.grade === null ? (
              <Badge tone="neutral">{t('assign.submitted')}</Badge>
            ) : (
              <Badge tone="brand">
                {t('assign.graded')} · {t('assign.gradeOf', { grade: submission.grade, points: assignment.points })}
              </Badge>
            )
          ) : null}
        </div>

        {submission ? (
          <div className="mt-3 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white px-3 py-2.5 ring-1 ring-line">
              <div className="min-w-0">
                <p className="truncate text-[13px] font-medium text-ink-900" title={submission.fileName}>
                  {submission.fileName}
                </p>
                <p className="text-[11.5px] text-ink-400">
                  {fileSize(submission.fileSize)} · {t('assign.submittedAt', { date: date(submission.submittedAt) })}
                </p>
              </div>
              {canSubmit ? (
                <button
                  type="button"
                  onClick={() => setOpen((value) => !value)}
                  className="shrink-0 text-[12.5px] font-medium text-brand-600 hover:text-brand-700"
                >
                  {open ? t('common.cancel') : t('assign.replace')}
                </button>
              ) : null}
            </div>

            {submission.note ? (
              <p dir="auto" className="text-[12.5px] leading-6 text-ink-500">
                <span className="font-medium text-ink-700">{t('assign.note')}: </span>
                {submission.note}
              </p>
            ) : null}

            {submission.grade !== null ? (
              <div className="rounded-lg border border-brand-100 bg-brand-50/60 px-3 py-2.5">
                <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-brand-700">
                  {t('assign.feedback')}
                </p>
                <p className="mt-1 text-[13px] leading-6 text-brand-900">
                  {submission.feedback || '—'}
                </p>
              </div>
            ) : null}
          </div>
        ) : (
          <p className="mt-2 text-[12.5px] text-ink-400">{t('assign.none')}</p>
        )}

        {showForm ? (
          <div className="mt-4 space-y-3 border-t border-line pt-4">
            <FileInput file={file} onFile={setFile} />
            <TextAreaField
              label={t('assign.noteLabel')}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder={t('assign.notePlaceholder')}
              rows={2}
            />
            {error ? <p className="text-[12.5px] text-red-600">{error}</p> : null}
            {notice ? <p className="text-[12.5px] text-brand-700">{notice}</p> : null}
            <Button size="sm" onClick={() => void handleSubmit()} disabled={busy}>
              {busy ? t('assign.submitting') : t('assign.submit')}
            </Button>
          </div>
        ) : null}
      </div>
    </article>
  );
}
