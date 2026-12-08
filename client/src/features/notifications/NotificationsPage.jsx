import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck, CheckCircle2, ExternalLink } from 'lucide-react';
import { useRealtimeNotifications } from '@/app/providers/SocketProvider';
import { useToast } from '@/app/providers/ToastProvider';
import { notificationsApi } from '@/services/operations.api';
import { formatDateTime } from '@/lib/formatters';
import { Badge } from '@/components/ui/Badges';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import {
  EmptyState,
  ErrorState,
  PageHeader,
  Pagination,
} from '@/components/ui/FeedbackStates';
import { NotificationListSkeleton } from '@/components/ui/Skeletons';

function resolveEntityRoute(n) {
  if (!n.relatedEntityType || !n.relatedEntityId) return null;
  switch (n.relatedEntityType) {
    case 'Company':
      return `/companies/${n.relatedEntityId}`;
    case 'Campaign':
      return `/campaigns/${n.relatedEntityId}`;
    case 'Lead':
      return '/leads';
    case 'Task':
      return '/tasks';
    default:
      return null;
  }
}

export function NotificationsPage() {
  const toast = useToast();
  const { unreadCount, setUnreadCount, syncNotifications } =
    useRealtimeNotifications();

  const [unreadOnly, setUnreadOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [markingAll, setMarkingAll] = useState(false);

  const [state, setState] = useState({
    loading: true,
    items: [],
    pagination: null,
    error: null,
  });

  useEffect(() => {
    let active = true;
    notificationsApi
      .list({
        unreadOnly: unreadOnly ? 'true' : undefined,
        page,
        limit: 15,
      })
      .then((res) => {
        if (active) {
          setState({
            loading: false,
            items: res.data?.items || [],
            pagination: res.meta?.pagination || null,
            error: null,
          });
          if (typeof res.data?.unreadCount === 'number') {
            setUnreadCount(res.data.unreadCount);
          }
        }
      })
      .catch((err) => {
        if (active) {
          setState((p) => ({
            ...p,
            loading: false,
            error: err.message || 'Could not load notifications.',
          }));
        }
      });
    return () => {
      active = false;
    };
  }, [unreadOnly, page, reloadKey, unreadCount, setUnreadCount]);

  const handleMarkOneRead = async (id) => {
    try {
      const res = await notificationsApi.markRead(id);
      setUnreadCount(res.data.unreadCount);
      setReloadKey((k) => k + 1);
      syncNotifications();
    } catch (err) {
      toast.error('Failed to update notification', err.message);
    }
  };

  const handleMarkAllRead = async () => {
    setMarkingAll(true);
    try {
      await notificationsApi.markAllRead();
      setUnreadCount(0);
      toast.success('All caught up', 'All notifications marked as read.');
      setReloadKey((k) => k + 1);
      syncNotifications();
    } catch (err) {
      toast.error('Action failed', err.message);
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications Center"
        description="Persistent real-time alerts for high-intent accounts, lead assignments, approaching tasks, and campaign milestones."
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant={unreadOnly ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => {
                setState((p) => ({ ...p, loading: true }));
                setUnreadOnly((v) => !v);
                setPage(1);
              }}
            >
              {unreadOnly ? 'Showing Unread Only' : 'Filter Unread'}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={unreadCount === 0}
              loading={markingAll}
              onClick={handleMarkAllRead}
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Mark All Read
            </Button>
          </div>
        }
      />

      {state.error ? (
        <ErrorState
          message={state.error}
          onRetry={() => setReloadKey((k) => k + 1)}
        />
      ) : (
        <Card className="overflow-hidden">
          {state.loading ? (
            <NotificationListSkeleton count={5} />
          ) : state.items.length === 0 ? (
            <EmptyState
              icon={Bell}
              title={
                unreadOnly
                  ? 'No unread notifications'
                  : 'No notifications recorded yet'
              }
              description="High-intent crossovers, lead updates, and due-soon tasks appear here automatically via Socket.IO."
            />
          ) : (
            <ul className="divide-y divide-border">
              {state.items.map((n) => {
                const dest = resolveEntityRoute(n);
                return (
                  <li
                    key={n._id}
                    className={`flex flex-wrap items-start justify-between gap-4 p-4 transition ${
                      n.isRead ? 'bg-surface' : 'bg-primary-soft/50'
                    }`}
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {!n.isRead ? (
                          <Badge className="border-transparent bg-primary text-primary-contrast">
                            New
                          </Badge>
                        ) : null}
                        <span className="text-sm font-semibold text-navy">
                          {n.title}
                        </span>
                      </div>
                      <p className="text-xs text-secondary">{n.message}</p>
                      <p className="text-[11px] text-ink-muted tabular-nums">
                        {formatDateTime(n.createdAt)} ·{' '}
                        {n.type.replaceAll('_', ' ')}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {dest ? (
                        <Link
                          to={dest}
                          onClick={() => {
                            if (!n.isRead) handleMarkOneRead(n._id);
                          }}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-surface px-2.5 text-xs font-medium text-ink hover:bg-surface-muted"
                        >
                          <span>Open</span>
                          <ExternalLink className="h-3 w-3 text-ink-muted" />
                        </Link>
                      ) : null}

                      {!n.isRead ? (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleMarkOneRead(n._id)}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                          Mark Read
                        </Button>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          <Pagination
            pagination={state.pagination}
            onPageChange={(next) => {
              setState((p) => ({ ...p, loading: true }));
              setPage(next);
            }}
          />
        </Card>
      )}
    </div>
  );
}
