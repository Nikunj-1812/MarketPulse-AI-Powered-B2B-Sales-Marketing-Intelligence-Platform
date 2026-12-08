import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Bell, ChevronDown, LogOut, Menu, User, UserCircle } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { useRealtimeNotifications } from '@/app/providers/SocketProvider';
import { useToast } from '@/app/providers/ToastProvider';
import { RoleBadge } from '@/components/ui/Badges';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { NotificationDropdown } from '@/components/layout/NotificationDropdown';
import { cn } from '@/lib/cn';

const ROUTE_TITLES = {
  '/dashboard': 'Executive Analytics Dashboard',
  '/companies': 'Target Companies & Intent',
  '/contacts': 'Stakeholder Contacts',
  '/leads': 'Sales Leads & Pipeline',
  '/campaigns': 'ABM Marketing Campaigns',
  '/tasks': 'Follow-up Tasks',
  '/notifications': 'Notifications Center',
  '/users': 'User & Role Administration',
  '/profile': 'Account Profile & Security',
};

export function AppTopbar({ onOpenMobileMenu }) {
  const { user, logout } = useAuth();
  const { connected } = useRealtimeNotifications();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef(null);

  useEffect(() => {
    if (!accountOpen) return undefined;
    const handleOutside = (e) => {
      if (accountRef.current && !accountRef.current.contains(e.target)) {
        setAccountOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        setAccountOpen(false);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEscape);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [accountOpen]);

  const currentTitle =
    ROUTE_TITLES[location.pathname] ||
    (location.pathname.startsWith('/companies/')
      ? 'Company Account Workspace'
      : location.pathname.startsWith('/campaigns/')
        ? 'Campaign Performance Workspace'
        : 'MarketPulse Workspace');

  const handleLogout = async () => {
    setAccountOpen(false);
    await logout();
    toast.success('Signed out', 'Your session has been closed.');
    navigate('/login');
  };

  return (
    <header className="z-30 flex h-16 shrink-0 items-center justify-between border-b border-border bg-surface px-4 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          aria-label="Open navigation menu"
          onClick={onOpenMobileMenu}
          className="rounded-lg border border-border p-2 text-secondary hover:bg-surface-muted lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          <span className="block truncate text-sm font-semibold text-navy">
            {currentTitle}
          </span>
          <div className="flex items-center gap-2 text-[11px] text-ink-muted">
            <span>
              Realtime:{' '}
              <strong className={connected ? 'text-success' : 'text-ink-muted'}>
                {connected ? 'Live' : 'Standby'}
              </strong>
            </span>
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
        <ThemeToggle />

        <NotificationDropdown />

        {user ? (
          <div ref={accountRef} className="relative">
            <button
              type="button"
              onClick={() => setAccountOpen((v) => !v)}
              aria-expanded={accountOpen}
              aria-haspopup="menu"
              aria-label="Account menu"
              className={cn(
                'inline-flex h-9 cursor-pointer items-center gap-2 rounded-[10px] border border-border bg-surface px-2.5 text-xs font-medium text-ink shadow-2xs transition-colors hover:bg-surface-muted focus-visible:border-[#22C55E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22C55E]/30',
                accountOpen && 'border-[#22C55E] ring-2 ring-[#22C55E]/25'
              )}
            >
              <User className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
              <span className="hidden max-w-28 truncate sm:inline">
                {user.name}
              </span>
              <span className="hidden md:inline-flex">
                <RoleBadge role={user.role} />
              </span>
              <ChevronDown
                className={cn(
                  'h-3.5 w-3.5 text-ink-muted transition-transform duration-200',
                  accountOpen && 'rotate-180 text-emerald-600 dark:text-[#22C55E]'
                )}
                aria-hidden="true"
              />
            </button>

            {accountOpen ? (
              <div
                role="menu"
                aria-label="Profile and account actions"
                className="absolute right-0 z-50 mt-2 w-56 rounded-xl border border-border bg-surface p-1.5 shadow-xl animate-[dropdownIn_140ms_ease-out] dark:border-[#303030] dark:bg-[#191919]"
              >
                <div className="border-b border-border px-2.5 py-2">
                  <p className="truncate text-xs font-semibold text-navy">
                    {user.name}
                  </p>
                  <p className="truncate text-[11px] text-ink-muted">
                    {user.email || user.role}
                  </p>
                </div>

                <div className="mt-1 space-y-0.5">
                  <Link
                    to="/profile"
                    role="menuitem"
                    onClick={() => setAccountOpen(false)}
                    className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-ink transition-colors hover:bg-surface-muted dark:hover:bg-[#242424]"
                  >
                    <UserCircle className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                    <span>My Profile &amp; Security</span>
                  </Link>
                  <Link
                    to="/notifications"
                    role="menuitem"
                    onClick={() => setAccountOpen(false)}
                    className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-ink transition-colors hover:bg-surface-muted dark:hover:bg-[#242424]"
                  >
                    <Bell className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                    <span>Notification History</span>
                  </Link>
                </div>

                <div className="mt-1 border-t border-border pt-1">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    aria-label="Sign out"
                    className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-danger transition-colors hover:bg-danger-bg"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </header>
  );
}
