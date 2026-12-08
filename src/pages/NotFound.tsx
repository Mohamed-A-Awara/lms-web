import { LinkButton } from '@/components/ui/Button';

export function NotFound() {
  return (
    <div className="shell py-24 text-center">
      <p className="eyebrow">404</p>
      <h1 className="mt-3 text-3xl font-semibold">That page is not here.</h1>
      <p className="mx-auto mt-2 max-w-sm text-[14px] leading-7 text-ink-500">
        The link may be old, or the course may have been taken down.
      </p>
      <div className="mt-7 flex justify-center">
        <LinkButton to="/courses">Browse courses</LinkButton>
      </div>
    </div>
  );
}
