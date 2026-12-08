import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Contact as ContactIcon,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { useToast } from '@/app/providers/ToastProvider';
import { useDebounce } from '@/hooks/useDebounce';
import { companiesApi } from '@/services/companies.api';
import { contactsApi } from '@/services/contacts.api';
import { ROLES } from '@/lib/constants';
import { formatDate } from '@/lib/formatters';
import { IntentBadge } from '@/components/ui/Badges';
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
import { ContactFormModal } from './ContactFormModal';

const CONTACT_COLUMNS = [
  { key: 'name', label: 'Contact', locked: true },
  { key: 'designation', label: 'Designation' },
  { key: 'company', label: 'Company & Intent' },
  { key: 'details', label: 'Email & Phone' },
  { key: 'createdAt', label: 'Added' },
];

export function ContactsPage() {
  const { user } = useAuth();
  const toast = useToast();

  const canCreateOrEdit = [
    ROLES.ADMIN,
    ROLES.SALES_MANAGER,
    ROLES.SALES_REP,
  ].includes(user?.role);
  const canDelete = [ROLES.ADMIN, ROLES.SALES_MANAGER].includes(user?.role);

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [companyId, setCompanyId] = useState('');
  const [sortOption, setSortOption] = useState('createdAt:desc');
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);

  const [visibleCols, setVisibleCols] = useState(() =>
    CONTACT_COLUMNS.map((c) => c.key)
  );
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkDeleteConfirm, setBulkDeleteConfirm] = useState(false);

  const [companies, setCompanies] = useState([]);
  const [state, setState] = useState({
    loading: true,
    items: [],
    pagination: null,
    error: null,
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingContact, setEditingContact] = useState(null);
  const [deletingContact, setDeletingContact] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  useEffect(() => {
    let active = true;
    companiesApi
      .list({ limit: 100, sortBy: 'name', sortOrder: 'asc' })
      .then((res) => {
        if (active) setCompanies(res.data?.items || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const [sortBy, sortOrder] = sortOption.split(':');
    contactsApi
      .list({
        search: debouncedSearch || undefined,
        companyId: companyId || undefined,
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
            error: err.message || 'Could not load contacts.',
          }));
        }
      });
    return () => {
      active = false;
    };
  }, [debouncedSearch, companyId, sortOption, page, reloadKey]);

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
    state.items.every((c) => selectedIds.includes(c._id));

  const handleSave = async (payload) => {
    try {
      if (editingContact) {
        await contactsApi.update(editingContact._id, payload);
        toast.success(
          'Contact updated',
          `${payload.firstName} ${payload.lastName}`
        );
      } else {
        await contactsApi.create(payload);
        toast.success(
          'Contact added',
          `${payload.firstName} ${payload.lastName}`
        );
      }
      setModalOpen(false);
      setEditingContact(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast.error('Save failed', err.message);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingContact) return;
    setDeleteLoading(true);
    try {
      await contactsApi.remove(deletingContact._id);
      toast.success(
        'Contact removed',
        `${deletingContact.firstName} ${deletingContact.lastName} deleted.`
      );
      setDeletingContact(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast.error('Delete failed', err.message);
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleBulkDelete = async () => {
    if (!selectedIds.length) return;
    setDeleteLoading(true);
    try {
      const res = await contactsApi.bulkDelete(selectedIds);
      toast.success(
        'Contacts deleted',
        `${res.data.deletedCount} contact(s) removed.`
      );
      setSelectedIds([]);
      setBulkDeleteConfirm(false);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast.error('Bulk delete failed', err.message);
    } finally {
      setDeleteLoading(false);
    }
  };

  const hasFilters = Boolean(search || companyId || sortOption !== 'createdAt:desc');

  return (
    <div className="space-y-6">
      <PageHeader
        title="Stakeholder Contacts"
        description="Decision-makers, buyers, and technical champions associated with target accounts."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <ColumnVisibilityMenu
              columns={CONTACT_COLUMNS}
              visibleKeys={visibleCols}
              onToggle={toggleColumn}
            />
            {canCreateOrEdit ? (
              <Button
                onClick={() => {
                  setEditingContact(null);
                  setModalOpen(true);
                }}
              >
                <Plus className="h-4 w-4" />
                Add Contact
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
            placeholder="Search name, email, designation..."
            className="min-w-60 flex-1"
          />

          <Select
            aria-label="Filter contacts by company"
            value={companyId}
            onChange={(e) => {
              setState((p) => ({ ...p, loading: true }));
              setCompanyId(e.target.value);
              setPage(1);
            }}
            className="w-60"
          >
            <option value="">All Accessible Companies</option>
            {companies.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </Select>

          <Select
            aria-label="Sort contacts"
            value={sortOption}
            onChange={(e) => {
              setState((p) => ({ ...p, loading: true }));
              setSortOption(e.target.value);
              setPage(1);
            }}
            className="w-48"
          >
            <option value="createdAt:desc">Sort: Newest Added</option>
            <option value="firstName:asc">Sort: First Name (A → Z)</option>
            <option value="lastName:asc">Sort: Last Name (A → Z)</option>
            <option value="designation:asc">Sort: Designation (A → Z)</option>
          </Select>

          {hasFilters ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearch('');
                setCompanyId('');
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

      {canDelete ? (
        <BulkActionBar
          selectedCount={selectedIds.length}
          onClear={() => setSelectedIds([])}
        >
          <Button
            variant="outlineDanger"
            size="sm"
            onClick={() => setBulkDeleteConfirm(true)}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete Selected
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
              icon={ContactIcon}
              title="No contacts found"
              description="Add contacts to connect outreach and sales opportunities to real stakeholders."
              actionLabel={canCreateOrEdit ? 'Add Contact' : undefined}
              onAction={canCreateOrEdit ? () => setModalOpen(true) : undefined}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-surface-muted/70 text-xs font-medium text-secondary">
                  <tr>
                    {canDelete ? (
                      <th className="w-10 px-4 py-3">
                        <input
                          type="checkbox"
                          aria-label="Select all contacts on page"
                          checked={allSelected}
                          onChange={() =>
                            setSelectedIds(
                              allSelected ? [] : state.items.map((c) => c._id)
                            )
                          }
                          className="h-4 w-4 rounded border-border accent-primary"
                        />
                      </th>
                    ) : null}
                    <th className="px-4 py-3">Contact</th>
                    {isColVisible('designation') ? (
                      <th className="px-4 py-3">Designation</th>
                    ) : null}
                    {isColVisible('company') ? (
                      <th className="px-4 py-3">Company &amp; Intent</th>
                    ) : null}
                    {isColVisible('details') ? (
                      <th className="px-4 py-3">Email &amp; Phone</th>
                    ) : null}
                    {isColVisible('createdAt') ? (
                      <th className="px-4 py-3">Added</th>
                    ) : null}
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {state.items.map((contact) => (
                    <tr key={contact._id} className="hover:bg-surface-muted/40">
                      {canDelete ? (
                        <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            aria-label={`Select ${contact.firstName} ${contact.lastName}`}
                            checked={selectedIds.includes(contact._id)}
                            onChange={() => toggleRow(contact._id)}
                            className="h-4 w-4 rounded border-border accent-primary"
                          />
                        </td>
                      ) : null}
                      <td className="px-4 py-3 font-semibold text-navy">
                        {contact.firstName} {contact.lastName}
                      </td>
                      {isColVisible('designation') ? (
                        <td className="px-4 py-3 text-xs text-secondary">
                          {contact.designation}
                        </td>
                      ) : null}
                      {isColVisible('company') ? (
                        <td className="px-4 py-3">
                          {contact.companyId ? (
                            <div className="space-y-1">
                              <Link
                                to={`/companies/${contact.companyId._id}`}
                                className="block text-xs font-semibold text-navy hover:text-primary hover:underline"
                              >
                                {contact.companyId.name}
                              </Link>
                              <IntentBadge
                                score={contact.companyId.intentScore}
                                level={contact.companyId.intentLevel}
                              />
                            </div>
                          ) : (
                            <span className="text-xs text-ink-muted">—</span>
                          )}
                        </td>
                      ) : null}
                      {isColVisible('details') ? (
                        <td className="px-4 py-3 text-xs">
                          <div className="text-ink">{contact.email}</div>
                          <div className="text-ink-muted">
                            {contact.phone || '—'}
                          </div>
                        </td>
                      ) : null}
                      {isColVisible('createdAt') ? (
                        <td className="px-4 py-3 text-xs text-ink-muted tabular-nums">
                          {formatDate(contact.createdAt)}
                        </td>
                      ) : null}
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          {canCreateOrEdit ? (
                            <button
                              type="button"
                              aria-label={`Edit ${contact.firstName} ${contact.lastName}`}
                              onClick={() => {
                                setEditingContact(contact);
                                setModalOpen(true);
                              }}
                              className="cursor-pointer rounded-lg p-1.5 text-secondary hover:bg-surface-muted hover:text-ink"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                          ) : null}
                          {canDelete ? (
                            <button
                              type="button"
                              aria-label={`Delete ${contact.firstName} ${contact.lastName}`}
                              onClick={() => setDeletingContact(contact)}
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

      <ContactFormModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingContact(null);
        }}
        initialData={editingContact}
        companies={companies}
        onSubmitContact={handleSave}
      />

      <ConfirmDialog
        open={Boolean(deletingContact)}
        onClose={() => setDeletingContact(null)}
        onConfirm={handleConfirmDelete}
        loading={deleteLoading}
        title="Delete Contact"
        description={`Delete ${deletingContact?.firstName} ${deletingContact?.lastName}? Linked leads will remain intact with their contact reference cleared.`}
        confirmLabel="Delete Contact"
      />

      <ConfirmDialog
        open={bulkDeleteConfirm}
        onClose={() => setBulkDeleteConfirm(false)}
        onConfirm={handleBulkDelete}
        loading={deleteLoading}
        title="Delete Selected Contacts"
        description={`Permanently delete ${selectedIds.length} selected contact(s)? Linked leads will remain intact.`}
        confirmLabel="Delete Selected"
      />
    </div>
  );
}
