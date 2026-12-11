import { useEffect, useState } from 'react';
import { ShieldCheck, AlertTriangle } from 'lucide-react';
import { demoRequestsApi } from '@/services/demoRequests.api';
import { useToast } from '@/app/providers/ToastProvider';
import { formatDateTime } from '@/lib/formatters';
import { Badge } from '@/components/ui/Badges';
import { Card } from '@/components/ui/Card';
import {
  EmptyState,
  ErrorState,
  Pagination,
  SearchInput,
  TableSkeleton,
} from '@/components/ui/FeedbackStates';
import { Select } from '@/components/ui/FormControls';

const STATUS_OPTIONS = ['New', 'Reviewed', 'Scheduled', 'Completed', 'Archived'];

export function DemoRequestsTab() {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [state, setState] = useState({
    loading: true,
    items: [],
    responsibleAdmin: null,
    pagination: null,
    error: null,
  });

  useEffect(() => {
    let active = true;
    demoRequestsApi
      .list({
        search: search || undefined,
        status: statusFilter || undefined,
        page,
        limit: 12,
      })
      .then((res) => {
        if (active) {
          setState({
            loading: false,
            items: res.data?.items || [],
            responsibleAdmin: res.data?.responsibleAdmin || null,
            pagination: res.meta?.pagination || null,
            error: null,
          });
        }
      })
      .catch((err) => {
        if (active) {
          setState((p) => ({
            ...p,
            loading: false,
            error: err.message || 'Failed to load Demo Access requests.',
          }));
        }
      });
    return () => {
      active = false;
    };
  }, [search, statusFilter, page, reloadKey]);

  const handleStatusChange = async (id, nextStatus) => {
    try {
      await demoRequestsApi.updateStatus(id, nextStatus);
      toast.success('Request status updated', `Marked as ${nextStatus}`);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast.error('Update failed', err.message);
    }
  };

  return (
    <div className="space-y-4">
      {/* Responsible Receiving Admin Banner */}
      <Card className="p-4">
        {state.responsibleAdmin ? (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 text-navy" />
              <span className="text-secondary">
                Designated Demo Access Recipient:{' '}
                <strong className="text-navy">{state.responsibleAdmin.name}</strong>{' '}
                <span className="font-mono text-ink-muted">
                  (@{state.responsibleAdmin.username})
                </span>
              </span>
            </div>
            <Badge>Routed Directly · Separate from User Approvals</Badge>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-xs text-warning">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              No responsible Admin is configured for Demo Access routing. Requests are logged
              safely with fallback status.
            </span>
          </div>
        )}
      </Card>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 border-b border-border p-4">
          <div className="min-w-[220px] flex-1">
            <SearchInput
              value={search}
              onChange={(v) => {
                setSearch(v);
                setPage(1);
              }}
              placeholder="Search requester name, email, company, or message..."
            />
          </div>
          <div className="w-44">
            <Select
              aria-label="Filter demo requests by status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Statuses</option>
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
          </div>
        </div>

        {state.loading ? (
          <div className="p-4">
            <TableSkeleton rows={5} />
          </div>
        ) : state.error ? (
          <div className="p-6">
            <ErrorState
              message={state.error}
              onRetry={() => setReloadKey((k) => k + 1)}
            />
          </div>
        ) : state.items.length === 0 ? (
          <div className="p-8">
            <EmptyState
              title="No Demo Access requests yet"
              description="Incoming Demo Access requests are routed directly here rather than the user signup approval queue."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-border text-left text-xs">
              <thead>
                <tr className="bg-surface-muted/60 font-semibold uppercase tracking-wider text-ink-muted">
                  <th className="px-4 py-3">Requester &amp; Company</th>
                  <th className="px-4 py-3">Contact Details</th>
                  <th className="px-4 py-3">Requirements / Message</th>
                  <th className="px-4 py-3">Assigned Admin</th>
                  <th className="px-4 py-3">Requested At</th>
                  <th className="px-4 py-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {state.items.map((req) => (
                  <tr key={req._id} className="hover:bg-surface-muted/35">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-navy">{req.requesterName}</p>
                      <p className="text-secondary">{req.companyName}</p>
                    </td>
                    <td className="px-4 py-3 text-secondary">
                      <p className="text-ink">{req.email}</p>
                      <p className="text-ink-muted">{req.phone || '—'}</p>
                    </td>
                    <td className="max-w-xs px-4 py-3 text-secondary">
                      <p className="line-clamp-2">{req.message || 'No additional notes'}</p>
                    </td>
                    <td className="px-4 py-3">
                      {req.assignedAdminName ? (
                        <div>
                          <p className="font-medium text-navy">{req.assignedAdminName}</p>
                          <p className="font-mono text-[11px] text-ink-muted">
                            @{req.assignedAdminUsername}
                          </p>
                        </div>
                      ) : (
                        <Badge>Unassigned (Fallback)</Badge>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-ink-muted">
                      {formatDateTime(req.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="ml-auto w-36">
                        <Select
                          aria-label={`Update status for ${req.requesterName}`}
                          value={req.status}
                          onChange={(e) => handleStatusChange(req._id, e.target.value)}
                        >
                          {STATUS_OPTIONS.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </Select>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {state.pagination ? (
          <div className="border-t border-border px-4 py-3">
            <Pagination pagination={state.pagination} onPageChange={setPage} />
          </div>
        ) : null}
      </Card>
    </div>
  );
}
