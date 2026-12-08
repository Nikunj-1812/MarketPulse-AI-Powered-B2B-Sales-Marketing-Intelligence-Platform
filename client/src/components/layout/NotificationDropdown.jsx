import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Check, CheckCheck, ExternalLink, Loader2 } from 'lucide-react';
import { notificationsApi } from '@/services/operations.api';
import { useRealtimeNotifications } from '@/app/providers/SocketProvider';
import { useToast } from '@/app/providers/ToastProvider';
import { formatDateTime } from '@/lib/formatters';
import { cn } from '@/lib/cn';

function resolveEntityRoute(notification) {
  const id = notification.relatedEntityId;
  switch (notification.relatedEntityType) {
    case 'Company':
      return id ? `/companies/${id}` : '/companies';
    case 'Campaign':
      return id ? `/campaigns/${id}` : '/campaigns';
    case 'Lead':
      return '/leads';
    case 'Task':
      return '/tasks';
    default:
      return null;
  }
}

export function NotificationDropdown() {
  const {
    unreadCount,
    recentNotifications,
    setUnreadCount,
    setRecentNotifications,
    syncNotifications,
  } = useRealtimeNotifications();
  const toast = useToast();

  const [open, setOpen] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [markingAll, setMarkingAll] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const handleOutsideClick = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    window.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('keydown', handleEscape);
    return () => {
      window.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  const handleToggle = () => {
    const nextOpen = !open;
    setOpen(nextOpen);
    if (nextOpen && syncNotifications) {
      syncNotifications();
    }
  };

  const handleMarkRead = async (id) => {
    setBusyId(id);
    try {
      const res = await notificationsApi.markRead(id);
      if (typeof res.data?.unreadCount === 'number') {
        setUnreadCount(res.data.unreadCount);
      } else {
        setUnreadCount((c) => Math.max(0, c - 1));
      }
      setRecentNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
    } catch (err) {
      toast.error('Failed to mark notification read', err.message);
    } finally {
      setBusyId('');
    }
  };

  const handleMarkAllRead = async () => {
    setMarkingAll(true);
    try {
      await notificationsApi.markAllRead();
      setUnreadCount(0);
      setRecentNotifications((prev) =>
        prev.map((n) => ({ ...n, isRead: true }))
      );
    } catch (err) {
      toast.error('Failed to mark all notifications read', err.message);
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={handleToggle}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={`Notifications (${unreadCount} unread)`}
        className="relative inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-border bg-surface text-secondary transition hover:bg-surface-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <Bell className="h-4 w-4" aria-hidden="true" />
        {unreadCount > 0 ? (
          <span
            data-testid="unread-badge"
            className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-semibold text-white tabular-nums"
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        ) : null}
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label="Notifications panel"
          className="absolute right-0 z-50 mt-2 w-[min(23rem,calc(100vw-1.5rem))] overflow-hidden rounded-xl border border-border bg-surface shadow-xl"
        >
          {/* Panel Header */}
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-navy">
                Notifications
              </span>
              {unreadCount > 0 ? (
                <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[11px] font-semibold text-navy tabular-nums">
                  {unreadCount} unread
                </span>
              ) : null}
            </div>

            {unreadCount > 0 ? (
              <button
                type="button"
                onClick={handleMarkAllRead}
                disabled={markingAll}
                className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-secondary transition hover:bg-surface-muted hover:text-navy disabled:opacity-50"
              >
                {markingAll ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>Mark All as Read</span>
              </button>
            ) : null}
          </div>

          {/* Notification Items List */}
          <div className="max-h-80 overflow-y-auto divide-y divide-border">
            {recentNotifications.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <Bell
                  className="mx-auto h-6 w-6 text-ink-muted/60"
                  aria-hidden="true"
                />
                <p className="mt-2 text-xs font-medium text-navy">
                  No notifications yet
                </p>
                <p className="mt-0.5 text-[11px] text-ink-muted">
                  Real-time lead, intent, task, and campaign alerts appear here.
                </p>
              </div>
            ) : (
              recentNotifications.map((n) => {
                const dest = resolveEntityRoute(n);
                const isBusy = busyId === n._id;
                return (
                  <div
                    key={n._id}
                    className={cn(
                      'flex items-start gap-2.5 px-4 py-3 transition-colors',
                      n.isRead
                        ? 'bg-surface hover:bg-surface-muted/40'
                        : 'bg-primary-soft/70 hover:bg-primary-soft'
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        'mt-1.5 h-2 w-2 shrink-0 rounded-full',
                        n.isRead ? 'bg-transparent' : 'bg-emerald-500'
                      )}
                    />

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <p
                          className={cn(
                            'text-xs leading-snug text-navy',
                            !n.isRead ? 'font-semibold' : 'font-medium'
                          )}
                        >
                          {n.title}
                        </p>
                      </div>
                      <p className="line-clamp-2 text-[11px] leading-relaxed text-secondary">
                        {n.message}
                      </p>
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                        <span className="text-[10px] text-ink-muted tabular-nums">
                          {formatDateTime(n.createdAt)}
                        </span>

                        <div className="flex items-center gap-2">
                          {dest ? (
                            <Link
                              to={dest}
                              onClick={() => setOpen(false)}
                              className="inline-flex items-center gap-0.5 text-[11px] font-medium text-secondary hover:text-navy hover:underline"
                            >
                              <span>Open</span>
                              <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                            </Link>
                          ) : null}

                          {!n.isRead ? (
                            <button
                              type="button"
                              onClick={() => handleMarkRead(n._id)}
                              disabled={isBusy}
                              className="inline-flex cursor-pointer items-center gap-1 rounded border border-border bg-surface px-1.5 py-0.5 text-[11px] font-medium text-navy transition hover:bg-surface-muted disabled:opacity-50"
                            >
                              {isBusy ? (
                                <Loader2 className="h-2.5 w-2.5 animate-spin" aria-hidden="true" />
                              ) : (
                                <Check className="h-2.5 w-2.5" aria-hidden="true" />
                              )}
                              <span>Mark as Read</span>
                            </button>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer link to full history page */}
          <div className="border-t border-border bg-surface-muted/40 px-4 py-2 text-center">
            <Link
              to="/notifications"
              onClick={() => setOpen(false)}
              className="text-xs font-medium text-secondary hover:text-navy hover:underline"
            >
              View full notification history
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}
