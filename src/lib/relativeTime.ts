/** "Just now", "4 minutes ago", "3 hours ago": the reader's locale does the grammar. */
export function relativeTime(iso: string, locale: string, justNow: string): string {
  const then = new Date(iso).getTime();
  if (!Number.isFinite(then)) return '';
  const diff = Date.now() - then;
  if (diff < 45_000) return justNow;

  const format = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  const minutes = Math.round(diff / 60_000);
  if (minutes < 60) return format.format(-minutes, 'minute');
  const hours = Math.round(minutes / 60);
  if (hours < 24) return format.format(-hours, 'hour');
  const days = Math.round(hours / 24);
  if (days < 30) return format.format(-days, 'day');
  const months = Math.round(days / 30);
  if (months < 12) return format.format(-months, 'month');
  return format.format(-Math.round(months / 12), 'year');
}
