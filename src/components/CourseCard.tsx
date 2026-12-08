import { Link } from 'react-router-dom';
import { useI18n } from '@/lib/i18n';
import type { Course } from '@/lib/types';

const swatches = ['bg-brand-50', 'bg-amber-400/10', 'bg-ink-950/[0.04]'];

export function CourseCard({ course, index = 0 }: { course: Course; index?: number }) {
  const { t, tn, money } = useI18n();

  return (
    <Link
      to={`/courses/${course.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-ink-400/40 hover:shadow-lift"
    >
      <div className={`relative h-28 ${swatches[index % swatches.length]}`}>
        <span className="absolute bottom-3 start-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-500">
          {tn('count.lessons', course.lessonsCount)}
        </span>
        <svg
          viewBox="0 0 120 60"
          className="absolute end-0 top-0 h-full w-2/5 text-brand-600/20"
          fill="none"
          aria-hidden="true"
        >
          <path d="M10 55 45 25 70 42 110 8" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 dir="auto" className="text-[15.5px] font-semibold leading-6 text-ink-950 group-hover:text-brand-700">
          {course.title}
        </h3>
        <p dir="auto" className="mt-2 line-clamp-2 text-[13.5px] leading-6 text-ink-500">
          {course.description}
        </p>
        <div className="mt-auto flex items-end justify-between gap-3 pt-5">
          <span className="text-[12.5px] text-ink-400">{course.instructorName}</span>
          <span
            className={`text-[13.5px] font-semibold tabular-nums ${
              course.price > 0 ? 'text-ink-950' : 'text-brand-600'
            }`}
          >
            {course.price > 0 ? money(course.price, course.currency) : t('price.free')}
          </span>
        </div>
      </div>
    </Link>
  );
}
