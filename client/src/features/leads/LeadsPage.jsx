import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  MessageSquareText,
  Pencil,
  Plus,
  RotateCcw,
  Target,
  Trash2,
} from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { useToast } from '@/app/providers/ToastProvider';
import { useDebounce } from '@/hooks/useDebounce';
import { companiesApi } from '@/services/companies.api';
import { contactsApi } from '@/services/contacts.api';
import { leadsApi } from '@/services/leads.api';
import { usersApi } from '@/services/users.api';
import { LEAD_STATUSES, ROLES } from '@/lib/constants';
import { formatDate, formatINR } from '@/lib/formatters';
import { IntentBadge, LeadStatusBadge } from '@/components/ui/Badges';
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
  BulkActionBar,
  ColumnVisibilityMenu,
} from '@/components/tables/DataTableControls';
import { LeadFormModal } from './LeadFormModal';
import { LeadNotesModal } from './LeadNotesModal';

const LEAD_COLUMNS = [
  { key: 'title', label: 'Opportunity', locked: true },
  { key: 'company', label: 'Company & Intent' },
  { key: 'status', label: 'Stage' },
  { key: 'value', label: 'Est. Value' },
  { key: 'assignee', label: 'Assigned Rep' },
  { key: 'followUp', label: 'Follow-Up' },
];

