import { useAsync } from '@/lib/useAsync';
import { api } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { CourseCard } from '@/components/CourseCard';
import { LinkButton } from '@/components/ui/Button';
import { Loading } from '@/components/ui/States';

export function Landing() {
  const { t } = useI18n();
  const courses = useAsync(() => api.listCourses(), []);
  const catalog = courses.data ?? [];
  const featured = catalog.slice(0, 3);
  const totals = {
    courses: catalog.length,
    lessons: catalog.reduce((sum, course) => sum + course.lessonsCount, 0),
    instructors: new Set(catalog.map((course) => course.instructorName)).size,
  };

  const pillars = [
    { title: t('landing.pillar1.title'), body: t('landing.pillar1.body') },
    { title: t('landing.pillar2.title'), body: t('landing.pillar2.body') },
    { title: t('landing.pillar3.title'), body: t('landing.pillar3.body') },
    { title: t('landing.pillar4.title'), body: t('landing.pillar4.body') },
  ];

  const steps = [
    { number: '01', title: t('landing.step1.title'), body: t('landing.step1.body') },
    { number: '02', title: t('landing.step2.title'), body: t('landing.step2.body') },
    { number: '03', title: t('landing.step3.title'), body: t('landing.step3.body') },
    { number: '04', title: t('landing.step4.title'), body: t('landing.step4.body') },
  ];

  return (
    <>
      <section className="shell rise pb-20 pt-16 sm:pt-24">
        <p className="eyebrow">{t('landing.eyebrow')}</p>
        <h1 className="display mt-4 max-w-3xl">{t('landing.title')}</h1>
        <p className="mt-6 max-w-xl text-[16.5px] leading-8 text-ink-500">{t('landing.body')}</p>
        <div className="mt-9 flex flex-wrap items-center gap-3">
          <LinkButton to="/courses" size="lg">
            {t('landing.browse')}
          </LinkButton>
          <LinkButton to="/register" variant="secondary" size="lg">
            {t('landing.createAccount')}
          </LinkButton>
        </div>

        <dl className="mt-16 grid max-w-2xl grid-cols-3 gap-6 border-t border-line pt-8">
          {[
            [String(totals.courses), t('landing.stat.courses')],
            [String(totals.lessons), t('landing.stat.lessons')],
            [String(totals.instructors), t('landing.stat.instructors')],
          ].map(([value, label]) => (
            <div key={label}>
              <dt className="text-2xl font-semibold text-ink-950">{value}</dt>
              <dd className="mt-1 text-[12.5px] text-ink-400">{label}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="border-y border-line bg-white/60">
        <div className="shell grid gap-8 py-16 sm:grid-cols-2 lg:grid-cols-4">
          {pillars.map((pillar) => (
            <div key={pillar.title}>
              <h2 className="text-[15px] font-semibold text-ink-950">{pillar.title}</h2>
              <p className="mt-2 text-[13.5px] leading-7 text-ink-500">{pillar.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="shell py-20">
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow">{t('landing.catalog.eyebrow')}</p>
            <h2 className="mt-3 text-2xl font-semibold sm:text-3xl">{t('landing.catalog.title')}</h2>
          </div>
          <LinkButton to="/courses" variant="secondary" size="sm" className="shrink-0">
            {t('landing.catalog.all')}
          </LinkButton>
        </div>

        {courses.loading ? (
          <Loading label={t('landing.catalog.loading')} />
        ) : (
          <div className="mt-9 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((course, index) => (
              <CourseCard key={course.id} course={course} index={index} />
            ))}
          </div>
        )}
      </section>

      <section className="border-t border-line bg-white/60">
        <div className="shell grid gap-8 py-16 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step) => (
            <div key={step.number} className="flex gap-4">
              <span className="mt-0.5 text-[12px] font-semibold tabular-nums text-brand-600">
                {step.number}
              </span>
              <div>
                <h3 className="text-[15px] font-semibold text-ink-950">{step.title}</h3>
                <p className="mt-1.5 text-[13.5px] leading-7 text-ink-500">{step.body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="shell py-20">
        <div className="rounded-3xl bg-brand-900 px-8 py-14 text-center sm:px-16">
          <h2 className="text-2xl font-semibold text-white sm:text-3xl">{t('landing.cta.title')}</h2>
          <p className="mx-auto mt-3 max-w-xl text-[14.5px] leading-7 text-brand-100/80">
            {t('landing.cta.body')}
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <LinkButton to="/login" size="lg" className="!bg-white !text-brand-900 hover:!bg-brand-50">
              {t('landing.cta.button')}
            </LinkButton>
          </div>
        </div>
      </section>
    </>
  );
}
