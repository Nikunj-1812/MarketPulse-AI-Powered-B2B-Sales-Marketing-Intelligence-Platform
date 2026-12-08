import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Bell, LogOut, Menu, User } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { useRealtimeNotifications } from '@/app/providers/SocketProvider';
import { useToast } from '@/app/providers/ToastProvider';
import { RoleBadge } from '@/components/ui/Badges';
import { Button } from '@/components/ui/Button';
import { ThemeToggle } from '@/components/ui/ThemeToggle';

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
  const { unreadCount, connected } = useRealtimeNotifications();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const currentTitle =
    ROUTE_TITLES[location.pathname] ||
    (location.pathname.startsWith('/companies/')
      ? 'Company Account Workspace'
      : location.pathname.startsWith('/campaigns/')
        ? 'Campaign Performance Workspace'
        : 'MarketPulse Workspace');

  const handleLogout = async () => {
    await logout();
    toast.success('Signed out', 'Your session has been closed.');
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-surface px-4 sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label="Open navigation menu"
          onClick={onOpenMobileMenu}
          className="rounded-lg border border-border p-2 text-secondary hover:bg-surface-muted lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div>
          <span className="text-sm font-semibold text-navy">{currentTitle}</span>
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

      <div className="flex items-center gap-2.5 sm:gap-3">
        <ThemeToggle />

        <Link
          to="/notifications"
          aria-label={`Notifications (${unreadCount} unread)`}
          className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-secondary transition hover:bg-surface-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <Bell className="h-4 w-4" aria-hidden="true" />
          {unreadCount > 0 ? (
            <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-semibold text-white tabular-nums">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          ) : null}
        </Link>

        {user ? (
          <div className="hidden items-center gap-2.5 sm:flex">
            <RoleBadge role={user.role} />
            <Link
              to="/profile"
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-ink hover:bg-surface-muted"
            >
              <User className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
              <span>{user.name}</span>
            </Link>
          </div>
        ) : null}

        <Button
          variant="secondary"
          size="sm"
          onClick={handleLogout}
          aria-label="Sign out"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Sign Out</span>
        </Button>
      </div>
    </header>
  );
}
