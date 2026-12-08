import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  Building2,
  MessageSquare,
  Pencil,
  Percent,
  Plus,
  RefreshCw,
  Trash2,
  Users,
  Zap,
} from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { useToast } from '@/app/providers/ToastProvider';
import { companiesApi } from '@/services/companies.api';
import { campaignsApi } from '@/services/operations.api';
import { ROLES } from '@/lib/constants';
import { formatDate } from '@/lib/formatters';
import {
  Badge,
  CampaignStatusBadge,
  IntentBadge,
} from '@/components/ui/Badges';
import { Button } from '@/components/ui/Button';
import { Card, StatCard } from '@/components/ui/Card';
import {
  EmptyState,
  ErrorState,
} from '@/components/ui/FeedbackStates';
import { DetailPageSkeleton } from '@/components/ui/Skeletons';
import { Select } from '@/components/ui/FormControls';
import { CampaignFormModal } from './CampaignFormModal';

export function CampaignDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const canManage = [ROLES.ADMIN, ROLES.MARKETING_MANAGER].includes(user?.role);

  const [reloadKey, setReloadKey] = useState(0);
  const [state, setState] = useState({
    loading: true,
    details: null,
    error: null,
  });

  const [allCompanies, setAllCompanies] = useState([]);
  const [selectedAddCompanyId, setSelectedAddCompanyId] = useState('');
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [syncLoading, setSyncLoading] = useState(false);
  const [addLoading, setAddLoading] = useState(false);
  const [simulatingId, setSimulatingId] = useState('');

  useEffect(() => {
    if (!canManage) return undefined;
    let active = true;
    companiesApi
      .list({ limit: 100, sortBy: 'intentScore', sortOrder: 'desc' })
      .then((res) => {
        if (active) setAllCompanies(res.data?.items || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [canManage]);

  useEffect(() => {
    let active = true;
    campaignsApi
      .getDetails(id)
      .then((res) => {
        if (active) {
          setState({ loading: false, details: res.data, error: null });
        }
      })
      .catch((err) => {
        if (active) {
          setState({
            loading: false,
            details: null,
            error: err.message || 'Could not load campaign details.',
          });
        }
      });
    return () => {
      active = false;
    };
  }, [id, reloadKey]);

  if (state.loading && !state.details) {
    return <DetailPageSkeleton />;
  }

  if (state.error || !state.details) {
    return (
      <div className="space-y-4">
        <Link
          to="/campaigns"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Campaigns
        </Link>
        <ErrorState
          message={state.error || 'Campaign not found.'}
          onRetry={() => setReloadKey((k) => k + 1)}
        />
      </div>
    );
  }

  const { campaign, analytics, targetAccounts } = state.details;
  const existingIds = new Set(
    targetAccounts.map((m) => String(m.company._id))
  );
  const availableToAdd = allCompanies.filter(
    (c) => !existingIds.has(String(c._id))
  );

  const handleSyncAudience = async () => {
    setSyncLoading(true);
    try {
      const res = await campaignsApi.syncAudience(id);
      toast.success(
        'Audience synced',
        `${res.data.newlyAddedCount || 0} newly matching accounts added.`
      );
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast.error('Sync failed', err.message);
    } finally {
      setSyncLoading(false);
    }
  };

  const handleAddAccount = async () => {
    if (!selectedAddCompanyId) return;
    setAddLoading(true);
    try {
      await campaignsApi.addAccounts(id, [selectedAddCompanyId]);
      toast.success('Account added', 'Company added to CampaignAccounts.');
      setSelectedAddCompanyId('');
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast.error('Add failed', err.message);
    } finally {
      setAddLoading(false);
    }
  };

  const handleSimulateTouch = async (companyId, companyName) => {
    setSimulatingId(companyId);
    try {
      await campaignsApi.simulateEngagement(id, {
        companyId,
        action: 'PRICING_PAGE_VISIT',
      });
      toast.info(
        'Simulated engagement recorded (Demo)',
        `Recorded a demo pricing visit for ${companyName}.`
      );
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast.error('Simulation failed', err.message);
    } finally {
      setSimulatingId('');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/campaigns"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-secondary hover:text-primary"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Campaigns
        </Link>

        {canManage ? (
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              loading={syncLoading}
              onClick={handleSyncAudience}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Re-sync Matching Accounts
            </Button>
            <Button size="sm" onClick={() => setEditModalOpen(true)}>
              <Pencil className="h-3.5 w-3.5" />
              Edit Campaign
            </Button>
          </div>
        ) : null}
      </div>

      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-semibold text-navy">
                {campaign.name}
              </h1>
              <CampaignStatusBadge status={campaign.status} />
            </div>
            <p className="mt-1.5 max-w-3xl text-sm text-secondary">
              {campaign.description}
            </p>
          </div>
          <Badge className="border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-300">
            Educational ABM Mode (No External Email/Ad Delivery)
          </Badge>
        </div>

        <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-border pt-4 text-xs sm:grid-cols-5">
          <div>
            <dt className="text-ink-muted">Target Industry</dt>
            <dd className="mt-0.5 font-semibold text-navy">
              {campaign.targetIndustry || 'All Industries'}
            </dd>
          </div>
          <div>
            <dt className="text-ink-muted">Target Location</dt>
            <dd className="mt-0.5 font-semibold text-navy">
              {campaign.targetLocation || 'All Locations'}
            </dd>
          </div>
          <div>
            <dt className="text-ink-muted">Min Intent Score</dt>
            <dd className="mt-0.5 font-semibold text-navy tabular-nums">
              ≥ {campaign.minimumIntentScore} / 100
            </dd>
          </div>
          <div>
            <dt className="text-ink-muted">Company Sizes</dt>
            <dd className="mt-0.5 font-semibold text-navy">
              {campaign.targetSizes?.length
                ? campaign.targetSizes.join(', ')
                : 'All Sizes'}
            </dd>
          </div>
          <div>
            <dt className="text-ink-muted">Schedule &amp; Goal</dt>
            <dd className="mt-0.5 font-semibold text-navy">
              {formatDate(campaign.startDate)} – {formatDate(campaign.endDate)} (Goal:{' '}
              {campaign.targetConversions} conv.)
            </dd>
          </div>
        </dl>
      </Card>

      {/* 5 Required Campaign Analytics KPIs */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          label="Targeted Companies"
          value={analytics.targetedCompanies}
          subtitle="In CampaignAccounts"
          icon={Building2}
        />
        <StatCard
          label="Contacts Targeted"
          value={analytics.targetedContacts}
          subtitle="Mapped stakeholders"
          icon={Users}
        />
        <StatCard
          label="Enquiries"
          value={analytics.enquiries}
          subtitle="Website & campaign enquiries"
          icon={MessageSquare}
        />
        <StatCard
          label="Converted Leads"
          value={analytics.convertedLeads}
          subtitle={`Goal: ${campaign.targetConversions}`}
          icon={Award}
        />
        <StatCard
          label="Conversion Rate"
          value={`${analytics.conversionRate}%`}
          subtitle="Converted / targeted accounts"
          icon={Percent}
        />
      </section>

      {/* Target Accounts Membership Table */}
      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4">
          <div>
            <h2 className="text-base font-semibold text-navy">
              Targeted Accounts ({targetAccounts.length})
            </h2>
            <p className="text-xs text-ink-muted">
              Persisted in <code>CampaignAccounts</code> with unique campaign-company membership
            </p>
          </div>

          {canManage && availableToAdd.length > 0 ? (
            <div className="flex items-center gap-2">
              <Select
                aria-label="Select company to add to campaign"
                value={selectedAddCompanyId}
                onChange={(e) => setSelectedAddCompanyId(e.target.value)}
                className="w-60"
              >
                <option value="">Add target company manually...</option>
                {availableToAdd.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name} (Score: {c.intentScore})
                  </option>
                ))}
              </Select>
              <Button
                size="sm"
                disabled={!selectedAddCompanyId}
                loading={addLoading}
                onClick={handleAddAccount}
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </Button>
            </div>
          ) : null}
        </div>

        {targetAccounts.length === 0 ? (
          <EmptyState
            title="No companies currently targeted"
            description="Click Re-sync Matching Accounts or add companies manually above."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-surface-muted/70 text-xs font-medium text-secondary">
                <tr>
                  <th className="px-4 py-3">Company</th>
                  <th className="px-4 py-3">Industry &amp; Location</th>
                  <th className="px-4 py-3">Live Intent</th>
                  <th className="px-4 py-3">Selection</th>
                  <th className="px-4 py-3 text-right">Contacts</th>
                  <th className="px-4 py-3 text-right">Converted Leads</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {targetAccounts.map((item) => (
                  <tr
                    key={item.membershipId}
                    className="hover:bg-surface-muted/40"
                  >
                    <td className="px-4 py-3">
                      <Link
                        to={`/companies/${item.company._id}`}
                        className="font-semibold text-navy hover:text-primary hover:underline"
                      >
                        {item.company.name}
                      </Link>
                      <div className="text-xs text-ink-muted">
                        {item.company.size} · {item.company.status}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-secondary">
                      <div>{item.company.industry}</div>
                      <div className="text-ink-muted">{item.company.location}</div>
                    </td>
                    <td className="px-4 py-3">
                      <IntentBadge
                        score={item.company.intentScore}
                        level={item.company.intentLevel}
                      />
                    </td>
                    <td className="px-4 py-3 text-xs text-ink-muted">
                      <div>{item.selectionMode}</div>
                      {item.simulatedTouches > 0 ? (
                        <span className="text-[11px] text-amber-700">
                          Demo / Simulated touches: {item.simulatedTouches}
                        </span>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 text-right text-xs tabular-nums">
                      {item.contactsCount}
                    </td>
                    <td className="px-4 py-3 text-right text-xs font-semibold text-success tabular-nums">
                      {item.convertedLeads} / {item.totalLeads}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {canManage ? (
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            variant="secondary"
                            size="sm"
                            loading={simulatingId === item.company._id}
                            onClick={() =>
                              handleSimulateTouch(
                                item.company._id,
                                item.company.name
                              )
                            }
                          >
                            <Zap className="h-3.5 w-3.5 text-amber-600" />
                            Simulate Visit (Demo)
                          </Button>
                          <button
                            type="button"
                            aria-label={`Remove ${item.company.name} from campaign`}
                            onClick={async () => {
                              try {
                                await campaignsApi.removeAccount(
                                  id,
                                  item.company._id
                                );
                                toast.success(
                                  'Removed from campaign',
                                  item.company.name
                                );
                                setReloadKey((k) => k + 1);
                              } catch (err) {
                                toast.error('Remove failed', err.message);
                              }
                            }}
                            className="cursor-pointer rounded-lg p-1.5 text-secondary hover:bg-danger-bg hover:text-danger"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <CampaignFormModal
        open={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        initialData={campaign}
        onSubmitCampaign={async (payload) => {
          try {
            await campaignsApi.update(id, payload);
            toast.success('Campaign updated', payload.name);
            setEditModalOpen(false);
            setReloadKey((k) => k + 1);
          } catch (err) {
            toast.error('Update failed', err.message);
          }
        }}
      />
    </div>
  );
}
