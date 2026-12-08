import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { methodLabel } from '@/lib/methods';
import type { Role } from '@/lib/types';
import { useAsync } from '@/lib/useAsync';
import { StatusBadge } from './MyOrders';
import { Badge } from '@/components/ui/Badge';
import { Button, LinkButton } from '@/components/ui/Button';
import { StatCard } from '@/components/ui/StatCard';
import { ErrorState, Loading } from '@/components/ui/States';
import { TBody, THead, TableWrap, Td, Th } from '@/components/ui/Table';

const roles: Role[] = ['student', 'instructor', 'admin'];

const roleKeys: Record<Role, 'roles.student' | 'roles.instructor' | 'roles.admin'> = {
  student: 'roles.student',
  instructor: 'roles.instructor',
  admin: 'roles.admin',
};

export function Admin() {
  const { t, money, date } = useI18n();
  const overview = useAsync(() => api.adminOverview(), []);

  const [draft, setDraft] = useState<Record<string, Role>>({});
  const [busyRole, setBusyRole] = useState<string | null>(null);
  const [busyOrder, setBusyOrder] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleRole(userId: string, current: Role) {
    const next = draft[userId] ?? current;
    setBusyRole(userId);
    setError(null);
    setNotice(null);
    try {
      await api.adminUpdateRole(userId, next);
      setDraft((previous) => {
        const copy = { ...previous };
        delete copy[userId];
        return copy;
      });
      setNotice(t('admin.users.saved'));
      overview.reload();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t('admin.users.error'));
    } finally {
      setBusyRole(null);
    }
  }

  async function handleConfirm(orderId: string) {
    setBusyOrder(orderId);
    setError(null);
    setNotice(null);
    try {
      await api.adminConfirmOrder(orderId);
      setNotice(t('admin.orders.confirmed'));
      overview.reload();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t('admin.orders.error'));
    } finally {
      setBusyOrder(null);
    }
  }

  if (overview.loading) {
    return (
      <div className="shell">
        <Loading label={t('admin.loading')} />
      </div>
    );
  }

  if (overview.error || !overview.data) {
    return (
      <div className="shell py-14">
        <ErrorState message={overview.error ?? t('common.somethingWrong')} onRetry={overview.reload} />
      </div>
    );
  }

  const { totals, users, courses, orders } = overview.data;

  return (
    <div className="shell py-14">
      <p className="eyebrow">{t('admin.eyebrow')}</p>
      <h1 className="mt-3 text-3xl font-semibold">{t('admin.title')}</h1>
      <p className="mt-2 max-w-2xl text-[14.5px] leading-7 text-ink-500">{t('admin.body')}</p>

      {notice ? <p className="mt-4 text-[13px] text-brand-700">{notice}</p> : null}
      {error ? <p className="mt-4 text-[13px] text-red-600">{error}</p> : null}

      <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard
          label={t('admin.stat.students')}
          value={totals.students}
          hint={`${totals.instructors} ${t('roles.instructor').toLowerCase()} · ${totals.admins} ${t(
            'roles.admin',
          ).toLowerCase()}`}
        />
        <StatCard
          label={t('admin.stat.courses')}
          value={totals.courses}
          hint={t('admin.stat.publishedHint', { published: totals.publishedCourses })}
        />
        <StatCard label={t('admin.stat.enrollments')} value={totals.enrollments} />
        <StatCard
          label={t('admin.stat.pending')}
          value={totals.pending.count}
          hint={money(totals.pending.amount, totals.currency)}
          tone="amber"
        />
        <StatCard
          label={t('admin.stat.paid')}
          value={totals.paid.count}
          hint={money(totals.paid.amount, totals.currency)}
        />
        <StatCard
          label={t('admin.stat.cancelled')}
          value={totals.cancelled.count}
          hint={totals.cancelled.amount > 0 ? money(totals.cancelled.amount, totals.currency) : undefined}
        />
        <StatCard
          label={t('admin.stat.revenue')}
          value={money(totals.revenue, totals.currency)}
          tone="brand"
        />
        <StatCard
          label={t('admin.stat.lessons')}
          value={totals.lessons}
          hint={`${totals.assignments} ${t('admin.stat.assignments').toLowerCase()} · ${totals.submissions} ${t(
            'admin.stat.submissions',
          ).toLowerCase()}`}
        />
      </div>

      <section className="mt-14">
        <h2 className="text-[15px] font-semibold text-ink-950">{t('admin.users')}</h2>
        <p className="mt-1 text-[13px] text-ink-500">{t('admin.users.body')}</p>
        <div className="mt-4">
          <TableWrap>
            <THead>
              <tr>
                <Th>{t('admin.users.col.name')}</Th>
                <Th>{t('admin.users.col.email')}</Th>
                <Th>{t('admin.users.col.role')}</Th>
                <Th className="hidden lg:table-cell">{t('admin.users.col.joined')}</Th>
                <Th className="text-end">{t('admin.users.col.enrollments')}</Th>
                <Th className="text-end">{t('admin.users.col.taught')}</Th>
                <Th className="text-end">{t('admin.users.col.purchases')}</Th>
                <Th className="text-end">{t('admin.users.col.actions')}</Th>
              </tr>
            </THead>
            <TBody>
              {users.map((row) => {
                const next = draft[row.user.id] ?? row.user.role;
                const dirty = next !== row.user.role;
                return (
                  <tr key={row.user.id} className="transition-colors hover:bg-canvas/60">
                    <Td className="font-medium text-ink-900">{row.user.name}</Td>
                    <Td className="text-ink-500">{row.user.email}</Td>
                    <Td>
                      <select
                        value={next}
                        onChange={(event) =>
                          setDraft((previous) => ({
                            ...previous,
                            [row.user.id]: event.target.value as Role,
                          }))
                        }
                        aria-label={`${t('common.role')} — ${row.user.name}`}
                        className="rounded-lg border border-line bg-white px-2.5 py-1.5 text-[12.5px] text-ink-900 focus:border-brand-600 focus:outline-none"
                      >
                        {roles.map((role) => (
                          <option key={role} value={role}>
                            {t(roleKeys[role])}
                          </option>
                        ))}
                      </select>
                    </Td>
                    <Td className="hidden whitespace-nowrap text-ink-400 lg:table-cell">
                      {date(row.joinedAt)}
                    </Td>
                    <Td className="text-end tabular-nums text-ink-700">{row.enrollments}</Td>
                    <Td className="text-end tabular-nums text-ink-700">{row.coursesTaught}</Td>
                    <Td className="text-end tabular-nums text-ink-700">{row.purchases}</Td>
                    <Td className="text-end">
                      <button
                        type="button"
                        onClick={() => void handleRole(row.user.id, row.user.role)}
                        disabled={!dirty || busyRole === row.user.id}
                        className="rounded-full px-3 py-1 text-[12.5px] font-medium text-brand-600 transition-colors hover:bg-brand-50 disabled:cursor-not-allowed disabled:text-ink-400 disabled:hover:bg-transparent"
                      >
                        {busyRole === row.user.id ? t('common.saving') : t('admin.users.save')}
                      </button>
                    </Td>
                  </tr>
                );
              })}
            </TBody>
          </TableWrap>
        </div>
      </section>

      <section className="mt-14">
        <h2 className="text-[15px] font-semibold text-ink-950">{t('admin.courses')}</h2>
        <p className="mt-1 text-[13px] text-ink-500">{t('admin.courses.body')}</p>
        <div className="mt-4">
          <TableWrap>
            <THead>
              <tr>
                <Th>{t('admin.courses.col.title')}</Th>
                <Th>{t('admin.courses.col.instructor')}</Th>
                <Th>{t('admin.courses.col.status')}</Th>
                <Th className="text-end">{t('admin.courses.col.students')}</Th>
                <Th className="text-end">{t('admin.courses.col.paidOrders')}</Th>
                <Th className="text-end">{t('admin.courses.col.revenue')}</Th>
              </tr>
            </THead>
            <TBody>
              {courses.map((row) => (
                <tr key={row.course.id} className="transition-colors hover:bg-canvas/60">
                  <Td>
                    <Link
                      to={`/courses/${row.course.id}`}
                      dir="auto"
                      className="font-medium text-ink-900 hover:text-brand-700"
                    >
                      {row.course.title}
                    </Link>
                  </Td>
                  <Td className="text-ink-500">{row.course.instructorName}</Td>
                  <Td>
                    <Badge tone={row.course.status === 'published' ? 'brand' : 'amber'}>
                      {row.course.status === 'published'
                        ? t('course.status.published')
                        : t('course.status.draft')}
                    </Badge>
                  </Td>
                  <Td className="text-end tabular-nums text-ink-700">{row.students}</Td>
                  <Td className="text-end tabular-nums text-ink-700">{row.paidOrders}</Td>
                  <Td className="whitespace-nowrap text-end tabular-nums text-ink-900">
                    {row.revenue > 0 ? money(row.revenue, row.course.currency) : '—'}
                  </Td>
                </tr>
              ))}
            </TBody>
          </TableWrap>
        </div>
      </section>

      <section className="mt-14">
        <h2 className="text-[15px] font-semibold text-ink-950">{t('admin.orders')}</h2>
        <p className="mt-1 text-[13px] text-ink-500">{t('admin.orders.body')}</p>
        <div className="mt-4">
          {orders.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-line bg-white/60 p-6 text-[13px] text-ink-500">
              {t('admin.orders.empty')}
            </p>
          ) : (
            <TableWrap>
              <THead>
                <tr>
                  <Th>{t('admin.orders.col.reference')}</Th>
                  <Th>{t('admin.orders.col.student')}</Th>
                  <Th>{t('admin.orders.col.course')}</Th>
                  <Th className="text-end">{t('admin.orders.col.amount')}</Th>
                  <Th>{t('admin.orders.col.method')}</Th>
                  <Th>{t('admin.orders.col.status')}</Th>
                  <Th>{t('common.date')}</Th>
                  <Th className="text-end">{t('admin.orders.col.actions')}</Th>
                </tr>
              </THead>
              <TBody>
                {orders.map((order) => (
                  <tr key={order.id} className="transition-colors hover:bg-canvas/60">
                    <Td>
                      <span
                        dir="ltr"
                        className="whitespace-nowrap font-mono text-[12.5px] font-semibold tracking-[0.08em] text-ink-950"
                      >
                        {order.reference}
                      </span>
                    </Td>
                    <Td className="whitespace-nowrap text-ink-900">{order.studentName}</Td>
                    <Td className="text-ink-700">{order.courseTitle}</Td>
                    <Td className="whitespace-nowrap text-end tabular-nums text-ink-900">
                      {money(order.amount, order.currency)}
                    </Td>
                    <Td className="text-ink-700">{t(methodLabel[order.method])}</Td>
                    <Td>
                      <StatusBadge status={order.status} />
                    </Td>
                    <Td className="whitespace-nowrap text-ink-400">{date(order.createdAt)}</Td>
                    <Td className="text-end">
                      {order.status === 'pending' ? (
                        <Button
                          size="sm"
                          onClick={() => void handleConfirm(order.id)}
                          disabled={busyOrder === order.id}
                        >
                          {busyOrder === order.id ? t('admin.orders.confirming') : t('admin.orders.confirm')}
                        </Button>
                      ) : (
                        <span className="text-[12.5px] text-ink-400">—</span>
                      )}
                    </Td>
                  </tr>
                ))}
              </TBody>
            </TableWrap>
          )}
        </div>
      </section>
    </div>
  );
}

export function AdminForbidden() {
  const { t } = useI18n();
  return (
    <div className="shell py-24 text-center">
      <p className="eyebrow">{t('admin.eyebrow')}</p>
      <h1 className="mt-3 text-3xl font-semibold">{t('admin.forbidden.title')}</h1>
      <p className="mx-auto mt-2 max-w-sm text-[14px] leading-7 text-ink-500">
        {t('admin.forbidden.body')}
      </p>
      <div className="mt-7 flex justify-center">
        <LinkButton to="/courses">{t('admin.forbidden.cta')}</LinkButton>
      </div>
    </div>
  );
    }