export function LeadsPage() {
  const { user } = useAuth();
  const toast = useToast();

  const canWrite = [
    ROLES.ADMIN,
    ROLES.SALES_MANAGER,
    ROLES.SALES_REP,
  ].includes(user?.role);
  const canAssignAndDelete = [ROLES.ADMIN, ROLES.SALES_MANAGER].includes(
    user?.role
  );

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [statusFilter, setStatusFilter] = useState('');
  const [assigneeFilter, setAssigneeFilter] = useState('');
  const [sortOption, setSortOption] = useState('createdAt:desc');
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);

  const [visibleCols, setVisibleCols] = useState(() =>
    LEAD_COLUMNS.map((c) => c.key)
  );
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkStatus, setBulkStatus] = useState('');
  const [bulkAssignee, setBulkAssignee] = useState('');
  const [bulkSaving, setBulkSaving] = useState(false);

  const [companies, setCompanies] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [salesUsers, setSalesUsers] = useState([]);

  const [state, setState] = useState({
    loading: true,
    items: [],
    pagination: null,
    error: null,
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState(null);
  const [notesLead, setNotesLead] = useState(null);
  const [deletingLead, setDeletingLead] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      companiesApi.list({ limit: 100 }),
      contactsApi.list({ limit: 100 }),
      user?.role !== ROLES.MARKETING_MANAGER
        ? usersApi.list({ limit: 50 })
        : Promise.resolve({ data: { items: [] } }),
    ])
      .then(([compRes, contRes, userRes]) => {
        if (!active) return;
        setCompanies(compRes.data?.items || []);
        setContacts(contRes.data?.items || []);
        setSalesUsers(userRes.data?.items || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user?.role]);

  useEffect(() => {
    let active = true;
    const [sortBy, sortOrder] = sortOption.split(':');
    leadsApi
      .list({
        search: debouncedSearch || undefined,
        status: statusFilter || undefined,
        assignedTo: assigneeFilter || undefined,
        sortBy,
        sortOrder,
        page,
        limit: 10,
      })
      .then((res) => {
        if (active) {
          setSelectedIds([]);
          setState({
            loading: false,
            items: res.data?.items || [],
            pagination: res.meta?.pagination || null,
            error: null,
          });
        }
      })
      .catch((err) => {
        if (active) {
          setState((prev) => ({
            ...prev,
            loading: false,
            error: err.message || 'Failed to load leads.',
          }));
        }
      });
    return () => {
      active = false;
    };
  }, [debouncedSearch, statusFilter, assigneeFilter, sortOption, page, reloadKey]);

  const toggleColumn = useCallback((key) => {
    setVisibleCols((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  }, []);
  const isColVisible = (key) => visibleCols.includes(key);

  const toggleRow = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };
  const allSelected =
    state.items.length > 0 &&
    state.items.every((l) => selectedIds.includes(l._id));

  const handleSaveLead = async (payload) => {
    try {
      if (editingLead) {
        await leadsApi.update(editingLead._id, payload);
        toast.success('Lead updated', payload.title);
      } else {
        await leadsApi.create(payload);
        toast.success('Lead created', payload.title);
      }
      setModalOpen(false);
      setEditingLead(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast.error('Could not save lead', err.message);
    }
  };

  const handleQuickStageChange = async (lead, nextStatus) => {
    try {
      await leadsApi.update(lead._id, { status: nextStatus });
      toast.success('Stage updated', `${lead.title} moved to ${nextStatus}`);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast.error('Stage change failed', err.message);
    }
  };

  const handleBulkApply = async () => {
    if (!selectedIds.length || (!bulkStatus && !bulkAssignee)) return;
    setBulkSaving(true);
    try {
      const payload = { ids: selectedIds };
      if (bulkStatus) payload.status = bulkStatus;
      if (canAssignAndDelete && bulkAssignee) payload.assignedTo = bulkAssignee;

      const res = await leadsApi.bulkUpdate(payload);
      toast.success(
        'Bulk update applied',
        `${res.data.updatedCount} lead(s) updated.`
      );
      setSelectedIds([]);
      setBulkStatus('');
      setBulkAssignee('');
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast.error('Bulk update failed', err.message);
    } finally {
      setBulkSaving(false);
    }
  };

  const handleAddNote = async (leadId, content) => {
    try {
      const res = await leadsApi.addNote(leadId, content);
      setNotesLead(res.data.lead);
      setReloadKey((k) => k + 1);
      toast.success('Note recorded', 'Interaction added to lead timeline.');
    } catch (err) {
      toast.error('Failed to add note', err.message);
    }
  };

  const handleDeleteLead = async () => {
    if (!deletingLead) return;
    setDeleteLoading(true);
    try {
      await leadsApi.remove(deletingLead._id);
      toast.success('Lead deleted', deletingLead.title);
      setDeletingLead(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast.error('Delete failed', err.message);
    } finally {
      setDeleteLoading(false);
    }
  };

  const hasFilters = Boolean(
    search || statusFilter || assigneeFilter || sortOption !== 'createdAt:desc'
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sales Leads & Pipeline"
        description={
          user?.role === ROLES.SALES_REP
            ? 'Manage your assigned opportunities, update stages, record notes, and schedule follow-ups.'
            : 'Track sales opportunities from New through Converted across target accounts.'
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <ColumnVisibilityMenu
              columns={LEAD_COLUMNS}
              visibleKeys={visibleCols}
              onToggle={toggleColumn}
            />
            {canWrite ? (
              <Button
                onClick={() => {
                  setEditingLead(null);
                  setModalOpen(true);
                }}
              >
                <Plus className="h-4 w-4" />
                Create Lead
              </Button>
            ) : null}
          </div>
        }
      />

      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-3">
          <SearchInput
            value={search}
            onChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
            placeholder="Search opportunity or company..."
            className="min-w-60 flex-1"
          />

          <Select
            aria-label="Filter by lead stage"
            value={statusFilter}
            onChange={(e) => {
              setState((p) => ({ ...p, loading: true }));
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="w-40"
          >
            <option value="">All Stages</option>
            {LEAD_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </Select>

          {canAssignAndDelete ? (
            <Select
              aria-label="Filter by assigned representative"
              value={assigneeFilter}
              onChange={(e) => {
                setState((p) => ({ ...p, loading: true }));
                setAssigneeFilter(e.target.value);
                setPage(1);
              }}
              className="w-48"
            >
              <option value="">All Representatives</option>
              <option value="unassigned">Unassigned</option>
              {salesUsers.map((u) => (
                <option key={u._id} value={u._id}>
                  {u.name}
                </option>
              ))}
            </Select>
          ) : null}

          <Select
            aria-label="Sort leads"
            value={sortOption}
            onChange={(e) => {
              setState((p) => ({ ...p, loading: true }));
              setSortOption(e.target.value);
              setPage(1);
            }}
            className="w-48"
          >
            <option value="createdAt:desc">Sort: Newest First</option>
            <option value="estimatedValue:desc">Sort: Value (High → Low)</option>
            <option value="estimatedValue:asc">Sort: Value (Low → High)</option>
            <option value="followUpAt:asc">Sort: Next Follow-Up</option>
          </Select>

          {hasFilters ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearch('');
                setStatusFilter('');
                setAssigneeFilter('');
                setSortOption('createdAt:desc');
                setPage(1);
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </Button>
          ) : null}
        </div>
      </Card>

      {canWrite ? (
        <BulkActionBar
          selectedCount={selectedIds.length}
          onClear={() => setSelectedIds([])}
        >
          <Select
            aria-label="Bulk update stage"
            value={bulkStatus}
            onChange={(e) => setBulkStatus(e.target.value)}
            className="h-8 w-40 text-xs"
          >
            <option value="">Set Stage...</option>
            {LEAD_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </Select>

          {canAssignAndDelete ? (
            <Select
              aria-label="Bulk assign representative"
              value={bulkAssignee}
              onChange={(e) => setBulkAssignee(e.target.value)}
              className="h-8 w-48 text-xs"
            >
              <option value="">Assign Rep...</option>
              {salesUsers.map((u) => (
                <option key={u._id} value={u._id}>
                  {u.name}
                </option>
              ))}
            </Select>
          ) : null}

          <Button
            size="sm"
            loading={bulkSaving}
            disabled={!bulkStatus && !bulkAssignee}
            onClick={handleBulkApply}
          >
            Apply to Selected
          </Button>
        </BulkActionBar>
      ) : null}

      {state.error ? (
        <ErrorState
          message={state.error}
          onRetry={() => setReloadKey((k) => k + 1)}
        />
      ) : (
        <Card className="overflow-hidden">
          {state.loading ? (
            <TableSkeleton rows={5} columns={5} />
          ) : state.items.length === 0 ? (
            <EmptyState
              icon={Target}
              title="No sales leads match"
              description="Create a lead or capture website enquiries to start tracking pipeline conversions."
              actionLabel={canWrite ? 'Create Lead' : undefined}
              onAction={canWrite ? () => setModalOpen(true) : undefined}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-surface-muted/70 text-xs font-medium text-secondary">
                  <tr>
                    {canWrite ? (
                      <th className="w-10 px-4 py-3">
                        <input
                          type="checkbox"
                          aria-label="Select all leads on page"
                          checked={allSelected}
                          onChange={() =>
                            setSelectedIds(
                              allSelected ? [] : state.items.map((l) => l._id)
                            )
                          }
                          className="h-4 w-4 rounded border-border accent-primary"
                        />
                      </th>
                    ) : null}
                    <th className="px-4 py-3">Opportunity</th>
                    {isColVisible('company') ? (
                      <th className="px-4 py-3">Company &amp; Intent</th>
                    ) : null}
                    {isColVisible('status') ? (
                      <th className="px-4 py-3">Stage</th>
                    ) : null}
                    {isColVisible('value') ? (
                      <th className="px-4 py-3 text-right">Est. Value</th>
                    ) : null}
                    {isColVisible('assignee') ? (
                      <th className="px-4 py-3">Assigned Rep</th>
                    ) : null}
                    {isColVisible('followUp') ? (
                      <th className="px-4 py-3">Follow-Up</th>
                    ) : null}
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {state.items.map((lead) => (
                    <tr key={lead._id} className="hover:bg-surface-muted/40">
                      {canWrite ? (
                        <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            aria-label={`Select ${lead.title}`}
                            checked={selectedIds.includes(lead._id)}
                            onChange={() => toggleRow(lead._id)}
                            className="h-4 w-4 rounded border-border accent-primary"
                          />
                        </td>
                      ) : null}
                      <td className="px-4 py-3">
                        <div className="font-semibold text-navy">{lead.title}</div>
                        <div className="text-xs text-ink-muted">
                          {lead.source}
                          {lead.contactId
                            ? ` · ${lead.contactId.firstName} ${lead.contactId.lastName}`
                            : ''}
                        </div>
                      </td>
                      {isColVisible('company') ? (
                        <td className="px-4 py-3">
                          {lead.companyId ? (
                            <div className="space-y-1">
                              <Link
                                to={`/companies/${lead.companyId._id}`}
                                className="block text-xs font-semibold text-navy hover:text-primary hover:underline"
                              >
                                {lead.companyId.name}
                              </Link>
                              <IntentBadge
                                score={lead.companyId.intentScore}
                                level={lead.companyId.intentLevel}
                              />
                            </div>
                          ) : (
                            '—'
                          )}
                        </td>
                      ) : null}
                      {isColVisible('status') ? (
                        <td className="px-4 py-3">
                          {canWrite ? (
                            <select
                              aria-label={`Change stage for ${lead.title}`}
                              value={lead.status}
                              onChange={(e) =>
                                handleQuickStageChange(lead, e.target.value)
                              }
                              className="h-8 rounded-md border border-border bg-surface px-2 text-xs font-medium text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                            >
                              {LEAD_STATUSES.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <LeadStatusBadge status={lead.status} />
                          )}
                        </td>
                      ) : null}
                      {isColVisible('value') ? (
                        <td className="px-4 py-3 text-right text-xs font-semibold text-navy tabular-nums">
                          {formatINR(lead.estimatedValue)}
                        </td>
                      ) : null}
                      {isColVisible('assignee') ? (
                        <td className="px-4 py-3 text-xs text-secondary">
                          {lead.assignedTo?.name || 'Unassigned'}
                        </td>
                      ) : null}
                      {isColVisible('followUp') ? (
                        <td className="px-4 py-3 text-xs text-ink-muted tabular-nums">
                          {formatDate(lead.followUpAt)}
                        </td>
                      ) : null}
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            aria-label={`View notes for ${lead.title}`}
                            onClick={() => setNotesLead(lead)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-secondary hover:bg-surface-muted hover:text-primary"
                          >
                            <MessageSquareText className="h-3.5 w-3.5" />
                            <span className="tabular-nums">
                              {lead.notes?.length || 0}
                            </span>
                          </button>

                          {canWrite ? (
                            <button
                              type="button"
                              aria-label={`Edit ${lead.title}`}
                              onClick={() => {
                                setEditingLead(lead);
                                setModalOpen(true);
                              }}
                              className="cursor-pointer rounded-lg p-1.5 text-secondary hover:bg-surface-muted hover:text-ink"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                          ) : null}

                          {canAssignAndDelete ? (
                            <button
                              type="button"
                              aria-label={`Delete ${lead.title}`}
                              onClick={() => setDeletingLead(lead)}
                              className="cursor-pointer rounded-lg p-1.5 text-secondary hover:bg-danger-bg hover:text-danger"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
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

      <LeadFormModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingLead(null);
        }}
        initialData={editingLead}
        companies={companies}
        contacts={contacts}
        salesUsers={salesUsers}
        onSubmitLead={handleSaveLead}
      />

      <LeadNotesModal
        open={Boolean(notesLead)}
        onClose={() => setNotesLead(null)}
        lead={notesLead}
        canEdit={canWrite}
        onAddNote={handleAddNote}
      />

      <ConfirmDialog
        open={Boolean(deletingLead)}
        onClose={() => setDeletingLead(null)}
        onConfirm={handleDeleteLead}
        loading={deleteLoading}
        title="Delete Lead"
        description={`Permanently delete opportunity "${deletingLead?.title}"?`}
        confirmLabel="Delete Lead"
      />
    </div>
  );
}
