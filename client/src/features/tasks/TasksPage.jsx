import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  CheckSquare,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { useToast } from '@/app/providers/ToastProvider';
import { useDebounce } from '@/hooks/useDebounce';
import { companiesApi } from '@/services/companies.api';
import { leadsApi } from '@/services/leads.api';
import { tasksApi } from '@/services/operations.api';
import { usersApi } from '@/services/users.api';
import { ROLES, TASK_PRIORITIES, TASK_STATUSES } from '@/lib/constants';
import { formatDateTime } from '@/lib/formatters';
import { Badge, TaskStatusBadge } from '@/components/ui/Badges';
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
import { TaskFormModal } from './TaskFormModal';

const TASK_COLUMNS = [
  { key: 'title', label: 'Task', locked: true },
  { key: 'related', label: 'Related Account / Lead' },
  { key: 'assignee', label: 'Assignee' },
  { key: 'dueAt', label: 'Due Date' },
  { key: 'priority', label: 'Priority' },
  { key: 'status', label: 'Status' },
];

export function TasksPage() {
  const { user } = useAuth();
  const toast = useToast();
  const isManagerOrAdmin = [ROLES.ADMIN, ROLES.SALES_MANAGER].includes(user?.role);

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [sortOption, setSortOption] = useState('dueAt:asc');
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);

  const [visibleCols, setVisibleCols] = useState(() =>
    TASK_COLUMNS.map((c) => c.key)
  );
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkCompleting, setBulkCompleting] = useState(false);

  const [companies, setCompanies] = useState([]);
  const [leads, setLeads] = useState([]);
  const [salesUsers, setSalesUsers] = useState([]);

  const [state, setState] = useState({
    loading: true,
    items: [],
    pagination: null,
    error: null,
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [deletingTask, setDeletingTask] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      companiesApi.list({ limit: 100 }),
      leadsApi.list({ limit: 100 }),
      isManagerOrAdmin
        ? usersApi.list({ limit: 50 })
        : Promise.resolve({ data: { items: user ? [user] : [] } }),
    ])
      .then(([compRes, leadRes, userRes]) => {
        if (!active) return;
        setCompanies(compRes.data?.items || []);
        setLeads(leadRes.data?.items || []);
        setSalesUsers(userRes.data?.items || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isManagerOrAdmin, user]);

  useEffect(() => {
    let active = true;
    const [sortBy, sortOrder] = sortOption.split(':');
    tasksApi
      .list({
        search: debouncedSearch || undefined,
        status: statusFilter || undefined,
        priority: priorityFilter || undefined,
        sortBy,
        sortOrder,
        page,
        limit: 12,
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
          setState((p) => ({
            ...p,
            loading: false,
            error: err.message || 'Could not load tasks.',
          }));
        }
      });
    return () => {
      active = false;
    };
  }, [debouncedSearch, statusFilter, priorityFilter, sortOption, page, reloadKey]);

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
    state.items.every((t) => selectedIds.includes(t._id));

  const handleSaveTask = async (payload) => {
    try {
      if (editingTask) {
        await tasksApi.update(editingTask._id, payload);
        toast.success('Task updated', payload.title);
      } else {
        await tasksApi.create(payload);
        toast.success('Task created', payload.title);
      }
      setModalOpen(false);
      setEditingTask(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast.error('Failed to save task', err.message);
    }
  };

  const handleComplete = async (task) => {
    try {
      await tasksApi.complete(task._id);
      toast.success('Task completed', task.title);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast.error('Could not complete task', err.message);
    }
  };

  const handleBulkComplete = async () => {
    if (!selectedIds.length) return;
    setBulkCompleting(true);
    try {
      const res = await tasksApi.bulkComplete(selectedIds);
      toast.success(
        'Tasks completed',
        `${res.data.completedCount} task(s) marked completed.`
      );
      setSelectedIds([]);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast.error('Bulk complete failed', err.message);
    } finally {
      setBulkCompleting(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingTask) return;
    setDeleteLoading(true);
    try {
      await tasksApi.remove(deletingTask._id);
      toast.success('Task deleted', deletingTask.title);
      setDeletingTask(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast.error('Delete failed', err.message);
    } finally {
      setDeleteLoading(false);
    }
  };

  const hasFilters = Boolean(
    search || statusFilter || priorityFilter || sortOption !== 'dueAt:asc'
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Follow-up Tasks"
        description="Manage scheduled calls, demos, and action items. Overdue status is derived automatically when due dates pass."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <ColumnVisibilityMenu
              columns={TASK_COLUMNS}
              visibleKeys={visibleCols}
              onToggle={toggleColumn}
            />
            <Button
              onClick={() => {
                setEditingTask(null);
                setModalOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Create Task
            </Button>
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
            placeholder="Search task title or notes..."
            className="min-w-60 flex-1"
          />

          <Select
            aria-label="Filter by task status"
            value={statusFilter}
            onChange={(e) => {
              setState((p) => ({ ...p, loading: true }));
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="w-40"
          >
            <option value="">All Statuses</option>
            {TASK_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </Select>

          <Select
            aria-label="Filter by task priority"
            value={priorityFilter}
            onChange={(e) => {
              setState((p) => ({ ...p, loading: true }));
              setPriorityFilter(e.target.value);
              setPage(1);
            }}
            className="w-40"
          >
            <option value="">All Priorities</option>
            {TASK_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p} Priority
              </option>
            ))}
          </Select>

          <Select
            aria-label="Sort tasks"
            value={sortOption}
            onChange={(e) => {
              setState((p) => ({ ...p, loading: true }));
              setSortOption(e.target.value);
              setPage(1);
            }}
            className="w-48"
          >
            <option value="dueAt:asc">Sort: Due Soonest</option>
            <option value="dueAt:desc">Sort: Due Latest</option>
            <option value="createdAt:desc">Sort: Recently Created</option>
            <option value="priority:asc">Sort: Priority</option>
          </Select>

          {hasFilters ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearch('');
                setStatusFilter('');
                setPriorityFilter('');
                setSortOption('dueAt:asc');
                setPage(1);
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </Button>
          ) : null}
        </div>
      </Card>

      <BulkActionBar
        selectedCount={selectedIds.length}
        onClear={() => setSelectedIds([])}
      >
        <Button
          size="sm"
          loading={bulkCompleting}
          onClick={handleBulkComplete}
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          Mark Selected Completed
        </Button>
      </BulkActionBar>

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
              icon={CheckSquare}
              title="No follow-up tasks match"
              description="Schedule follow-up reminders linked to accounts or opportunities."
              actionLabel="Create Task"
              onAction={() => setModalOpen(true)}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-surface-muted/70 text-xs font-medium text-secondary">
                  <tr>
                    <th className="w-10 px-4 py-3">
                      <input
                        type="checkbox"
                        aria-label="Select all tasks on page"
                        checked={allSelected}
                        onChange={() =>
                          setSelectedIds(
                            allSelected ? [] : state.items.map((t) => t._id)
                          )
                        }
                        className="h-4 w-4 rounded border-border accent-primary"
                      />
                    </th>
                    <th className="px-4 py-3">Task</th>
                    {isColVisible('related') ? (
                      <th className="px-4 py-3">Related Account / Lead</th>
                    ) : null}
                    {isColVisible('assignee') ? (
                      <th className="px-4 py-3">Assignee</th>
                    ) : null}
                    {isColVisible('dueAt') ? (
                      <th className="px-4 py-3">Due Date</th>
                    ) : null}
                    {isColVisible('priority') ? (
                      <th className="px-4 py-3">Priority</th>
                    ) : null}
                    {isColVisible('status') ? (
                      <th className="px-4 py-3">Status</th>
                    ) : null}
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {state.items.map((task) => {
                    const canDeleteTask =
                      isManagerOrAdmin ||
                      String(task.createdBy?._id || task.createdBy) ===
                        String(user?._id);
                    return (
                      <tr key={task._id} className="hover:bg-surface-muted/40">
                        <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            aria-label={`Select ${task.title}`}
                            checked={selectedIds.includes(task._id)}
                            onChange={() => toggleRow(task._id)}
                            className="h-4 w-4 rounded border-border accent-primary"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-navy">
                            {task.title}
                          </div>
                          {task.description ? (
                            <div className="line-clamp-1 text-xs text-ink-muted">
                              {task.description}
                            </div>
                          ) : null}
                        </td>
                        {isColVisible('related') ? (
                          <td className="px-4 py-3 text-xs">
                            {task.companyId ? (
                              <Link
                                to={`/companies/${task.companyId._id}`}
                                className="block font-medium text-navy hover:text-primary hover:underline"
                              >
                                {task.companyId.name}
                              </Link>
                            ) : null}
                            {task.leadId ? (
                              <span className="text-ink-muted">
                                Lead: {task.leadId.title}
                              </span>
                            ) : null}
                            {!task.companyId && !task.leadId ? '—' : null}
                          </td>
                        ) : null}
                        {isColVisible('assignee') ? (
                          <td className="px-4 py-3 text-xs text-secondary">
                            {task.assignedTo?.name || '—'}
                          </td>
                        ) : null}
                        {isColVisible('dueAt') ? (
                          <td
                            className={`px-4 py-3 text-xs tabular-nums ${
                              task.isOverdue
                                ? 'font-semibold text-danger'
                                : 'text-ink-muted'
                            }`}
                          >
                            {formatDateTime(task.dueAt)}
                          </td>
                        ) : null}
                        {isColVisible('priority') ? (
                          <td className="px-4 py-3">
                            <Badge
                              className={
                                task.priority === 'High'
                                  ? 'border-red-200 bg-red-50 text-red-800 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300'
                                  : task.priority === 'Medium'
                                    ? 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-300'
                                    : 'border-border bg-surface-muted text-secondary'
                              }
                            >
                              {task.priority}
                            </Badge>
                          </td>
                        ) : null}
                        {isColVisible('status') ? (
                          <td className="px-4 py-3">
                            <TaskStatusBadge status={task.status} />
                          </td>
                        ) : null}
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            {task.status !== 'Completed' ? (
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => handleComplete(task)}
                              >
                                <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                                Complete
                              </Button>
                            ) : null}
                            <button
                              type="button"
                              aria-label={`Edit ${task.title}`}
                              onClick={() => {
                                setEditingTask(task);
                                setModalOpen(true);
                              }}
                              className="cursor-pointer rounded-lg p-1.5 text-secondary hover:bg-surface-muted hover:text-ink"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            {canDeleteTask ? (
                              <button
                                type="button"
                                aria-label={`Delete ${task.title}`}
                                onClick={() => setDeletingTask(task)}
                                className="cursor-pointer rounded-lg p-1.5 text-secondary hover:bg-danger-bg hover:text-danger"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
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

          <Pagination
            pagination={state.pagination}
            onPageChange={(next) => {
              setState((p) => ({ ...p, loading: true }));
              setPage(next);
            }}
          />
        </Card>
      )}

      <TaskFormModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingTask(null);
        }}
        initialData={editingTask}
        companies={companies}
        leads={leads}
        salesUsers={salesUsers}
        onSubmitTask={handleSaveTask}
      />

      <ConfirmDialog
        open={Boolean(deletingTask)}
        onClose={() => setDeletingTask(null)}
        onConfirm={handleDelete}
        loading={deleteLoading}
        title="Delete Task"
        description={`Delete follow-up task "${deletingTask?.title}"?`}
        confirmLabel="Delete Task"
      />
    </div>
  );
}
