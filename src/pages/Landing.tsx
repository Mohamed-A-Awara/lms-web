import { useAsync } from '@/lib/useAsync';
import { api } from '@/lib/api';
import { CourseCard } from '@/components/CourseCard';
import { LinkButton } from '@/components/ui/Button';
import { Loading } from '@/components/ui/States';

const pillars = [
  {
    title: 'Courses that are actually structured',
    body: 'Lessons in order, progress that follows you, and a roster the instructor can read at a glance.',
  },
  {
    title: 'Quizzes graded on the server',
    body: 'Answers never reach the browser. Submit, and the score comes back computed from the stored key.',
  },
  {
    title: 'Roles that mean something',
    body: 'A student, an instructor and an admin see three different apps built from the same endpoints.',
  },
];

const steps = [
  { number: '01', title: 'Pick a course', body: 'Six courses, published and open.' },
  { number: '02', title: 'Work the lessons', body: 'Tick each one off; progress saves as you go.' },
  { number: '03', title: 'Prove it', body: 'Take the quiz and see exactly what you missed.' },
];

export function Landing() {
  const courses = useAsync(() => api.listCourses(), []);
  const catalog = courses.data ?? [];
  const featured = catalog.slice(0, 3);
  const totals = {
    courses: catalog.length,
    lessons: catalog.reduce((sum, course) => sum + course.lessonsCount, 0),
    instructors: new Set(catalog.map((course) => course.instructorName)).size,
  };

  return (
    <>
      <section className="shell rise pt-16 pb-20 sm:pt-24">
        <p className="eyebrow">Northlight</p>
        <h1 className="display mt-4 max-w-3xl">
          A learning platform that grades what you actually learned.
        </h1>
        <p className="mt-6 max-w-xl text-[16.5px] leading-8 text-ink-500">
          Browse courses, work through the lessons at your own pace, and check yourself with quizzes
          marked on the server. Instructors see who is moving and who is stuck.
        </p>
        <div className="mt-9 flex flex-wrap items-center gap-3">
          <LinkButton to="/courses" size="lg">
            Browse courses
          </LinkButton>
          <LinkButton to="/register" variant="secondary" size="lg">
            Create an account
          </LinkButton>
        </div>

        <dl className="mt-16 grid max-w-2xl grid-cols-3 gap-6 border-t border-line pt-8">
          {[
            [String(totals.courses), 'courses published'],
            [String(totals.lessons), 'lessons written'],
            [String(totals.instructors), 'instructors teaching'],
          ].map(([value, label]) => (
            <div key={label}>
              <dt className="text-2xl font-semibold text-ink-950">{value}</dt>
              <dd className="mt-1 text-[12.5px] text-ink-400">{label}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="border-y border-line bg-white/60">
        <div className="shell grid gap-10 py-16 sm:grid-cols-3">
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
            <p className="eyebrow">Catalog</p>
            <h2 className="mt-3 text-2xl font-semibold sm:text-3xl">Start with one of these</h2>
          </div>
          <LinkButton to="/courses" variant="secondary" size="sm" className="shrink-0">
            All courses
          </LinkButton>
        </div>

        {courses.loading ? (
          <Loading label="Loading the catalog" />
        ) : (
          <div className="mt-9 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((course, index) => (
              <CourseCard key={course.id} course={course} index={index} />
            ))}
          </div>
        )}
      </section>

      <section className="border-t border-line bg-white/60">
        <div className="shell grid gap-8 py-16 sm:grid-cols-3">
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
          <h2 className="text-2xl font-semibold text-white sm:text-3xl">
            Two minutes to see the whole thing.
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-[14.5px] leading-7 text-brand-100/80">
            Sign in as a student to work through a course, or as an instructor to read a roster and
            a quiz report.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <LinkButton to="/login" size="lg" className="!bg-white !text-brand-900 hover:!bg-brand-50">
              Try the demo
            </LinkButton>
          </div>
        </div>
      </section>
    </>
  );
}
