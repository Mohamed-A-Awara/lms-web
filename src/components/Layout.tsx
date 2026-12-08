import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { isDemo } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Logo } from './Logo';
import { Button, LinkButton } from './ui/Button';

function navClass({ isActive }: { isActive: boolean }): string {
  return `rounded-full px-3 py-1.5 text-sm transition-colors ${
    isActive ? 'bg-ink-950/[0.06] font-medium text-ink-950' : 'text-ink-500 hover:text-ink-900'
  }`;
}

export function Layout() {
  const { user, status, signOut } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="flex min-h-screen flex-col">
      {isDemo ? (
        <div className="border-b border-brand-100 bg-brand-50/70">
          <p className="shell py-2 text-center text-[12px] text-brand-700">
            This is a live demo running on sample data. Nothing you do here is saved.
          </p>
        </div>
      ) : null}

      <header className="sticky top-0 z-30 border-b border-line/80 bg-canvas/85 backdrop-blur">
        <div className="shell flex h-16 items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Logo />
            <nav className="hidden items-center gap-1 sm:flex">
              <NavLink to="/courses" className={navClass}>
                Courses
              </NavLink>
              {user ? (
                <NavLink to="/dashboard" className={navClass}>
                  My learning
                </NavLink>
              ) : null}
              {user && user.role !== 'student' ? (
                <NavLink to="/teach" className={navClass}>
                  Teaching
                </NavLink>
              ) : null}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            {status === 'signed-in' && user ? (
              <>
                <span className="hidden text-[13px] text-ink-500 sm:inline">{user.name}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    void signOut().then(() => navigate('/'));
                  }}
                >
                  Sign out
                </Button>
              </>
            ) : status === 'signed-out' ? (
              <>
                <LinkButton to="/login" variant="ghost" size="sm">
                  Sign in
                </LinkButton>
                <LinkButton to="/register" variant="primary" size="sm">
                  Get started
                </LinkButton>
              </>
            ) : (
              <span className="h-9 w-24" />
            )}
          </div>
        </div>
        <nav className="shell flex items-center gap-1 pb-3 sm:hidden">
          <NavLink to="/courses" className={navClass}>
            Courses
          </NavLink>
          {user ? (
            <NavLink to="/dashboard" className={navClass}>
              My learning
            </NavLink>
          ) : null}
          {user && user.role !== 'student' ? (
            <NavLink to="/teach" className={navClass}>
              Teaching
            </NavLink>
          ) : null}
        </nav>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-line/80">
        <div className="shell flex flex-col gap-4 py-10 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <Logo />
          </div>
          <p className="max-w-md text-[12.5px] leading-6 text-ink-400">
            A full-stack demo: React and TypeScript on the front, a Node API with JWT auth and
            graded quizzes behind it.
          </p>
        </div>
      </footer>
    </div>
  );
}
