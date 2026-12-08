import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Archive, Eye, Megaphone, Pencil, Plus, RotateCcw } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { useToast } from '@/app/providers/ToastProvider';
import { useDebounce } from '@/hooks/useDebounce';
import { campaignsApi } from '@/services/operations.api';
import { CAMPAIGN_STATUSES, ROLES } from '@/lib/constants';
import { formatDate } from '@/lib/formatters';
import { CampaignStatusBadge } from '@/components/ui/Badges';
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
import { CampaignFormModal } from './CampaignFormModal';

const CAMPAIGN_COLUMNS = [
  { key: 'name', label: 'Campaign', locked: true },
  { key: 'criteria', label: 'Audience Criteria' },
  { key: 'status', label: 'Status' },
  { key: 'accounts', label: 'Accounts' },
  { key: 'enquiries', label: 'Enquiries' },
  { key: 'conversions', label: 'Conversions' },
];

export function CampaignsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const canManage = [ROLES.ADMIN, ROLES.MARKETING_MANAGER].includes(user?.role);

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [statusFilter, setStatusFilter] = useState('');
  const [sortOption, setSortOption] = useState('createdAt:desc');
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);

  const [visibleCols, setVisibleCols] = useState(() =>
    CAMPAIGN_COLUMNS.map((c) => c.key)
  );
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkArchiveConfirm, setBulkArchiveConfirm] = useState(false);

  const [state, setState] = useState({
    loading: true,
    items: [],
    pagination: null,
    error: null,
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState(null);
  const [archivingCampaign, setArchivingCampaign] = useState(null);
  const [archiveLoading, setArchiveLoading] = useState(false);

  useEffect(() => {
    let active = true;
    const [sortBy, sortOrder] = sortOption.split(':');
    campaignsApi
      .list({
        search: debouncedSearch || undefined,
        status: statusFilter || undefined,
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
          setState((p) => ({
            ...p,
            loading: false,
            error: err.message || 'Could not load campaigns.',
          }));
        }
      });
    return () => {
      active = false;
    };
  }, [debouncedSearch, statusFilter, sortOption, page, reloadKey]);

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
      if (editingCampaign) {
        await campaignsApi.update(editingCampaign._id, payload);
        toast.success('Campaign updated', payload.name);
      } else {
        await campaignsApi.create(payload);
        toast.success('Campaign created', payload.name);
      }
      setModalOpen(false);
      setEditingCampaign(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast.error('Save failed', err.message);
    }
  };

  const handleArchive = async () => {
    if (!archivingCampaign) return;
    setArchiveLoading(true);
    try {
      await campaignsApi.archive(archivingCampaign._id);
      toast.success('Campaign archived', archivingCampaign.name);
      setArchivingCampaign(null);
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
      const res = await campaignsApi.bulkArchive(selectedIds);
      toast.success(
        'Campaigns archived',
        `${res.data.archivedCount} campaign(s) archived.`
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

  const hasFilters = Boolean(
    search || statusFilter || sortOption !== 'createdAt:desc'
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="ABM Marketing Campaigns"
        description="Build targeted account segments by industry, geography, company size, and minimum buying-intent score."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <ColumnVisibilityMenu
              columns={CAMPAIGN_COLUMNS}
              visibleKeys={visibleCols}
              onToggle={toggleColumn}
            />
            {canManage ? (
              <Button
                onClick={() => {
                  setEditingCampaign(null);
                  setModalOpen(true);
                }}
              >
                <Plus className="h-4 w-4" />
                Create Campaign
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
            placeholder="Search campaign name, industry, location..."
            className="min-w-60 flex-1"
          />

          <Select
            aria-label="Filter by campaign status"
            value={statusFilter}
            onChange={(e) => {
              setState((p) => ({ ...p, loading: true }));
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="w-40"
          >
            <option value="">All Statuses</option>
            {CAMPAIGN_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </Select>

          <Select
            aria-label="Sort campaigns"
            value={sortOption}
            onChange={(e) => {
              setState((p) => ({ ...p, loading: true }));
              setSortOption(e.target.value);
              setPage(1);
            }}
            className="w-48"
          >
            <option value="createdAt:desc">Sort: Newest Created</option>
            <option value="startDate:desc">Sort: Start Date (Latest)</option>
            <option value="minimumIntentScore:desc">
              Sort: Min Intent Score
            </option>
            <option value="name:asc">Sort: Name (A → Z)</option>
          </Select>

          {hasFilters ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearch('');
                setStatusFilter('');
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

      {canManage ? (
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
            <TableSkeleton rows={5} columns={5} />
          ) : state.items.length === 0 ? (
            <EmptyState
              icon={Megaphone}
              title="No marketing campaigns found"
              description="Create an ABM campaign targeting high-intent jewellery businesses."
              actionLabel={canManage ? 'Create Campaign' : undefined}
              onAction={canManage ? () => setModalOpen(true) : undefined}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-surface-muted/70 text-xs font-medium text-secondary">
                  <tr>
                    {canManage ? (
                      <th className="w-10 px-4 py-3">
                        <input
                          type="checkbox"
                          aria-label="Select all campaigns on page"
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
                    <th className="px-4 py-3">Campaign</th>
                    {isColVisible('criteria') ? (
                      <th className="px-4 py-3">Audience Criteria</th>
                    ) : null}
                    {isColVisible('status') ? (
                      <th className="px-4 py-3">Status</th>
                    ) : null}
                    {isColVisible('accounts') ? (
                      <th className="px-4 py-3 text-right">Accounts</th>
                    ) : null}
                    {isColVisible('enquiries') ? (
                      <th className="px-4 py-3 text-right">Enquiries</th>
                    ) : null}
                    {isColVisible('conversions') ? (
                      <th className="px-4 py-3 text-right">Conversions</th>
                    ) : null}
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {state.items.map((camp) => (
                    <tr key={camp._id} className="hover:bg-surface-muted/40">
                      {canManage ? (
                        <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            aria-label={`Select ${camp.name}`}
                            checked={selectedIds.includes(camp._id)}
                            onChange={() => toggleRow(camp._id)}
                            className="h-4 w-4 rounded border-border accent-primary"
                          />
                        </td>
                      ) : null}
                      <td className="px-4 py-3">
                        <Link
                          to={`/campaigns/${camp._id}`}
                          className="font-semibold text-navy hover:text-primary hover:underline"
                        >
                          {camp.name}
                        </Link>
                        <div className="text-xs text-ink-muted">
                          {formatDate(camp.startDate)} – {formatDate(camp.endDate)}
                        </div>
                      </td>
                      {isColVisible('criteria') ? (
                        <td className="px-4 py-3 text-xs text-secondary">
                          <div>
                            {camp.targetIndustry || 'Any Industry'} ·{' '}
                            {camp.targetLocation || 'Any Location'}
                          </div>
                          <div className="text-ink-muted">
                            Intent ≥ {camp.minimumIntentScore}
                            {camp.targetSizes?.length
                              ? ` · ${camp.targetSizes.join(', ')}`
                              : ''}
                          </div>
                        </td>
                      ) : null}
                      {isColVisible('status') ? (
                        <td className="px-4 py-3">
                          <CampaignStatusBadge status={camp.status} />
                        </td>
                      ) : null}
                      {isColVisible('accounts') ? (
                        <td className="px-4 py-3 text-right text-xs font-semibold text-navy tabular-nums">
                          {camp.analytics?.targetedCompanies ?? 0}
                        </td>
                      ) : null}
                      {isColVisible('enquiries') ? (
                        <td className="px-4 py-3 text-right text-xs tabular-nums">
                          {camp.analytics?.enquiries ?? 0}
                        </td>
                      ) : null}
                      {isColVisible('conversions') ? (
                        <td className="px-4 py-3 text-right text-xs font-semibold text-success tabular-nums">
                          {camp.analytics?.convertedLeads ?? 0} (
                          {camp.analytics?.conversionRate ?? 0}%)
                        </td>
                      ) : null}
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Link
                            to={`/campaigns/${camp._id}`}
                            aria-label={`View ${camp.name}`}
                            className="rounded-lg p-1.5 text-secondary hover:bg-surface-muted hover:text-primary"
                          >
                            <Eye className="h-4 w-4" />
                          </Link>
                          {canManage ? (
                            <>
                              <button
                                type="button"
                                aria-label={`Edit ${camp.name}`}
                                onClick={() => {
                                  setEditingCampaign(camp);
                                  setModalOpen(true);
                                }}
                                className="cursor-pointer rounded-lg p-1.5 text-secondary hover:bg-surface-muted hover:text-ink"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                aria-label={`Archive ${camp.name}`}
                                onClick={() => setArchivingCampaign(camp)}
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
            onPageChange={(next) => {
              setState((p) => ({ ...p, loading: true }));
              setPage(next);
            }}
          />
        </Card>
      )}

      <CampaignFormModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingCampaign(null);
        }}
        initialData={editingCampaign}
        onSubmitCampaign={handleSave}
      />

      <ConfirmDialog
        open={Boolean(archivingCampaign)}
        onClose={() => setArchivingCampaign(null)}
        onConfirm={handleArchive}
        loading={archiveLoading}
        title="Archive Campaign"
        description={`Archive "${archivingCampaign?.name}"?`}
        confirmLabel="Archive Campaign"
      />

      <ConfirmDialog
        open={bulkArchiveConfirm}
        onClose={() => setBulkArchiveConfirm(false)}
        onConfirm={handleBulkArchive}
        loading={archiveLoading}
        title="Archive Selected Campaigns"
        description={`Archive ${selectedIds.length} selected campaign(s)?`}
        confirmLabel="Archive Selected"
      />
    </div>
  );
}
