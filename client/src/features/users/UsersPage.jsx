import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Pencil, Plus, RotateCcw, ShieldCheck, Trash2 } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { useToast } from '@/app/providers/ToastProvider';
import { useDebounce } from '@/hooks/useDebounce';
import { usersApi } from '@/services/users.api';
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
import { ControlledSelect, FormField, Input, Select } from '@/components/ui/FormControls';
import { ConfirmDialog, Modal } from '@/components/ui/Modal';

const createUserFormSchema = z.object({
  name: z.string().trim().min(2, 'Name is required'),
  email: z.string().trim().email('Valid email required'),
  role: z.enum(ALL_ROLES),
  status: z.enum(['Active', 'Inactive']),
  jobTitle: z.string().max(100).optional(),
  department: z.string().max(100).optional(),
  password: z
    .string()
    .optional()
    .refine(
      (val) => !val || (val.length >= 8 && /[A-Za-z]/.test(val) && /[0-9]/.test(val)),
      'Password must be at least 8 chars with letter and number'
    ),
});

export function UsersPage() {
  const { user: currentUser } = useAuth();
  const toast = useToast();

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);

  const [state, setState] = useState({
    loading: true,
    items: [],
    pagination: null,
    error: null,
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [deletingUser, setDeletingUser] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const form = useForm({
    resolver: zodResolver(createUserFormSchema),
    defaultValues: {
      name: '',
      email: '',
      role: 'Sales Representative',
      status: 'Active',
      jobTitle: '',
      department: '',
      password: '',
    },
  });

  useEffect(() => {
    let active = true;
    usersApi
      .list({
        search: debouncedSearch || undefined,
        role: roleFilter || undefined,
        status: statusFilter || undefined,
        page,
        limit: 12,
      })
      .then((res) => {
        if (active) {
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
            error: err.message || 'Failed to load users.',
          }));
        }
      });
    return () => {
      active = false;
    };
  }, [debouncedSearch, roleFilter, statusFilter, page, reloadKey]);

  const openCreateModal = () => {
    setEditingUser(null);
    form.reset({
      name: '',
      email: '',
      role: 'Sales Representative',
      status: 'Active',
      jobTitle: '',
      department: '',
      password: '',
    });
    setModalOpen(true);
  };

  const openEditModal = (u) => {
    setEditingUser(u);
    form.reset({
      name: u.name || '',
      email: u.email || '',
      role: u.role || 'Sales Representative',
      status: u.status || 'Active',
      jobTitle: u.jobTitle || '',
      department: u.department || '',
      password: '',
    });
    setModalOpen(true);
  };

  const onSubmit = async (values) => {
    try {
      if (!editingUser && !values.password) {
        form.setError('password', {
          message: 'Initial password is required when creating a user',
        });
        return;
      }

      const payload = { ...values };
      if (!payload.password) delete payload.password;

      if (editingUser) {
        await usersApi.update(editingUser._id, payload);
        toast.success('User updated', `${values.name} (${values.role})`);
      } else {
        await usersApi.create(payload);
        toast.success('User created', `${values.name} (${values.role})`);
      }
      setModalOpen(false);
      setEditingUser(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast.error('Operation failed', err.message);
    }
  };

  const handleDelete = async () => {
    if (!deletingUser) return;
    setDeleteLoading(true);
    try {
      await usersApi.remove(deletingUser._id);
      toast.success('User deleted', deletingUser.email);
      setDeletingUser(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast.error('Delete failed', err.message);
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="User & Role Management"
        description="Administer team accounts, assign RBAC roles, and control active access."
        actions={
          <Button onClick={openCreateModal}>
            <Plus className="h-4 w-4" />
            Create User
          </Button>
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
            placeholder="Search user name, email, title..."
            className="min-w-60 flex-1"
          />

          <Select
            aria-label="Filter by role"
            value={roleFilter}
            onChange={(e) => {
              setState((p) => ({ ...p, loading: true }));
              setRoleFilter(e.target.value);
              setPage(1);
            }}
            className="w-52"
          >
            <option value="">All Roles</option>
            {ALL_ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </Select>

          <Select
            aria-label="Filter by account status"
            value={statusFilter}
            onChange={(e) => {
              setState((p) => ({ ...p, loading: true }));
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="w-40"
          >
            <option value="">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </Select>

          {search || roleFilter || statusFilter ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearch('');
                setRoleFilter('');
                setStatusFilter('');
                setPage(1);
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </Button>
          ) : null}
        </div>
      </Card>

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
              icon={ShieldCheck}
              title="No users match"
              description="Create user accounts to grant role-scoped platform access."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-surface-muted/70 text-xs font-medium text-secondary">
                  <tr>
                    <th className="px-4 py-3">User</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Title &amp; Department</th>
                    <th className="px-4 py-3">Last Login</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {state.items.map((u) => {
                    const isSelf = String(u._id) === String(currentUser?._id);
                    return (
                      <tr key={u._id} className="hover:bg-surface-muted/40">
                        <td className="px-4 py-3">
                          <div className="font-semibold text-navy">
                            {u.name}{' '}
                            {isSelf ? (
                              <span className="text-xs font-normal text-ink-muted">
                                (You)
                              </span>
                            ) : null}
                          </div>
                          <div className="text-xs text-ink-muted">{u.email}</div>
                        </td>
                        <td className="px-4 py-3">
                          <RoleBadge role={u.role} />
                        </td>
                        <td className="px-4 py-3">
                          <Badge
                            className={
                              u.status === 'Active'
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300'
                                : 'border-red-200 bg-red-50 text-red-800 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300'
                            }
                          >
                            {u.status}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-xs text-secondary">
                          <div>{u.jobTitle || '—'}</div>
                          <div className="text-ink-muted">
                            {u.department || ''}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs text-ink-muted tabular-nums">
                          {formatDateTime(u.lastLoginAt)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              aria-label={`Edit ${u.name}`}
                              onClick={() => openEditModal(u)}
                              className="cursor-pointer rounded-lg p-1.5 text-secondary hover:bg-surface-muted hover:text-ink"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            {!isSelf ? (
                              <button
                                type="button"
                                aria-label={`Delete ${u.name}`}
                                onClick={() => setDeletingUser(u)}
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

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingUser ? 'Edit User & Role' : 'Create User Account'}
        description="Role and status updates take effect immediately across backend APIs."
      >
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            id="usr-name"
            label="Full Name"
            required
            error={form.formState.errors.name?.message}
          >
            <Input id="usr-name" {...form.register('name')} />
          </FormField>

          <FormField
            id="usr-email"
            label="Work Email"
            required
            error={form.formState.errors.email?.message}
          >
            <Input id="usr-email" type="email" {...form.register('email')} />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="usr-role" label="Assigned Role" required>
              <ControlledSelect id="usr-role" control={form.control} name="role">
                {ALL_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </ControlledSelect>
            </FormField>

            <FormField id="usr-status" label="Account Status" required>
              <ControlledSelect id="usr-status" control={form.control} name="status">
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </ControlledSelect>
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="usr-title" label="Job Title">
              <Input id="usr-title" {...form.register('jobTitle')} />
            </FormField>

            <FormField id="usr-dept" label="Department">
              <Input id="usr-dept" {...form.register('department')} />
            </FormField>
          </div>

          <FormField
            id="usr-pwd"
            label={editingUser ? 'Reset Password' : 'Initial Password'}
            required={!editingUser}
            hint={
              editingUser
                ? 'Leave blank to keep existing password'
                : 'Min 8 chars with letter and number'
            }
            error={form.formState.errors.password?.message}
          >
            <Input
              id="usr-pwd"
              type="password"
              error={form.formState.errors.password?.message}
              {...form.register('password')}
            />
          </FormField>

          <div className="flex justify-end gap-2.5 border-t border-border pt-4">
            <Button
              variant="secondary"
              onClick={() => setModalOpen(false)}
              disabled={form.formState.isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" loading={form.formState.isSubmitting}>
              {editingUser ? 'Save User' : 'Create User'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deletingUser)}
        onClose={() => setDeletingUser(null)}
        onConfirm={handleDelete}
        loading={deleteLoading}
        title="Delete User Account"
        description={`Permanently delete ${deletingUser?.name} (${deletingUser?.email})?`}
        confirmLabel="Delete User"
      />
    </div>
  );
}
