import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { methodLabel } from '@/lib/methods';
import type { Order } from '@/lib/types';
import { useAsync } from '@/lib/useAsync';
import { Badge } from '@/components/ui/Badge';
import { LinkButton } from '@/components/ui/Button';
import { EmptyState, ErrorState, Loading } from '@/components/ui/States';
import { TBody, THead, TableWrap, Td, Th } from '@/components/ui/Table';

export function MyOrders() {
  const { t, money, date } = useI18n();
  const orders = useAsync(() => api.myOrders(), []);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleCancel(order: Order) {
    setBusy(order.id);
    setError(null);
    setNotice(null);
    try {
      await api.cancelOrder(order.id);
      setNotice(t('orders.cancelledNotice'));
      orders.reload();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t('buy.cancelError'));
    } finally {
      setBusy(null);
    }
  }

  const rows = orders.data ?? [];

  const actions = (order: Order) =>
    order.status === 'pending' ? (
      <button
        type="button"
        onClick={() => void handleCancel(order)}
        disabled={busy === order.id}
        className="rounded-full px-3 py-1 text-[12.5px] font-medium text-red-700 transition-colors hover:bg-red-50 disabled:opacity-50"
      >
        {busy === order.id ? t('orders.cancelling') : t('orders.cancel')}
      </button>
    ) : order.status === 'paid' ? (
      <Link
        to={`/courses/${order.courseId}`}
        className="rounded-full px-3 py-1 text-[12.5px] font-medium text-brand-600 transition-colors hover:bg-brand-50"
      >
        {t('orders.openCourse')}
      </Link>
    ) : (
      <span className="text-[12.5px] text-ink-400">—</span>
    );

  return (
    <div className="shell py-14">
      <p className="eyebrow">{t('orders.eyebrow')}</p>
      <h1 className="mt-3 text-3xl font-semibold">{t('orders.title')}</h1>
      <p className="mt-2 max-w-xl text-[14.5px] leading-7 text-ink-500">{t('orders.body')}</p>
      <p className="mt-4 max-w-xl rounded-xl bg-white px-4 py-3 text-[12.5px] leading-6 text-ink-500 ring-1 ring-line">
        {t('orders.confirmHint')}
      </p>

      {notice ? <p className="mt-4 text-[13px] text-brand-700">{notice}</p> : null}
      {error ? <p className="mt-4 text-[13px] text-red-600">{error}</p> : null}

      <div className="mt-8">
        {orders.loading ? (
          <Loading label={t('orders.loading')} />
        ) : orders.error ? (
          <ErrorState message={orders.error} onRetry={orders.reload} />
        ) : rows.length === 0 ? (
          <EmptyState
            title={t('orders.empty.title')}
            body={t('orders.empty.body')}
            action={<LinkButton to="/courses">{t('orders.empty.cta')}</LinkButton>}
          />
        ) : (
          <>
            {/* A table needs seven columns; on a phone the same order reads better as a card. */}
            <ul className="space-y-3 md:hidden">
              {rows.map((order) => (
                <li key={order.id} className="rounded-2xl border border-line bg-white p-4 shadow-card">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p dir="ltr" className="font-mono text-[12.5px] font-semibold tracking-[0.08em] text-ink-950">
                        {order.reference}
                      </p>
                      <Link
                        to={`/courses/${order.courseId}`}
                        dir="auto"
                        className="mt-1 block text-[14px] font-medium text-ink-900"
                      >
                        {order.courseTitle}
                      </Link>
                    </div>
                    <StatusBadge status={order.status} />
                  </div>
                  <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-[12.5px]">
                    <div>
                      <dt className="text-ink-400">{t('orders.col.amount')}</dt>
                      <dd className="tabular-nums text-ink-900">{money(order.amount, order.currency)}</dd>
                    </div>
                    <div>
                      <dt className="text-ink-400">{t('orders.col.method')}</dt>
                      <dd className="text-ink-900">{t(methodLabel[order.method])}</dd>
                    </div>
                    <div>
                      <dt className="text-ink-400">{t('orders.col.created')}</dt>
                      <dd className="text-ink-900">{date(order.createdAt)}</dd>
                    </div>
                  </dl>
                  <div className="mt-3 flex justify-end">{actions(order)}</div>
                </li>
              ))}
            </ul>

            <div className="hidden md:block">
              <TableWrap>
                <THead>
                  <tr>
                    <Th>{t('orders.col.reference')}</Th>
                    <Th>{t('orders.col.course')}</Th>
                    <Th className="text-end">{t('orders.col.amount')}</Th>
                    <Th>{t('orders.col.method')}</Th>
                    <Th>{t('orders.col.status')}</Th>
                    <Th>{t('orders.col.created')}</Th>
                    <Th className="text-end">{t('orders.col.actions')}</Th>
                  </tr>
                </THead>
                <TBody>
                  {rows.map((order) => (
                    <tr key={order.id} className="transition-colors hover:bg-canvas/60">
                      <Td>
                        <span
                          dir="ltr"
                          className="whitespace-nowrap font-mono text-[13px] font-semibold tracking-[0.08em] text-ink-950"
                        >
                          {order.reference}
                        </span>
                      </Td>
                      <Td>
                        <Link
                          to={`/courses/${order.courseId}`}
                          dir="auto"
                          className="font-medium text-ink-900 hover:text-brand-700"
                        >
                          {order.courseTitle}
                        </Link>
                      </Td>
                      <Td className="whitespace-nowrap text-end tabular-nums text-ink-900">
                        {money(order.amount, order.currency)}
                      </Td>
                      <Td className="text-ink-700">{t(methodLabel[order.method])}</Td>
                      <Td>
                        <StatusBadge status={order.status} />
                      </Td>
                      <Td className="whitespace-nowrap text-ink-400">{date(order.createdAt)}</Td>
                      <Td className="text-end">{actions(order)}</Td>
                    </tr>
                  ))}
                </TBody>
              </TableWrap>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export function StatusBadge({ status }: { status: Order['status'] }) {
  const { t } = useI18n();
  const tone = status === 'paid' ? 'brand' : status === 'pending' ? 'amber' : 'neutral';
  const key =
    status === 'paid'
      ? 'orders.status.paid'
      : status === 'pending'
        ? 'orders.status.pending'
        : 'orders.status.cancelled';
  return <Badge tone={tone}>{t(key)}</Badge>;
}
