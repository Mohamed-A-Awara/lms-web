import { useState } from 'react';
import { api } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { useAsync } from '@/lib/useAsync';
import { CourseCard } from '@/components/CourseCard';
import { EmptyState, ErrorState, Loading } from '@/components/ui/States';

export function Courses() {
  const { t } = useI18n();
  const [term, setTerm] = useState('');
  const [query, setQuery] = useState('');
  const courses = useAsync(() => api.listCourses(query), [query]);

  return (
    <div className="shell py-14">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">{t('catalog.eyebrow')}</p>
          <h1 className="mt-3 text-3xl font-semibold">{t('catalog.title')}</h1>
          <p className="mt-2 max-w-md text-[14.5px] leading-7 text-ink-500">{t('catalog.body')}</p>
        </div>

        <form
          className="flex w-full gap-2 sm:w-80"
          onSubmit={(event) => {
            event.preventDefault();
            setQuery(term.trim());
          }}
        >
          <input
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            placeholder={t('catalog.searchPlaceholder')}
            aria-label={t('catalog.searchLabel')}
            className="w-full rounded-full border border-line bg-white px-4 py-2.5 text-sm placeholder:text-ink-400 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/15"
          />
          <button
            type="submit"
            className="shrink-0 rounded-full bg-ink-950 px-4 text-sm font-medium text-white transition-colors hover:bg-ink-900"
          >
            {t('common.search')}
          </button>
        </form>
      </div>

      <div className="mt-10">
        {courses.loading ? (
          <Loading label={t('catalog.loading')} />
        ) : courses.error ? (
          <ErrorState message={courses.error} onRetry={courses.reload} />
        ) : (courses.data ?? []).length === 0 ? (
          <EmptyState title={t('catalog.empty.title')} body={t('catalog.empty.body')} />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {(courses.data ?? []).map((course, index) => (
              <CourseCard key={course.id} course={course} index={index} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
