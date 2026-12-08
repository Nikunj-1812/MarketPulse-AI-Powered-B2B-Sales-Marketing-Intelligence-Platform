import { NavLink } from 'react-router-dom';
import {
  Bell,
  Building2,
  CheckSquare,
  Contact,
  ExternalLink,
  LayoutDashboard,
  Megaphone,
  ShieldCheck,
  Target,
  UserCircle,
  X,
} from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { useRealtimeNotifications } from '@/app/providers/SocketProvider';
import { ROLES } from '@/lib/constants';
import { cn } from '@/lib/cn';
import { BrandLogo } from '@/components/ui/BrandLogo';

const NAV_ITEMS = [
  {
    to: '/dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
    roles: [ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_REP, ROLES.MARKETING_MANAGER],
  },
  {
    to: '/companies',
    label: 'Companies',
    icon: Building2,
    roles: [ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_REP, ROLES.MARKETING_MANAGER],
  },
  {
    to: '/contacts',
    label: 'Contacts',
    icon: Contact,
    roles: [ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_REP, ROLES.MARKETING_MANAGER],
  },
  {
    to: '/leads',
    label: 'Leads & Pipeline',
    icon: Target,
    roles: [ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_REP, ROLES.MARKETING_MANAGER],
  },
  {
    to: '/campaigns',
    label: 'Campaigns',
    icon: Megaphone,
    roles: [ROLES.ADMIN, ROLES.MARKETING_MANAGER, ROLES.SALES_MANAGER],
  },
  {
    to: '/tasks',
    label: 'Tasks',
    icon: CheckSquare,
    roles: [ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_REP, ROLES.MARKETING_MANAGER],
  },
  {
    to: '/notifications',
    label: 'Notifications',
    icon: Bell,
    roles: [ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_REP, ROLES.MARKETING_MANAGER],
    showUnread: true,
  },
  {
    to: '/users',
    label: 'User Management',
    icon: ShieldCheck,
    roles: [ROLES.ADMIN],
  },
  {
    to: '/profile',
    label: 'My Profile',
    icon: UserCircle,
    roles: [ROLES.ADMIN, ROLES.SALES_MANAGER, ROLES.SALES_REP, ROLES.MARKETING_MANAGER],
  },
];

export function AppSidebar({ mobileOpen, onCloseMobile }) {
  const { user } = useAuth();
  const { unreadCount } = useRealtimeNotifications();
  const demoSiteUrl = import.meta.env.VITE_DEMO_SITE_URL || 'http://localhost:5174';

  const visibleItems = NAV_ITEMS.filter(
    (item) => user && item.roles.includes(user.role)
  );

  const navContent = (
    <div className="flex h-full flex-col border-r border-sidebar-border bg-sidebar-bg text-sidebar-text">
      <div className="flex h-16 items-center justify-between border-b border-sidebar-border px-5">
        <div className="flex items-center gap-2.5">
          <BrandLogo size="sm" className="border-sidebar-border" />
          <div>
            <span className="block text-sm font-semibold tracking-tight text-sidebar-text">
              MarketPulse
            </span>
            <span className="block text-[11px] text-sidebar-muted">
              ABM &amp; Sales Intelligence
            </span>
          </div>
        </div>
        {onCloseMobile ? (
          <button
            type="button"
            aria-label="Close navigation drawer"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-sidebar-muted hover:bg-sidebar-surface hover:text-sidebar-text lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        ) : null}
      </div>

      <nav aria-label="Main navigation" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {visibleItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onCloseMobile}
              className={({ isActive }) =>
                cn(
                  'flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                  isActive
                    ? 'bg-sidebar-text text-sidebar-bg font-semibold shadow-2xs'
                    : 'text-sidebar-muted hover:bg-sidebar-surface hover:text-sidebar-text'
                )
              }
            >
              <span className="flex items-center gap-2.5">
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </span>
              {item.showUnread && unreadCount > 0 ? (
                <span className="rounded-full bg-red-600 px-1.5 py-0.5 text-[11px] font-semibold text-white tabular-nums">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              ) : null}
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-sidebar-border p-4">
        <a
          href={demoSiteUrl}
          target="_blank"
          rel="noreferrer"
          className="flex items-center justify-between rounded-lg border border-sidebar-border bg-sidebar-surface px-3 py-2.5 text-xs font-medium text-sidebar-text transition hover:border-sidebar-muted"
        >
          <span>Open Demo ERP Website</span>
          <ExternalLink className="h-3.5 w-3.5 text-sidebar-muted" aria-hidden="true" />
        </a>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden w-64 shrink-0 lg:block">{navContent}</aside>

      {mobileOpen ? (
        <div
          className="fixed inset-0 z-40 flex bg-black/60 lg:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) onCloseMobile();
          }}
        >
          <aside className="h-full w-64 max-w-[82vw] shadow-2xl">{navContent}</aside>
        </div>
      ) : null}
    </>
  );
}
