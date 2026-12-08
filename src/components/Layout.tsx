import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { isDemo } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { Logo } from './Logo';
import { LanguageSwitch } from './LanguageSwitch';
import { NotificationBell, NotificationToast } from './NotificationBell';
import { Button, LinkButton } from './ui/Button';

function navClass({ isActive }: { isActive: boolean }): string {
  return `whitespace-nowrap rounded-full px-3 py-1.5 text-sm transition-colors ${
    isActive ? 'bg-ink-950/[0.06] font-medium text-ink-950' : 'text-ink-500 hover:text-ink-900'
  }`;
}

export function Layout() {
  const { user, status, signOut } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();

  const links = [
    { to: '/courses', label: t('nav.courses'), show: true },
    { to: '/dashboard', label: t('nav.myLearning'), show: Boolean(user) },
    { to: '/orders', label: t('nav.orders'), show: Boolean(user) },
    { to: '/teach', label: t('nav.teaching'), show: Boolean(user) && user?.role !== 'student' },
    { to: '/admin', label: t('nav.admin'), show: user?.role === 'admin' },
  ].filter((link) => link.show);

  return (
    <div className="flex min-h-screen flex-col">
      {isDemo ? (
        <div className="border-b border-brand-100 bg-brand-50/70 print:hidden">
          <p className="shell py-2 text-center text-[12px] text-brand-700">{t('banner.demo')}</p>
        </div>
      ) : null}

      <header className="sticky top-0 z-30 border-b border-line/80 bg-canvas/85 backdrop-blur print:hidden">
        <div className="shell flex h-16 items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-6">
            <Logo />
            <nav className="hidden items-center gap-1 md:flex">
              {links.map((link) => (
                <NavLink key={link.to} to={link.to} className={navClass}>
                  {link.label}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <LanguageSwitch />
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
                  {t('nav.signOut')}
                </Button>
              </>
            ) : status === 'signed-out' ? (
              <>
                {/* The register page links to sign-in, so the phone header keeps one action. */}
                <LinkButton to="/login" variant="ghost" size="sm" className="hidden sm:inline-flex">
                  {t('nav.signIn')}
                </LinkButton>
                <LinkButton to="/register" variant="primary" size="sm">
                  {t('nav.getStarted')}
                </LinkButton>
              </>
            ) : (
              <span className="h-9 w-20" />
            )}
            {status === 'signed-in' && user ? <NotificationBell /> : null}
          </div>
        </div>

        <nav className="shell flex flex-wrap items-center gap-1 pb-3 md:hidden">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} className={navClass}>
              {link.label}
            </NavLink>
          ))}
        </nav>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-line/80 print:hidden">
        <div className="shell flex flex-col gap-4 py-10 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <Logo />
          </div>
          <p className="max-w-md text-[12.5px] leading-6 text-ink-400">{t('footer.body')}</p>
        </div>
      </footer>

      <NotificationToast />
    </div>
  );
}
