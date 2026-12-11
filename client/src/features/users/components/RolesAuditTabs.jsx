import { useEffect, useState } from 'react';
import { Check, Minus } from 'lucide-react';
import { usersApi } from '@/services/users.api';
import { formatDateTime } from '@/lib/formatters';
import { Badge } from '@/components/ui/Badges';
import { Card } from '@/components/ui/Card';
import { Pagination, SearchInput } from '@/components/ui/FeedbackStates';

export function RolesPermissionsTab() {
  const [matrix, setMatrix] = useState(null);

  useEffect(() => {
    let active = true;
    usersApi
      .getRolesPermissions()
      .then((res) => {
        if (active) setMatrix(res.data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  if (!matrix) {
    return (
      <Card className="p-6 text-xs text-ink-muted">
        Loading backend permission matrix...
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden">
      <div className="border-b border-border px-5 py-4">
        <h2 className="text-base font-semibold text-navy">
          Granular RBAC Permission Matrix (Backend Enforced)
        </h2>
        <p className="text-xs text-ink-muted">
          Role privileges are enforced at Express API middleware boundaries.
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-border text-left text-xs">
          <thead>
            <tr className="bg-surface-muted/60 font-semibold uppercase tracking-wider text-ink-muted">
              <th className="px-4 py-3">Permission Key</th>
              {matrix.roles.map((r) => (
                <th key={r} className="px-4 py-3 text-center">
                  {r}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {matrix.permissions.map((perm) => (
              <tr key={perm} className="hover:bg-surface-muted/40">
                <td className="px-4 py-2.5 font-mono font-medium text-navy">{perm}</td>
                {matrix.roles.map((role) => {
                  const granted = (matrix.matrix[role] || []).includes(perm);
                  return (
                    <td key={`${role}-${perm}`} className="px-4 py-2.5 text-center">
                      {granted ? (
                        <Check className="mx-auto h-4 w-4 text-success" aria-label="Granted" />
                      ) : (
                        <Minus className="mx-auto h-4 w-4 text-ink-muted/40" aria-label="Not granted" />
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

export function AuditLogsTab() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [state, setState] = useState({ loading: true, items: [], pagination: null });

  useEffect(() => {
    let active = true;
    usersApi
      .listAuditLogs({ search: search || undefined, page, limit: 15 })
      .then((res) => {
        if (active) {
          setState({
            loading: false,
            items: res.data?.items || [],
            pagination: res.meta?.pagination || null,
          });
        }
      })
      .catch(() => {
        if (active) setState((p) => ({ ...p, loading: false }));
      });
    return () => {
      active = false;
    };
  }, [search, page]);

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
        <div>
          <h2 className="text-base font-semibold text-navy">Immutable Security &amp; Admin Audit Logs</h2>
          <p className="text-xs text-ink-muted">
            Every registration approval, role change, suspension, session revocation, and team edit is recorded.
          </p>
        </div>
        <div className="w-64">
          <SearchInput
            value={search}
            onChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
            placeholder="Filter action, actor, or target..."
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-border text-left text-xs">
          <thead>
            <tr className="bg-surface-muted/60 font-semibold uppercase tracking-wider text-ink-muted">
              <th className="px-4 py-3">Timestamp</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Actor</th>
              <th className="px-4 py-3">Target</th>
              <th className="px-4 py-3">Outcome</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {state.items.map((log) => (
              <tr key={log._id} className="hover:bg-surface-muted/40">
                <td className="whitespace-nowrap px-4 py-3 text-ink-muted">
                  {formatDateTime(log.createdAt)}
                </td>
                <td className="px-4 py-3 font-mono font-semibold text-navy">{log.action}</td>
                <td className="px-4 py-3 text-ink">
                  {log.actorName} <span className="text-ink-muted">({log.actorRole})</span>
                </td>
                <td className="px-4 py-3 text-secondary">{log.targetLabel || '—'}</td>
                <td className="px-4 py-3">
                  <Badge>{log.outcome}</Badge>
                </td>
              </tr>
            ))}
            {!state.loading && state.items.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-ink-muted">
                  No audit log entries match your filter.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      {state.pagination ? (
        <div className="border-t border-border px-4 py-3">
          <Pagination pagination={state.pagination} onPageChange={setPage} />
        </div>
      ) : null}
    </Card>
  );
}
