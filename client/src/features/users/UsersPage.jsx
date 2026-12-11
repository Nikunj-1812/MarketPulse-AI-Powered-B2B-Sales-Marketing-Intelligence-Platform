import { useEffect, useState } from 'react';
import {
  Activity,
  Ban,
  CheckCircle2,
  KeyRound,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { useToast } from '@/app/providers/ToastProvider';
import { useDebounce } from '@/hooks/useDebounce';
import { usersApi } from '@/services/users.api';
import { teamsApi } from '@/services/teams.api';
import { ALL_ROLES } from '@/lib/constants';
import { formatDateTime } from '@/lib/formatters';
import { Badge, RoleBadge } from '@/components/ui/Badges';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import {
  EmptyState,
  ErrorState,
  PageHeader,
  Pagination,
  SearchInput,
  TableSkeleton,
} from '@/components/ui/FeedbackStates';
import { Select } from '@/components/ui/FormControls';
import { ConfirmDialog } from '@/components/ui/Modal';
import {
  ApproveUserModal,
  RejectUserModal,
  TokenNoticeModal,
  UserActivityModal,
  UserFormModal,
} from './components/UserModals';
import { TeamsTab } from './components/TeamsTab';
import { AuditLogsTab, RolesPermissionsTab } from './components/RolesAuditTabs';
import { DemoRequestsTab } from './components/DemoRequestsTab';

const TABS = [
  { id: 'all', label: 'All Users', statusFilter: '' },
  { id: 'pending', label: 'Pending Approvals', statusFilter: 'Pending Approval' },
  { id: 'demo-requests', label: 'Demo Access Requests' },
  { id: 'active', label: 'Active Users', statusFilter: 'Active' },
  { id: 'suspended', label: 'Suspended Users', statusFilter: 'Suspended' },
  { id: 'rejected', label: 'Rejected Applications', statusFilter: 'Rejected' },
  { id: 'teams', label: 'Teams' },
  { id: 'roles', label: 'Roles & Permissions' },
  { id: 'audit', label: 'Audit Logs' },
];

export function UsersPage() {
  const { user: currentUser } = useAuth();
  const toast = useToast();

  const [activeTab, setActiveTab] = useState('all');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [roleFilter, setRoleFilter] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);

  const [state, setState] = useState({
    loading: true,
    items: [],
    summary: null,
    pagination: null,
    error: null,
  });
  const [teams, setTeams] = useState([]);

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [approvingUser, setApprovingUser] = useState(null);
  const [rejectingUser, setRejectingUser] = useState(null);
  const [activityModal, setActivityModal] = useState({ open: false, loading: false, data: null });
  const [tokenNotice, setTokenNotice] = useState({ open: false, title: '', token: '', email: '' });
  const [confirmDeactivate, setConfirmDeactivate] = useState(null);
  const [actionBusy, setActionBusy] = useState(false);

  const currentTabConfig = TABS.find((t) => t.id === activeTab) || TABS[0];
  const isUserListTab = !['teams', 'roles', 'audit', 'demo-requests'].includes(activeTab);

  useEffect(() => {
    let active = true;
    teamsApi
      .list()
      .then((res) => {
        if (active) setTeams(res.data?.items || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [reloadKey]);

  useEffect(() => {
    if (!isUserListTab) return undefined;
    let active = true;
    usersApi
      .list({
        search: debouncedSearch || undefined,
        role: roleFilter || undefined,
        status: currentTabConfig.statusFilter || undefined,
        sortBy,
        page,
        limit: 12,
      })
      .then((res) => {
        if (active) {
          setState({
            loading: false,
            items: res.data?.items || [],
            summary: res.data?.summary || null,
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
            error: err.message || 'Failed to load users.',
          }));
        }
      });
    return () => {
      active = false;
    };
  }, [isUserListTab, debouncedSearch, roleFilter, currentTabConfig.statusFilter, sortBy, page, reloadKey]);

  const refresh = () => setReloadKey((k) => k + 1);

  const handleSaveUser = async (payload) => {
    setActionBusy(true);
    try {
      if (editingUser) {
        await usersApi.update(editingUser._id, payload);
        toast.success('User updated', `${payload.name} (${payload.role})`);
      } else {
        const res = await usersApi.invite(payload);
        toast.success('Invitation created', `${payload.name} (${payload.role})`);
        if (res.data?.manualActivationToken) {
          setTokenNotice({
            open: true,
            title: 'User Invitation Token',
            token: res.data.manualActivationToken,
            email: payload.email,
          });
        }
      }
      setFormModalOpen(false);
      setEditingUser(null);
      refresh();
    } catch (err) {
      toast.error('Operation failed', err.message);
    } finally {
      setActionBusy(false);
    }
  };

  const handleApprove = async (payload) => {
    if (!approvingUser) return;
    setActionBusy(true);
    try {
      const res = await usersApi.approve(approvingUser._id, payload);
      toast.success('Application approved', `${approvingUser.name} assigned ${payload.role}.`);
      const emailTarget = approvingUser.email;
      setApprovingUser(null);
      if (res.data?.manualActivationToken) {
        setTokenNotice({
          open: true,
          title: 'Account Activation Token Issued',
          token: res.data.manualActivationToken,
          email: emailTarget,
        });
      }
      refresh();
    } catch (err) {
      toast.error('Approval failed', err.message);
    } finally {
      setActionBusy(false);
    }
  };

  const handleReject = async (payload) => {
    if (!rejectingUser) return;
    setActionBusy(true);
    try {
      await usersApi.reject(rejectingUser._id, payload);
      toast.success('Application rejected', `${rejectingUser.name} has been rejected.`);
      setRejectingUser(null);
      refresh();
    } catch (err) {
      toast.error('Rejection failed', err.message);
    } finally {
      setActionBusy(false);
    }
  };

  const handleRestore = async (u) => {
    try {
      await usersApi.restore(u._id);
      toast.success('Application restored', `${u.name} moved back to Pending Approval.`);
      refresh();
    } catch (err) {
      toast.error('Restore failed', err.message);
    }
  };

  const handleToggleSuspend = async (u) => {
    const nextStatus = u.status === 'Suspended' || u.status === 'Deactivated' || u.status === 'Inactive'
      ? 'Active'
      : 'Suspended';
    try {
      await usersApi.changeStatus(u._id, {
        status: nextStatus,
        reason: nextStatus === 'Suspended' ? 'Suspended by Administrator' : '',
      });
      toast.success(`User ${nextStatus}`, `${u.name} is now ${nextStatus}.`);
      refresh();
    } catch (err) {
      toast.error('Status update failed', err.message);
    }
  };

  const handleRevokeSessions = async (u) => {
    try {
      await usersApi.revokeSessions(u._id);
      toast.success('Sessions revoked', `All active sessions for ${u.name} were terminated.`);
    } catch (err) {
      toast.error('Unable to revoke sessions', err.message);
    }
  };

  const handleResendInvite = async (u) => {
    try {
      const res = await usersApi.resendInvitation(u._id);
      toast.success('Activation token refreshed', `Issued new link for ${u.name}.`);
      if (res.data?.manualActivationToken) {
        setTokenNotice({
          open: true,
          title: 'Refreshed Activation Token',
          token: res.data.manualActivationToken,
          email: u.email,
        });
      }
    } catch (err) {
      toast.error('Unable to resend invitation', err.message);
    }
  };

  const openActivity = async (u) => {
    setActivityModal({ open: true, loading: true, data: null });
    try {
      const res = await usersApi.getActivity(u._id);
      setActivityModal({ open: true, loading: false, data: res.data });
    } catch (err) {
      setActivityModal({ open: false, loading: false, data: null });
      toast.error('Unable to load activity', err.message);
    }
  };

  const handleDeactivate = async () => {
    if (!confirmDeactivate) return;
    setActionBusy(true);
    try {
      await usersApi.remove(confirmDeactivate._id);
      toast.success('Account deactivated/removed', confirmDeactivate.name);
      setConfirmDeactivate(null);
      refresh();
    } catch (err) {
      toast.error('Operation failed', err.message);
    } finally {
      setActionBusy(false);
    }
  };

  const managersList = state.items.filter((u) => u.status === 'Active');

  return (
    <div className="space-y-6">
      <PageHeader
        title="Enterprise User Administration"
        description="Manage registration approvals, RBAC roles, teams, account status, and audit trails."
        actions={
          <Button
            onClick={() => {
              setEditingUser(null);
              setFormModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Invite User
          </Button>
        }
      />

      {/* Admin Summary KPIs */}
      {state.summary ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {[
            { label: 'Total Users', value: state.summary.totalUsers },
            { label: 'Pending Approvals', value: state.summary.pendingApprovals },
            { label: 'Active Users', value: state.summary.activeUsers },
            { label: 'Suspended Users', value: state.summary.suspendedUsers },
            { label: 'Rejected Applications', value: state.summary.rejectedUsers },
          ].map((kpi) => (
            <Card key={kpi.label} className="p-4">
              <p className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                {kpi.label}
              </p>
              <p className="mt-1.5 text-2xl font-bold text-navy tabular-nums">
                {kpi.value}
              </p>
            </Card>
          ))}
        </div>
      ) : null}

      {/* Enterprise Navigation Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-border pb-3">
        {TABS.map((tab) => {
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setPage(1);
              }}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                selected
                  ? 'bg-primary text-primary-contrast'
                  : 'border border-border bg-surface text-secondary hover:text-navy'
              }`}
            >
              <span>{tab.label}</span>
              {tab.id === 'pending' && state.summary?.pendingApprovals > 0 ? (
                <span className="rounded-full bg-surface-muted px-1.5 py-0.5 text-[10px] text-navy">
                  {state.summary.pendingApprovals}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {activeTab === 'demo-requests' ? (
        <DemoRequestsTab />
      ) : activeTab === 'teams' ? (
        <TeamsTab teams={teams} users={state.items} onRefresh={refresh} />
      ) : activeTab === 'roles' ? (
        <RolesPermissionsTab />
      ) : activeTab === 'audit' ? (
        <AuditLogsTab />
      ) : (
        <Card className="overflow-hidden">
          {/* Search & Filters */}
          <div className="flex flex-wrap items-center gap-3 border-b border-border p-4">
            <div className="min-w-[220px] flex-1">
              <SearchInput
                value={search}
                onChange={(v) => {
                  setSearch(v);
                  setPage(1);
                }}
                placeholder="Search name, email, company, or job title..."
              />
            </div>

            <div className="w-44">
              <Select
                aria-label="Filter by role"
                value={roleFilter}
                onChange={(e) => {
                  setRoleFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All Roles</option>
                {ALL_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </Select>
            </div>

            <div className="w-44">
              <Select
                aria-label="Sort users"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="createdAt">Newest Registration</option>
                <option value="name">Name (A–Z)</option>
              </Select>
            </div>
          </div>

          {state.loading ? (
            <div className="p-4">
              <TableSkeleton rows={6} />
            </div>
          ) : state.error ? (
            <div className="p-6">
              <ErrorState message={state.error} onRetry={refresh} />
            </div>
          ) : state.items.length === 0 ? (
            <div className="p-8">
              <EmptyState
                title="No user records found"
                description="No accounts match the selected tab or search criteria."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-border text-left text-xs">
                <thead>
                  <tr className="bg-surface-muted/60 font-semibold uppercase tracking-wider text-ink-muted">
                    <th className="px-4 py-3">User / Company</th>
                    <th className="px-4 py-3">Job &amp; Department</th>
                    <th className="px-4 py-3">Role &amp; Team</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Registered</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {state.items.map((u) => {
                    const isSelf = u._id === currentUser?._id;
                    return (
                      <tr key={u._id} className="hover:bg-surface-muted/35">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-navy">{u.name}</p>
                          <p className="text-ink-muted">{u.email}</p>
                          {u.companyName ? (
                            <p className="text-[11px] text-secondary">{u.companyName}</p>
                          ) : null}
                        </td>
                        <td className="px-4 py-3 text-secondary">
                          <p className="font-medium text-ink">{u.jobTitle || '—'}</p>
                          <p>{u.department || '—'}</p>
                        </td>
                        <td className="px-4 py-3">
                          {u.status === 'Pending Approval' && u.requestedRole ? (
                            <div>
                              <span className="text-[11px] font-medium text-ink-muted">
                                Requested:{' '}
                              </span>
                              <RoleBadge role={u.requestedRole} />
                            </div>
                          ) : (
                            <RoleBadge role={u.role} />
                          )}
                          {u.teamId?.name ? (
                            <p className="mt-1 text-[11px] text-ink-muted">Team: {u.teamId.name}</p>
                          ) : null}
                        </td>
                        <td className="px-4 py-3">
                          <Badge>{u.status}</Badge>
                          {u.rejectionReason ? (
                            <p className="mt-1 max-w-[180px] truncate text-[11px] text-danger">
                              {u.rejectionReason}
                            </p>
                          ) : null}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-ink-muted">
                          {formatDateTime(u.createdAt)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap justify-end gap-1.5">
                            {u.status === 'Pending Approval' ? (
                              <>
                                <Button size="sm" onClick={() => setApprovingUser(u)}>
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  Approve
                                </Button>
                                <Button
                                  size="sm"
                                  variant="danger"
                                  onClick={() => setRejectingUser(u)}
                                >
                                  <XCircle className="h-3.5 w-3.5" />
                                  Reject
                                </Button>
                              </>
                            ) : null}

                            {u.status === 'Rejected' ? (
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={() => handleRestore(u)}
                              >
                                <RotateCcw className="h-3.5 w-3.5" />
                                Restore
                              </Button>
                            ) : null}

                            {u.status === 'Approved – Awaiting Activation' ? (
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={() => handleResendInvite(u)}
                              >
                                <RefreshCw className="h-3.5 w-3.5" />
                                Resend Link
                              </Button>
                            ) : null}

                            <Button
                              size="sm"
                              variant="secondary"
                              title="Edit user"
                              onClick={() => {
                                setEditingUser(u);
                                setFormModalOpen(true);
                              }}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>

                            <Button
                              size="sm"
                              variant="secondary"
                              title="View activity & login history"
                              onClick={() => openActivity(u)}
                            >
                              <Activity className="h-3.5 w-3.5" />
                            </Button>

                            {!isSelf && (u.status === 'Active' || u.status === 'Suspended') ? (
                              <Button
                                size="sm"
                                variant="secondary"
                                title={u.status === 'Suspended' ? 'Reactivate' : 'Suspend'}
                                onClick={() => handleToggleSuspend(u)}
                              >
                                {u.status === 'Suspended' ? (
                                  <UserCheck className="h-3.5 w-3.5" />
                                ) : (
                                  <Ban className="h-3.5 w-3.5" />
                                )}
                              </Button>
                            ) : null}

                            {!isSelf && u.status === 'Active' ? (
                              <Button
                                size="sm"
                                variant="secondary"
                                title="Revoke active sessions"
                                onClick={() => handleRevokeSessions(u)}
                              >
                                <KeyRound className="h-3.5 w-3.5" />
                              </Button>
                            ) : null}

                            {!isSelf && u.status !== 'Deactivated' ? (
                              <Button
                                size="sm"
                                variant="secondary"
                                title="Deactivate / Remove"
                                onClick={() => setConfirmDeactivate(u)}
                              >
                                <ShieldAlert className="h-3.5 w-3.5 text-danger" />
                              </Button>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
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
      )}

      {/* Modals */}
      <UserFormModal
        key={editingUser?._id || (formModalOpen ? 'new-user' : 'closed-user')}
        open={formModalOpen}
        onClose={() => {
          setFormModalOpen(false);
          setEditingUser(null);
        }}
        editingUser={editingUser}
        teams={teams}
        managers={managersList}
        onSave={handleSaveUser}
        loading={actionBusy}
      />

      <ApproveUserModal
        key={approvingUser?._id || 'approve-closed'}
        open={Boolean(approvingUser)}
        onClose={() => setApprovingUser(null)}
        applicant={approvingUser}
        teams={teams}
        managers={managersList}
        onConfirm={handleApprove}
        loading={actionBusy}
      />

      <RejectUserModal
        key={rejectingUser?._id || 'reject-closed'}
        open={Boolean(rejectingUser)}
        onClose={() => setRejectingUser(null)}
        applicant={rejectingUser}
        onConfirm={handleReject}
        loading={actionBusy}
      />

      <UserActivityModal
        open={activityModal.open}
        onClose={() => setActivityModal({ open: false, loading: false, data: null })}
        activityData={activityModal.data}
        loading={activityModal.loading}
      />

      <TokenNoticeModal
        open={tokenNotice.open}
        onClose={() => setTokenNotice({ open: false, title: '', token: '', email: '' })}
        title={tokenNotice.title}
        token={tokenNotice.token}
        email={tokenNotice.email}
      />

      <ConfirmDialog
        open={Boolean(confirmDeactivate)}
        onClose={() => setConfirmDeactivate(null)}
        onConfirm={handleDeactivate}
        loading={actionBusy}
        title="Deactivate / Remove User Account"
        description={`Are you sure you want to deactivate or remove ${confirmDeactivate?.name}? Accounts owning leads or tasks are preserved as Deactivated.`}
        confirmLabel="Confirm"
      />
    </div>
  );
}
