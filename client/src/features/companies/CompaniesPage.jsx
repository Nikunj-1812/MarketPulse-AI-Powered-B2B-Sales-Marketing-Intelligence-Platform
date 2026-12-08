import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Archive, Building2, Eye, Pencil, Plus, RotateCcw } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { useToast } from '@/app/providers/ToastProvider';
import { useDebounce } from '@/hooks/useDebounce';
import { companiesApi } from '@/services/companies.api';
import { usersApi } from '@/services/users.api';
import {
  COMPANY_SIZES,
  COMPANY_STATUSES,
  INTENT_LEVELS,
  ROLES,
} from '@/lib/constants';
import { formatCompactINR, formatDate } from '@/lib/formatters';
import { CompanyStatusBadge, IntentBadge } from '@/components/ui/Badges';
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
import { CompanyFormModal } from './CompanyFormModal';

const COMPANY_COLUMNS = [
  { key: 'name', label: 'Company', locked: true },
  { key: 'industry', label: 'Industry & Size' },
  { key: 'location', label: 'Location' },
  { key: 'status', label: 'Status' },
  { key: 'intent', label: 'Intent Score' },
  { key: 'revenue', label: 'Est. Revenue' },
  { key: 'owner', label: 'Owner' },
];

export function CompaniesPage() {
  const { user } = useAuth();
  const toast = useToast();
  const canWrite = [ROLES.ADMIN, ROLES.SALES_MANAGER].includes(user?.role);

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);

  const [filters, setFilters] = useState({
    industry: '',
    location: '',
    size: '',
    status: '',
    intentLevel: '',
    sortBy: 'intentScore',
    sortOrder: 'desc',
    page: 1,
  });

  const [visibleCols, setVisibleCols] = useState(() =>
    COMPANY_COLUMNS.map((c) => c.key)
  );
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkArchiveConfirm, setBulkArchiveConfirm] = useState(false);

  const [reloadKey, setReloadKey] = useState(0);
  const [state, setState] = useState({
    loading: true,
    items: [],
    filterOptions: { industries: [], locations: [] },
    pagination: null,
    error: null,
  });

  const [salesUsers, setSalesUsers] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState(null);
  const [archivingCompany, setArchivingCompany] = useState(null);
  const [archiveLoading, setArchiveLoading] = useState(false);

  useEffect(() => {
    if (!canWrite) return undefined;
    let active = true;
    usersApi
      .list({ limit: 50 })
      .then((res) => {
        if (active) setSalesUsers(res.data?.items || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [canWrite]);

  useEffect(() => {
    let active = true;
    companiesApi
      .list({
        search: debouncedSearch || undefined,
        industry: filters.industry || undefined,
        location: filters.location || undefined,
        size: filters.size || undefined,
        status: filters.status || undefined,
        intentLevel: filters.intentLevel || undefined,
        sortBy: filters.sortBy,
        sortOrder: filters.sortOrder,
        page: filters.page,
        limit: 10,
      })
      .then((res) => {
        if (active) {
          setSelectedIds([]);
          setState({
            loading: false,
            items: res.data.items || [],
            filterOptions: res.data.filterOptions || {
              industries: [],
              locations: [],
            },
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
            error: err.message || 'Failed to load companies.',
          }));
        }
      });

    return () => {
      active = false;
    };
  }, [debouncedSearch, filters, reloadKey]);

  const toggleColumn = useCallback((key) => {
    setVisibleCols((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  }, []);

  const isColVisible = (key) => visibleCols.includes(key);

  const toggleSelectRow = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const allSelectedOnPage =
    state.items.length > 0 &&
    state.items.every((c) => selectedIds.includes(c._id));

  const toggleSelectAll = () => {
    if (allSelectedOnPage) {
      setSelectedIds([]);
    } else {
      setSelectedIds(state.items.map((c) => c._id));
    }
  };

  const updateFilter = (key, val) => {
    setState((prev) => ({ ...prev, loading: true }));
    setFilters((prev) => ({ ...prev, [key]: val, page: 1 }));
  };

  const hasActiveFilters = Boolean(
    search ||
      filters.industry ||
      filters.location ||
      filters.size ||
      filters.status ||
      filters.intentLevel
  );

  const resetFilters = () => {
    setSearch('');
    setState((prev) => ({ ...prev, loading: true }));
    setFilters({
      industry: '',
      location: '',
      size: '',
      status: '',
      intentLevel: '',
      sortBy: 'intentScore',
      sortOrder: 'desc',
      page: 1,
    });
  };

  const handleSaveCompany = async (payload) => {
    try {
      if (editingCompany) {
        await companiesApi.update(editingCompany._id, payload);
        toast.success('Company updated', `${payload.name} has been saved.`);
      } else {
        await companiesApi.create(payload);
        toast.success('Company created', `${payload.name} added to target accounts.`);
      }
      setModalOpen(false);
      setEditingCompany(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast.error('Could not save company', err.message);
    }
  };

  const handleConfirmArchive = async () => {
    if (!archivingCompany) return;
    setArchiveLoading(true);
    try {
      await companiesApi.archive(archivingCompany._id);
      toast.success(
        'Company archived',
        `${archivingCompany.name} was archived while preserving activity history.`
      );
      setArchivingCompany(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast.error('Archive failed', err.message);
    } finally {
      setArchiveLoading(false);
    }
  };

  const handleBulkArchive = async () => {
    if (!selectedIds.length) return;
    setArchiveLoading(true);
    try {
      const res = await companiesApi.bulkArchive(selectedIds);
      toast.success(
        'Bulk archive complete',
        `${res.data.archivedCount} company account(s) archived.`
      );
      setSelectedIds([]);
      setBulkArchiveConfirm(false);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast.error('Bulk archive failed', err.message);
    } finally {
      setArchiveLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Target Companies & Accounts"
        description="Centralized B2B account directory prioritized by backend buying-intent score."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <ColumnVisibilityMenu
              columns={COMPANY_COLUMNS}
              visibleKeys={visibleCols}
              onToggle={toggleColumn}
            />
            {canWrite ? (
              <Button
                onClick={() => {
                  setEditingCompany(null);
                  setModalOpen(true);
                }}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add Company
              </Button>
            ) : null}
          </div>
        }
      />

      <Card className="p-3.5">
        <div className="flex flex-nowrap items-center gap-2 overflow-x-auto pb-0.5">
          <SearchInput
            value={search}
            onChange={(v) => {
              setSearch(v);
              setFilters((p) => ({ ...p, page: 1 }));
            }}
            placeholder="Search company, city..."
            className="min-w-[180px] flex-[1.5]"
          />

          <Select
            aria-label="Filter by industry"
            value={filters.industry}
            onChange={(e) => updateFilter('industry', e.target.value)}
            className="w-[122px] shrink-0"
          >
            <option value="">All Industries</option>
            {state.filterOptions.industries.map((ind) => (
              <option key={ind} value={ind}>
                {ind}
              </option>
            ))}
          </Select>

          <Select
            aria-label="Filter by location"
            value={filters.location}
            onChange={(e) => updateFilter('location', e.target.value)}
            className="w-[120px] shrink-0"
          >
            <option value="">All Locations</option>
            {state.filterOptions.locations.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </Select>

          <Select
            aria-label="Filter by company size"
            value={filters.size}
            onChange={(e) => updateFilter('size', e.target.value)}
            className="w-[104px] shrink-0"
          >
            <option value="">All Sizes</option>
            {COMPANY_SIZES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>

          <Select
            aria-label="Filter by status"
            value={filters.status}
            onChange={(e) => updateFilter('status', e.target.value)}
            className="w-[112px] shrink-0"
          >
            <option value="">All Statuses</option>
            {COMPANY_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </Select>

          <Select
            aria-label="Filter by intent level"
            value={filters.intentLevel}
            onChange={(e) => updateFilter('intentLevel', e.target.value)}
            className="w-[126px] shrink-0"
          >
            <option value="">All Intent</option>
            {INTENT_LEVELS.map((lvl) => (
              <option key={lvl} value={lvl}>
                {lvl} Intent
              </option>
            ))}
          </Select>

          <Select
            aria-label="Sort companies"
            value={`${filters.sortBy}:${filters.sortOrder}`}
            onChange={(e) => {
              const [sortBy, sortOrder] = e.target.value.split(':');
              setState((prev) => ({ ...prev, loading: true }));
              setFilters((prev) => ({
                ...prev,
                sortBy,
                sortOrder,
                page: 1,
              }));
            }}
            className="w-[154px] shrink-0"
          >
            <option value="intentScore:desc">Sort: Intent (High → Low)</option>
            <option value="intentScore:asc">Sort: Intent (Low → High)</option>
            <option value="annualRevenue:desc">Sort: Revenue (High → Low)</option>
            <option value="annualRevenue:asc">Sort: Revenue (Low → High)</option>
            <option value="createdAt:desc">Sort: Newest Added</option>
            <option value="name:asc">Sort: Name (A → Z)</option>
          </Select>

          {hasActiveFilters ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={resetFilters}
              className="h-9 shrink-0 px-2.5"
              title="Reset all filters"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset</span>
            </Button>
          ) : null}
        </div>
      </Card>

      {canWrite ? (
        <BulkActionBar
          selectedCount={selectedIds.length}
          onClear={() => setSelectedIds([])}
        >
          <Button
            variant="outlineDanger"
            size="sm"
            onClick={() => setBulkArchiveConfirm(true)}
          >
            <Archive className="h-3.5 w-3.5" />
            Archive Selected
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
            <TableSkeleton rows={6} columns={5} />
          ) : state.items.length === 0 ? (
            <EmptyState
              icon={Building2}
              title={
                hasActiveFilters
                  ? 'No companies match your active filters'
                  : 'No target companies yet'
              }
              description={
                hasActiveFilters
                  ? 'Try clearing search terms or broadening filter criteria.'
                  : 'Add target jewellery manufacturers, wholesalers, or retailers to begin tracking buying intent.'
              }
              actionLabel={
                hasActiveFilters
                  ? 'Reset Filters'
                  : canWrite
                    ? 'Add First Company'
                    : undefined
              }
              onAction={
                hasActiveFilters
                  ? resetFilters
                  : canWrite
                    ? () => setModalOpen(true)
                    : undefined
              }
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
                          aria-label="Select all companies on page"
                          checked={allSelectedOnPage}
                          onChange={toggleSelectAll}
                          className="h-4 w-4 rounded border-border accent-primary"
                        />
                      </th>
                    ) : null}
                    <th className="px-4 py-3">Company</th>
                    {isColVisible('industry') ? (
                      <th className="px-4 py-3">Industry &amp; Size</th>
                    ) : null}
                    {isColVisible('location') ? (
                      <th className="px-4 py-3">Location</th>
                    ) : null}
                    {isColVisible('status') ? (
                      <th className="px-4 py-3">Status</th>
                    ) : null}
                    {isColVisible('intent') ? (
                      <th className="px-4 py-3">Intent Score</th>
                    ) : null}
                    {isColVisible('revenue') ? (
                      <th className="px-4 py-3 text-right">Est. Revenue</th>
                    ) : null}
                    {isColVisible('owner') ? (
                      <th className="px-4 py-3">Owner</th>
                    ) : null}
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {state.items.map((company) => (
                    <tr
                      key={company._id}
                      className="transition-colors hover:bg-surface-muted/40"
                    >
                      {canWrite ? (
                        <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            aria-label={`Select ${company.name}`}
                            checked={selectedIds.includes(company._id)}
                            onChange={() => toggleSelectRow(company._id)}
                            className="h-4 w-4 rounded border-border accent-primary"
                          />
                        </td>
                      ) : null}
                      <td className="px-4 py-3">
                        <Link
                          to={`/companies/${company._id}`}
                          className="font-semibold text-navy hover:text-primary hover:underline"
                        >
                          {company.name}
                        </Link>
                        <div className="text-xs text-ink-muted">
                          Added {formatDate(company.createdAt)}
                        </div>
                      </td>
                      {isColVisible('industry') ? (
                        <td className="px-4 py-3">
                          <div className="text-xs font-medium text-ink">
                            {company.industry}
                          </div>
                          <div className="text-xs text-ink-muted">
                            {company.size} · {company.employeeCount} emp.
                          </div>
                        </td>
                      ) : null}
                      {isColVisible('location') ? (
                        <td className="px-4 py-3 text-xs text-secondary">
                          {company.location}
                        </td>
                      ) : null}
                      {isColVisible('status') ? (
                        <td className="px-4 py-3">
                          <CompanyStatusBadge status={company.status} />
                        </td>
                      ) : null}
                      {isColVisible('intent') ? (
                        <td className="px-4 py-3">
                          <IntentBadge
                            score={company.intentScore}
                            level={company.intentLevel}
                          />
                        </td>
                      ) : null}
                      {isColVisible('revenue') ? (
                        <td className="px-4 py-3 text-right text-xs font-medium text-ink tabular-nums">
                          {formatCompactINR(company.annualRevenue)}
                        </td>
                      ) : null}
                      {isColVisible('owner') ? (
                        <td className="px-4 py-3 text-xs text-ink-muted">
                          {company.assignedTo?.name || 'Unassigned'}
                        </td>
                      ) : null}
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Link
                            to={`/companies/${company._id}`}
                            aria-label={`View ${company.name}`}
                            className="rounded-lg p-1.5 text-secondary hover:bg-surface-muted hover:text-primary"
                          >
                            <Eye className="h-4 w-4" />
                          </Link>
                          {canWrite ? (
                            <>
                              <button
                                type="button"
                                aria-label={`Edit ${company.name}`}
                                onClick={() => {
                                  setEditingCompany(company);
                                  setModalOpen(true);
                                }}
                                className="cursor-pointer rounded-lg p-1.5 text-secondary hover:bg-surface-muted hover:text-ink"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                aria-label={`Archive ${company.name}`}
                                onClick={() => setArchivingCompany(company)}
                                className="cursor-pointer rounded-lg p-1.5 text-secondary hover:bg-danger-bg hover:text-danger"
                              >
                                <Archive className="h-4 w-4" />
                              </button>
                            </>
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
            onPageChange={(nextPage) => {
              setState((prev) => ({ ...prev, loading: true }));
              setFilters((prev) => ({ ...prev, page: nextPage }));
            }}
          />
        </Card>
      )}

      <CompanyFormModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingCompany(null);
        }}
        onSubmitCompany={handleSaveCompany}
        initialData={editingCompany}
        salesUsers={salesUsers}
      />

      <ConfirmDialog
        open={Boolean(archivingCompany)}
        onClose={() => setArchivingCompany(null)}
        onConfirm={handleConfirmArchive}
        loading={archiveLoading}
        title="Archive Company Account"
        description={`Are you sure you want to archive "${archivingCompany?.name}"? It will be removed from active listings and new campaign targeting while preserving historical leads and activity events.`}
        confirmLabel="Archive Company"
      />

      <ConfirmDialog
        open={bulkArchiveConfirm}
        onClose={() => setBulkArchiveConfirm(false)}
        onConfirm={handleBulkArchive}
        loading={archiveLoading}
        title="Archive Selected Companies"
        description={`Archive ${selectedIds.length} selected company account(s)? Historical leads and activity logs remain preserved.`}
        confirmLabel="Archive Selected"
      />
    </div>
  );
}
