import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { usePaymentMethods } from '@/lib/usePaymentMethods';
import type { Certificate, Course, Enrollment, Order, PaymentMethod } from '@/lib/types';
import { useAsync } from '@/lib/useAsync';
import { AssignmentsPanel } from '@/components/AssignmentsPanel';
import { CertificateReady } from '@/components/CertificateCard';
import { Badge } from '@/components/ui/Badge';
import { Button, buttonClass } from '@/components/ui/Button';
import { Progress } from '@/components/ui/Progress';
import { ErrorState, Loading } from '@/components/ui/States';

export function CourseDetail() {
  const { courseId = '' } = useParams();
  const { user, status } = useAuth();
  const { t, tn, money } = useI18n();

  const course = useAsync(() => api.getCourse(courseId), [courseId]);
  const quizzes = useAsync(() => api.listCourseQuizzes(courseId), [courseId]);
  const signedIn = status === 'signed-in';
  const enrollments = useAsync(
    () => (signedIn ? api.myEnrollments() : Promise.resolve([] as Enrollment[])),
    [signedIn],
  );
  const orders = useAsync(
    () => (signedIn ? api.myOrders() : Promise.resolve([] as Order[])),
    [signedIn],
  );
  const certificates = useAsync(
    () => (signedIn ? api.myCertificates() : Promise.resolve([] as Certificate[])),
    [signedIn],
  );

  /* A notification can point at this page's assignments; land on them once the
     panel exists rather than at the top of the course. */
  const [params] = useSearchParams();
  const jumped = useRef(false);
  useEffect(() => {
    if (jumped.current || params.get('tab') !== 'assignments') return;
    const target = document.getElementById('assignments');
    if (!target) return;
    jumped.current = true;
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [params, enrollments.data]);

  const [openLesson, setOpenLesson] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const enrollment = useMemo(
    () => (enrollments.data ?? []).find((row) => row.course.id === courseId) ?? null,
    [enrollments.data, courseId],
  );

  const courseOrders = (orders.data ?? []).filter((order) => order.courseId === courseId);
  const pendingOrder = courseOrders.find((order) => order.status === 'pending') ?? null;
  const paidOrder = courseOrders.find((order) => order.status === 'paid') ?? null;

  const isOwner = Boolean(
    user && user.role !== 'student' && course.data && course.data.instructorName === user.name,
  );

  const completed = enrollment?.completedLessonIds ?? [];
  const total = course.data?.lessons?.length ?? 0;
  const progress = total === 0 ? 0 : Math.round((completed.length / total) * 100);
  const hasAccess = Boolean(enrollment) || isOwner || (course.data?.price ?? 0) === 0;

  async function handleEnroll() {
    setBusy(true);
    setNotice(null);
    try {
      await api.enroll(courseId);
      enrollments.reload();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : t('common.somethingWrong'));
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
      /* Finishing the last lesson issues the certificate server-side. */
      certificates.reload();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : t('common.somethingWrong'));
    } finally {
      setBusy(false);
    }
  }

  if (course.loading) {
    return (
      <div className="shell">
        <Loading label={t('course.loading')} />
      </div>
    );
  }

  if (course.error || !course.data) {
    return (
      <div className="shell py-14">
        <ErrorState message={course.error ?? t('course.error.notFound')} onRetry={course.reload} />
      </div>
    );
  }

  const data = course.data;

  /* The same panel is drawn twice: beside the lessons on a wide screen, and
     directly under the title on a phone, where the sidebar would be below the
     whole lesson list. */
  const accessPanel = (
    <AccessPanel
      course={data}
      enrollment={enrollment}
      isOwner={isOwner}
      signedIn={signedIn}
      pendingOrder={pendingOrder}
      paidOrder={paidOrder}
      progress={progress}
      onEnroll={() => void handleEnroll()}
      onChanged={() => orders.reload()}
      enrolling={busy}
      notice={notice}
    />
  );

  const myCertificate = (certificates.data ?? []).find((row) => row.courseId === courseId) ?? null;

  const certificateCard =
    enrollment && !isOwner && myCertificate ? (
      <CertificateReady certificate={myCertificate} />
    ) : enrollment && !isOwner && progress === 100 ? (
      <div className="rounded-2xl border border-dashed border-line bg-white px-5 py-4">
        <p className="text-[12.5px] leading-6 text-ink-500">{t('cert.ready.pending')}</p>
      </div>
    ) : null;

  return (
    <div className="shell py-12">
      <Link to="/courses" className="text-[13px] text-ink-400 hover:text-ink-700">
        <span className="inline-block rtl:rotate-180" aria-hidden="true">
          ←
        </span>{' '}
        {t('course.back')}
      </Link>

      <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_340px]">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="brand">{tn('count.lessons', data.lessonsCount)}</Badge>
            {enrollment ? <Badge tone="neutral">{t('course.enrolled')}</Badge> : null}
            {isOwner ? <Badge tone="amber">{t('course.youTeach')}</Badge> : null}
            {data.price > 0 ? (
              <Badge tone="neutral">{money(data.price, data.currency)}</Badge>
            ) : (
              <Badge tone="brand">{t('price.free')}</Badge>
            )}
          </div>

          <h1 dir="auto" className="mt-4 text-3xl font-semibold leading-tight sm:text-4xl">
            {data.title}
          </h1>
          <p dir="auto" className="mt-3 max-w-2xl text-[15px] leading-7 text-ink-500">
            {data.description}
          </p>
          <p className="mt-4 text-[13px] text-ink-400">
            {t('course.by', { name: data.instructorName })}
          </p>

          <div className="mt-6 space-y-4 lg:hidden">
            {accessPanel}
            {certificateCard}
          </div>

          <div className="mt-10">
            <div className="flex items-baseline justify-between">
              <h2 className="text-[15px] font-semibold text-ink-950">{t('course.lessons')}</h2>
              {enrollment ? (
                <span className="text-[12.5px] text-ink-400">
                  {t('course.doneOf', { done: completed.length, total })}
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
                          aria-label={
                            isDone
                              ? t('course.markNotDone', { title: lesson.title })
                              : t('course.markDone', { title: lesson.title })
                          }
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
                        className="flex flex-1 items-center justify-between gap-3 text-start"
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
                      <div className="border-t border-line bg-canvas/60 px-4 py-5 sm:px-14">
                        {hasAccess ? (
                          <div className="prose-body">
                            {lesson.content.split('\n\n').map((paragraph) => (
                              <p key={paragraph.slice(0, 24)} dir="auto">
                                {paragraph}
                              </p>
                            ))}
                          </div>
                        ) : (
                          <div className="rounded-xl border border-dashed border-line bg-white px-4 py-5">
                            <p className="text-[13.5px] font-medium text-ink-900">
                              {t('course.locked.title')}
                            </p>
                            <p className="mt-1 text-[13px] leading-6 text-ink-500">
                              {t('course.locked.body')}
                            </p>
                          </div>
                        )}
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ol>
          </div>

          {signedIn && enrollment ? (
            <div className="mt-12 scroll-mt-24" id="assignments">
              <AssignmentsPanel courseId={courseId} canSubmit={!isOwner} />
            </div>
          ) : null}
        </div>

        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <div className="hidden lg:block">{accessPanel}</div>
          {certificateCard ? <div className="hidden lg:block">{certificateCard}</div> : null}

          <div className="rounded-2xl border border-line bg-white p-6 shadow-card">
            <h2 className="text-[12px] font-semibold uppercase tracking-[0.1em] text-ink-400">
              {t('course.quizzes')}
            </h2>
            {quizzes.loading ? (
              <p className="mt-3 text-[13px] text-ink-400">{t('common.loading')}</p>
            ) : (quizzes.data ?? []).length === 0 ? (
              <p className="mt-3 text-[13px] leading-6 text-ink-500">{t('course.noQuiz')}</p>
            ) : (
              <ul className="mt-3 space-y-3">
                {(quizzes.data ?? []).map((quiz) => (
                  <li key={quiz.id}>
                    <Link
                      to={`/quizzes/${quiz.id}`}
                      className="block rounded-xl border border-line px-4 py-3 transition-colors hover:border-brand-400 hover:bg-brand-50/40"
                    >
                      <span className="block text-[13.5px] font-medium text-ink-900">{quiz.title}</span>
                      <span className="mt-0.5 block text-[12px] text-ink-400">
                        {t('course.quizMeta', {
                          count: quiz.questionsCount,
                          score: quiz.passingScore,
                        })}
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

function AccessPanel({
  course,
  enrollment,
  isOwner,
  signedIn,
  pendingOrder,
  paidOrder,
  progress,
  onEnroll,
  onChanged,
  enrolling,
  notice,
}: {
  course: Course;
  enrollment: Enrollment | null;
  isOwner: boolean;
  signedIn: boolean;
  pendingOrder: Order | null;
  paidOrder: Order | null;
  progress: number;
  onEnroll(): void;
  onChanged(): void;
  enrolling: boolean;
  notice: string | null;
}) {
  const { t, money } = useI18n();

  if (isOwner) {
    return (
      <div className="rounded-2xl border border-line bg-white p-6 shadow-card">
        <p className="text-[13px] leading-6 text-ink-500">{t('course.owner.body')}</p>
        <Link
          to="/teach"
          className="mt-4 inline-block text-[13.5px] font-medium text-brand-600 hover:text-brand-700"
        >
          {t('course.owner.cta')}{' '}
          <span className="inline-block rtl:rotate-180" aria-hidden="true">
            →
          </span>
        </Link>
      </div>
    );
  }

  if (enrollment) {
    return (
      <div className="rounded-2xl border border-line bg-white p-6 shadow-card">
        <div className="flex items-baseline justify-between">
          <span className="text-[13px] font-medium text-ink-700">{t('course.progress.title')}</span>
          <span className="text-[13px] font-semibold tabular-nums text-ink-950">{progress}%</span>
        </div>
        <div className="mt-3">
          <Progress value={progress} label={t('course.progress.label')} />
        </div>
        <p className="mt-4 text-[12.5px] leading-6 text-ink-400">
          {progress === 100 ? t('course.progress.complete') : t('course.progress.saved')}
        </p>
      </div>
    );
  }

  if (pendingOrder) {
    return <PendingOrder order={pendingOrder} onChanged={onChanged} />;
  }

  if (paidOrder) {
    return (
      <div className="rounded-2xl border border-brand-200 bg-brand-50 p-6 shadow-card">
        <p className="text-[13.5px] font-semibold text-brand-900">{t('buy.paid.title')}</p>
        <p className="mt-1.5 text-[13px] leading-6 text-brand-700/80">{t('buy.paid.body')}</p>
        <Button className="mt-4 w-full" onClick={onEnroll} disabled={enrolling}>
          {enrolling ? t('course.enroll.busy') : t('course.enroll.cta')}
        </Button>
      </div>
    );
  }

  if (course.price > 0) {
    if (!signedIn) {
      return (
        <div className="rounded-2xl border border-line bg-white p-6 shadow-card">
          <p className="text-[11.5px] uppercase tracking-[0.1em] text-ink-400">{t('price.label')}</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-ink-950">
            {money(course.price, course.currency)}
          </p>
          <p className="mt-3 text-[13.5px] leading-6 text-ink-500">{t('buy.body')}</p>
          <Link to="/login" className={buttonClass('primary', 'md', 'mt-4 w-full')}>
            {t('course.signInForPrice')}
          </Link>
        </div>
      );
    }
    return <BuyPanel course={course} onChanged={onChanged} />;
  }

  return (
    <div className="rounded-2xl border border-line bg-white p-6 shadow-card">
      <p className="text-[13.5px] leading-6 text-ink-500">{t('course.enroll.body')}</p>
      {signedIn ? (
        <Button className="mt-4 w-full" onClick={onEnroll} disabled={enrolling}>
          {enrolling ? t('course.enroll.busy') : t('course.enroll.cta')}
        </Button>
      ) : (
        <Link to="/login" className={buttonClass('primary', 'md', 'mt-4 w-full')}>
          {t('course.enroll.signIn')}
        </Link>
      )}
      {notice ? <p className="mt-3 text-[12.5px] text-red-600">{notice}</p> : null}
    </div>
  );
}

function BuyPanel({ course, onChanged }: { course: Course; onChanged(): void }) {
  const { t, money } = useI18n();
  const methods = usePaymentMethods();
  const [chosen, setChosen] = useState<PaymentMethod | null>(null);
  const [note, setNote] = useState('');
  const method: PaymentMethod = chosen ?? methods.options[0]?.code ?? 'cash';
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCreate() {
    setBusy(true);
    setError(null);
    try {
      await api.createOrder(course.id, { method, note: note.trim() });
      setNote('');
      onChanged();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t('buy.error'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-2xl border border-line bg-white p-6 shadow-card">
      <p className="text-[11.5px] uppercase tracking-[0.1em] text-ink-400">{t('price.label')}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums text-ink-950">
        {money(course.price, course.currency)}
      </p>

      <h2 className="mt-5 text-[14px] font-semibold text-ink-950">{t('buy.title')}</h2>
      <p className="mt-1 text-[12.5px] leading-6 text-ink-500">{t('buy.body')}</p>

      <fieldset className="mt-5">
        <legend className="mb-2 text-[12.5px] font-medium text-ink-700">{t('buy.methodLabel')}</legend>
        <div className="space-y-2">
          {methods.options.map((option) => {
            const selected = option.code === method;
            return (
              <label
                key={option.code}
                className={`flex cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-2.5 transition-colors ${
                  selected ? 'border-brand-600 bg-brand-50/60' : 'border-line hover:border-ink-400/50'
                }`}
              >
                <input
                  type="radio"
                  name="payment-method"
                  className="sr-only"
                  checked={selected}
                  onChange={() => setChosen(option.code)}
                />
                <span
                  className={`mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full border ${
                    selected ? 'border-brand-600 bg-brand-600' : 'border-line bg-white'
                  }`}
                  aria-hidden="true"
                >
                  {selected ? <span className="h-1.5 w-1.5 rounded-full bg-white" /> : null}
                </span>
                <span className="min-w-0">
                  <span className="block text-[13px] font-medium text-ink-900">{methods.name(option.code)}</span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {methods.instructions(method) ? (
        <p
          dir="auto"
          className="mt-3 rounded-lg bg-canvas/70 px-3 py-2.5 text-[12px] leading-6 text-ink-500 ring-1 ring-line"
        >
          {methods.instructions(method)}
        </p>
      ) : null}

      <label htmlFor="order-note" className="mt-4 mb-1.5 block text-[12.5px] font-medium text-ink-700">
        {t('buy.noteLabel')} <span className="text-ink-400">({t('common.optional')})</span>
      </label>
      <textarea
        id="order-note"
        value={note}
        onChange={(event) => setNote(event.target.value)}
        rows={2}
        placeholder={t('buy.notePlaceholder')}
        className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-[13px] text-ink-900 placeholder:text-ink-400 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/15"
      />

      {error ? <p className="mt-3 text-[12.5px] text-red-600">{error}</p> : null}

      <Button className="mt-4 w-full" onClick={() => void handleCreate()} disabled={busy}>
        {busy ? t('buy.creating') : t('buy.cta')}
      </Button>
    </div>
  );
}

function PendingOrder({ order, onChanged }: { order: Order; onChanged(): void }) {
  const { t, money } = useI18n();
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const methods = usePaymentMethods();
  const methodName = methods.name(order.method);
  const instruction = methods.instructions(order.method);

  async function handleCancel() {
    setBusy(true);
    setError(null);
    try {
      await api.cancelOrder(order.id);
      onChanged();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t('buy.cancelError'));
    } finally {
      setBusy(false);
    }
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(order.reference);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="rounded-2xl border border-amber-400/40 bg-amber-400/[0.07] p-6 shadow-card">
      <p className="text-[13.5px] font-semibold text-ink-950">{t('buy.pending.title')}</p>
      <p className="mt-1.5 text-[12.5px] leading-6 text-ink-500">{t('buy.pending.body')}</p>

      <div className="mt-4 rounded-xl border border-brand-200 bg-white px-4 py-3">
        <p className="text-[11px] uppercase tracking-[0.1em] text-brand-700">{t('buy.reference')}</p>
        <div className="mt-1 flex items-center justify-between gap-3">
          <span dir="ltr" className="font-mono text-[19px] font-semibold tracking-[0.12em] text-brand-900">
            {order.reference}
          </span>
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="rounded-full border border-line px-3 py-1 text-[11.5px] font-medium text-ink-700 transition-colors hover:border-brand-400 hover:text-brand-700"
          >
            {copied ? t('common.copied') : t('common.copy')}
          </button>
        </div>
        <p className="mt-2 text-[11.5px] leading-5 text-ink-400">{t('buy.referenceHint')}</p>
      </div>

      <dl className="mt-4 space-y-1.5 text-[12.5px]">
        <div className="flex items-baseline justify-between gap-3">
          <dt className="text-ink-400">{t('common.amount')}</dt>
          <dd className="font-semibold tabular-nums text-ink-900">{money(order.amount, order.currency)}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-3">
          <dt className="text-ink-400">{t('orders.col.method')}</dt>
          <dd className="text-ink-900">{methodName}</dd>
        </div>
      </dl>

      <div className="mt-3 rounded-lg bg-white px-3 py-2.5 ring-1 ring-line">
        <p className="text-[12.5px] leading-6 text-ink-500">
          {t('buy.payTo', { amount: money(order.amount, order.currency), method: methodName })}
        </p>
        {instruction ? (
          <p dir="auto" className="mt-1 text-[12.5px] leading-6 text-ink-900">
            {instruction}
          </p>
        ) : null}
        <p className="mt-1.5 text-[12.5px] leading-6 text-ink-500">
          {t('buy.payCode', { reference: order.reference })}
        </p>
      </div>

      {error ? <p className="mt-3 text-[12.5px] text-red-600">{error}</p> : null}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Link to="/orders" className={buttonClass('secondary', 'sm')}>
          {t('buy.viewOrders')}
        </Link>
        <Button variant="ghost" size="sm" onClick={() => void handleCancel()} disabled={busy}>
          {busy ? t('buy.cancelling') : t('buy.cancel')}
        </Button>
      </div>
    </div>
  );
}
