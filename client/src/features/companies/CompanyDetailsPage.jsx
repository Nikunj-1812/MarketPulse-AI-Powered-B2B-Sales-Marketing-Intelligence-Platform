import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Activity as ActivityIcon,
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Globe,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  Users,
} from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import { useToast } from '@/app/providers/ToastProvider';
import { companiesApi } from '@/services/companies.api';
import { contactsApi } from '@/services/contacts.api';
import { leadsApi } from '@/services/leads.api';
import { tasksApi } from '@/services/operations.api';
import { usersApi } from '@/services/users.api';
import { ACTIVITY_LABELS, ROLES } from '@/lib/constants';
import {
  formatCompactINR,
  formatDate,
  formatDateTime,
  formatINR,
} from '@/lib/formatters';
import {
  Badge,
  CampaignStatusBadge,
  CompanyStatusBadge,
  IntentBadge,
  LeadStatusBadge,
  TaskStatusBadge,
} from '@/components/ui/Badges';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import {
  EmptyState,
  ErrorState,
} from '@/components/ui/FeedbackStates';
import { DetailPageSkeleton } from '@/components/ui/Skeletons';
import { CompanyFormModal } from './CompanyFormModal';
import { ContactFormModal } from '@/features/contacts/ContactFormModal';
import { LeadFormModal } from '@/features/leads/LeadFormModal';
import { TaskFormModal } from '@/features/tasks/TaskFormModal';

const TABS = [
  { id: 'overview', label: 'Intent Breakdown' },
  { id: 'activities', label: 'Activity Timeline' },
  { id: 'contacts', label: 'Contacts' },
  { id: 'leads', label: 'Leads' },
  { id: 'tasks', label: 'Tasks' },
  { id: 'campaigns', label: 'Campaigns' },
];

export function CompanyDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();

  const canEditCompany = [ROLES.ADMIN, ROLES.SALES_MANAGER].includes(user?.role);
  const canEditCrm = [
    ROLES.ADMIN,
    ROLES.SALES_MANAGER,
    ROLES.SALES_REP,
  ].includes(user?.role);

  const [activeTab, setActiveTab] = useState('overview');
  const [reloadKey, setReloadKey] = useState(0);
  const [state, setState] = useState({
    loading: true,
    details: null,
    error: null,
  });

  const [salesUsers, setSalesUsers] = useState([]);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [contactModalOpen, setContactModalOpen] = useState(false);
  const [leadModalOpen, setLeadModalOpen] = useState(false);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [recalcLoading, setRecalcLoading] = useState(false);

  useEffect(() => {
    if (user?.role === ROLES.MARKETING_MANAGER) return undefined;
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
  }, [user?.role]);

  useEffect(() => {
    let active = true;
    companiesApi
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
            error: err.message || 'Could not load company workspace.',
          });
        }
      });
    return () => {
      active = false;
    };
  }, [id, reloadKey]);

  const handleRecalculate = async () => {
    setRecalcLoading(true);
    try {
      await companiesApi.recalculateIntent(id);
      toast.success('Intent recalculated', 'Score verified from persisted activities.');
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast.error('Recalculation failed', err.message);
    } finally {
      setRecalcLoading(false);
    }
  };

  if (state.loading && !state.details) {
    return <DetailPageSkeleton />;
  }

  if (state.error || !state.details) {
    return (
      <div className="space-y-4">
        <Link
          to="/companies"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Companies
        </Link>
        <ErrorState
          message={state.error || 'Company not found.'}
          onRetry={() => setReloadKey((k) => k + 1)}
        />
      </div>
    );
  }

  const {
    company,
    intentBreakdown,
    contacts,
    leads,
    activities,
    tasks,
    campaigns,
    summary,
  } = state.details;

  const demoSiteUrl = import.meta.env.VITE_DEMO_SITE_URL || 'http://localhost:5174';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/companies"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-secondary hover:text-primary"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Companies
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {company.demoVisitorKey ? (
            <a
              href={`${demoSiteUrl}/?demoCompany=${encodeURIComponent(company.demoVisitorKey)}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 text-xs font-medium text-ink hover:bg-surface-muted"
            >
              <span>Simulate Visits on Demo ERP Site</span>
              <ExternalLink className="h-3.5 w-3.5 text-ink-muted" />
            </a>
          ) : null}

          {canEditCompany ? (
            <>
              <Button
                variant="secondary"
                size="sm"
                onClick={handleRecalculate}
                loading={recalcLoading}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Recalculate Score
              </Button>
              <Button size="sm" onClick={() => setEditModalOpen(true)}>
                <Pencil className="h-3.5 w-3.5" />
                Edit Account
              </Button>
            </>
          ) : null}
        </div>
      </div>

      {/* Account Header & Intent Score Card */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="p-6 lg:col-span-8">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-semibold text-navy">
                  {company.name}
                </h1>
                <CompanyStatusBadge status={company.status} />
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-ink-muted">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  {company.location}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Users className="h-3.5 w-3.5" />
                  {company.employeeCount} employees ({company.size})
                </span>
                {company.website ? (
                  <a
                    href={company.website}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-primary hover:underline"
                  >
                    <Globe className="h-3.5 w-3.5" />
                    {company.website.replace(/^https?:\/\//, '')}
                  </a>
                ) : null}
              </div>
            </div>
          </div>

          <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-border pt-4 sm:grid-cols-4">
            <div>
              <dt className="text-xs text-ink-muted">Industry</dt>
              <dd className="mt-0.5 text-sm font-medium text-navy">
                {company.industry}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-ink-muted">Est. Annual Revenue</dt>
              <dd className="mt-0.5 text-sm font-semibold text-navy tabular-nums">
                {formatCompactINR(company.annualRevenue)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-ink-muted">Assigned Owner</dt>
              <dd className="mt-0.5 text-sm font-medium text-navy">
                {company.assignedTo?.name || 'Unassigned'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-ink-muted">Demo Tracking Key</dt>
              <dd className="mt-0.5 truncate font-mono text-xs text-secondary">
                {company.demoVisitorKey || '—'}
              </dd>
            </div>
          </dl>
        </Card>

        <Card className="flex flex-col justify-between p-6 lg:col-span-4">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-secondary">
                Buying-Intent Score
              </span>
              <IntentBadge
                score={company.intentScore}
                level={company.intentLevel}
                showScore={false}
              />
            </div>

            <div className="mt-3 flex items-baseline gap-1.5">
              <span className="text-4xl font-bold text-navy tabular-nums">
                {company.intentScore}
              </span>
              <span className="text-sm text-ink-muted">/ 100</span>
            </div>

            <div
              className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-surface-muted"
              role="progressbar"
              aria-valuenow={company.intentScore}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Company buying-intent score out of 100"
            >
              <div
                className={`h-full rounded-full transition-all ${
                  company.intentScore >= 70
                    ? 'bg-emerald-600'
                    : company.intentScore >= 40
                      ? 'bg-amber-500'
                      : 'bg-slate-500'
                }`}
                style={{ width: `${Math.min(100, company.intentScore)}%` }}
              />
            </div>
          </div>

          <p className="mt-4 text-[11px] text-ink-muted">
            Rule-based engagement score derived from {summary.activitiesCount}{' '}
            recorded website events (0–39 Low, 40–69 Medium, 70–100 High).
            {intentBreakdown?.cappedAmount > 0
              ? ` Raw points (${intentBreakdown.rawScore}) normalized to 100 cap.`
              : ''}
          </p>
        </Card>
      </div>

      {/* Workspace Tabs */}
      <div className="border-b border-border">
        <nav aria-label="Account workspace sections" className="-mb-px flex flex-wrap gap-4">
          {TABS.filter(
            (t) => !(t.id === 'campaigns' && user?.role === ROLES.SALES_REP)
          ).map((tab) => {
            const countMap = {
              activities: summary.activitiesCount,
              contacts: summary.contactsCount,
              leads: summary.leadsCount,
              tasks: summary.tasksCount,
              campaigns: summary.campaignsCount,
            };
            const count = countMap[tab.id];
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`cursor-pointer border-b-2 px-1 py-3 text-sm font-medium transition-colors ${
                  isActive
                    ? 'border-primary text-primary'
                    : 'border-transparent text-ink-muted hover:border-slate-300 hover:text-ink'
                }`}
              >
                {tab.label}
                {typeof count === 'number' ? (
                  <span className="ml-1.5 rounded-full bg-surface-muted px-2 py-0.5 text-xs text-secondary tabular-nums">
                    {count}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Tab 1: Explainable Intent Score Breakdown */}
      {activeTab === 'overview' ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="p-5 lg:col-span-5">
            <h2 className="text-sm font-semibold text-navy">
              Points by Signal Category
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              Aggregated contribution by event rule
            </p>

            {intentBreakdown?.byEventType?.length ? (
              <ul className="mt-4 divide-y divide-border">
                {intentBreakdown.byEventType.map((row) => (
                  <li
                    key={row.eventType}
                    className="flex items-center justify-between py-2.5 text-sm"
                  >
                    <div>
                      <span className="font-medium text-ink">{row.label}</span>
                      <span className="ml-2 text-xs text-ink-muted">
                        ({row.count}×)
                      </span>
                    </div>
                    <span className="font-semibold text-success tabular-nums">
                      +{row.points} pts
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                icon={ActivityIcon}
                title="No intent signals recorded yet"
                description="Use the Demo Jewellery ERP Website link above to generate tracked page visits, brochure downloads, or enquiries."
              />
            )}
          </Card>

          <Card className="p-5 lg:col-span-7">
            <h2 className="text-sm font-semibold text-navy">
              Event-by-Event Scoring Ledger
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              Exact backend calculation log (including 30m/24h repeat-visit rule evaluation)
            </p>

            {intentBreakdown?.contributions?.length ? (
              <div className="mt-4 max-h-80 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-border text-ink-muted">
                    <tr>
                      <th className="py-2 font-medium">Activity &amp; Rule</th>
                      <th className="py-2 font-medium">Page</th>
                      <th className="py-2 font-medium">Timestamp</th>
                      <th className="py-2 text-right font-medium">Points</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {intentBreakdown.contributions.map((c, idx) => (
                      <tr key={c.activityId || idx}>
                        <td className="py-2.5 pr-2">
                          <span className="font-medium text-ink">
                            {c.scoringNote}
                          </span>
                          {c.isSimulated ? (
                            <span className="ml-1.5 rounded bg-surface-muted px-1.5 py-0.5 text-[10px] text-ink-muted">
                              Demo
                            </span>
                          ) : null}
                        </td>
                        <td className="py-2.5 font-mono text-ink-muted">{c.page}</td>
                        <td className="py-2.5 text-ink-muted tabular-nums">
                          {formatDateTime(c.occurredAt)}
                        </td>
                        <td className="py-2.5 text-right font-semibold text-navy tabular-nums">
                          +{c.totalPoints}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="mt-4 text-xs text-ink-muted">
                No scoring ledger entries yet.
              </p>
            )}
          </Card>
        </div>
      ) : null}

      {/* Tab 2: Activity Timeline */}
      {activeTab === 'activities' ? (
        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-navy">
                Website Activity Timeline
              </h2>
              <p className="text-xs text-ink-muted">
                Chronological engagement captured from the Jewellery ERP Demo Website
              </p>
            </div>
          </div>

          {activities.length === 0 ? (
            <EmptyState
              icon={ActivityIcon}
              title="No website activities recorded"
              description="Browse the Demo ERP Website as this company to see tracked visits appear here."
            />
          ) : (
            <ol className="space-y-3">
              {activities.map((act) => (
                <li
                  key={act._id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-app-bg/50 px-4 py-3 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-navy">
                        {ACTIVITY_LABELS[act.eventType] || act.eventType}
                      </span>
                      <Badge className="border-border bg-surface text-secondary">
                        Demo Tracked
                      </Badge>
                    </div>
                    <p className="mt-0.5 text-ink-muted">
                      Page: <code>{act.page}</code> · Session:{' '}
                      <code>{act.sessionId}</code>
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="font-semibold text-success tabular-nums">
                      +{(act.pointsAwarded || 0) + (act.repeatBonusAwarded || 0)} pts
                    </span>
                    <div className="text-ink-muted tabular-nums">
                      {formatDateTime(act.occurredAt)}
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </Card>
      ) : null}

      {/* Tab 3: Contacts */}
      {activeTab === 'contacts' ? (
        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-navy">
              Associated Contacts
            </h2>
            {canEditCrm ? (
              <Button size="sm" onClick={() => setContactModalOpen(true)}>
                <Plus className="h-3.5 w-3.5" />
                Add Contact
              </Button>
            ) : null}
          </div>

          {contacts.length === 0 ? (
            <EmptyState
              title="No contacts linked to this account"
              description="Add buyers, IT stakeholders, or decision-makers for this company."
              actionLabel={canEditCrm ? 'Add Contact' : undefined}
              onAction={canEditCrm ? () => setContactModalOpen(true) : undefined}
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {contacts.map((c) => (
                <div
                  key={c._id}
                  className="rounded-lg border border-border p-4 text-xs"
                >
                  <p className="text-sm font-semibold text-navy">
                    {c.firstName} {c.lastName}
                  </p>
                  <p className="text-secondary">{c.designation}</p>
                  <p className="mt-2 text-ink-muted">{c.email}</p>
                  {c.phone ? <p className="text-ink-muted">{c.phone}</p> : null}
                </div>
              ))}
            </div>
          )}
        </Card>
      ) : null}

      {/* Tab 4: Leads */}
      {activeTab === 'leads' ? (
        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-navy">
              Sales Opportunities &amp; Leads
            </h2>
            {canEditCrm ? (
              <Button size="sm" onClick={() => setLeadModalOpen(true)}>
                <Plus className="h-3.5 w-3.5" />
                Create Lead
              </Button>
            ) : null}
          </div>

          {leads.length === 0 ? (
            <EmptyState
              title="No leads for this company"
              description="Create a sales opportunity to track stage progression and revenue value."
              actionLabel={canEditCrm ? 'Create Lead' : undefined}
              onAction={canEditCrm ? () => setLeadModalOpen(true) : undefined}
            />
          ) : (
            <div className="space-y-3">
              {leads.map((l) => (
                <div
                  key={l._id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-4 text-xs"
                >
                  <div>
                    <p className="text-sm font-semibold text-navy">{l.title}</p>
                    <p className="mt-0.5 text-ink-muted">
                      Owner: {l.assignedTo?.name || 'Unassigned'} · Source: {l.source}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-semibold text-navy tabular-nums">
                      {formatINR(l.estimatedValue)}
                    </span>
                    <LeadStatusBadge status={l.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      ) : null}

      {/* Tab 5: Tasks */}
      {activeTab === 'tasks' ? (
        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-navy">Follow-up Tasks</h2>
            {canEditCrm ? (
              <Button size="sm" onClick={() => setTaskModalOpen(true)}>
                <Plus className="h-3.5 w-3.5" />
                Add Task
              </Button>
            ) : null}
          </div>

          {tasks.length === 0 ? (
            <EmptyState
              title="No follow-up tasks"
              description="Schedule calls, demos, or proposal reviews for this account."
              actionLabel={canEditCrm ? 'Add Task' : undefined}
              onAction={canEditCrm ? () => setTaskModalOpen(true) : undefined}
            />
          ) : (
            <div className="space-y-2.5">
              {tasks.map((t) => (
                <div
                  key={t._id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-3.5 text-xs"
                >
                  <div>
                    <p className="font-semibold text-navy">{t.title}</p>
                    <p className="text-ink-muted">
                      Assignee: {t.assignedTo?.name || '—'} · Due{' '}
                      {formatDateTime(t.dueAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <TaskStatusBadge status={t.effectiveStatus || t.status} />
                    {t.status !== 'Completed' ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={async () => {
                          try {
                            await tasksApi.complete(t._id);
                            toast.success('Task completed', t.title);
                            setReloadKey((k) => k + 1);
                          } catch (err) {
                            toast.error('Could not complete task', err.message);
                          }
                        }}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                        Complete
                      </Button>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      ) : null}

      {/* Tab 6: Campaigns */}
      {activeTab === 'campaigns' ? (
        <Card className="p-5">
          <h2 className="mb-4 text-base font-semibold text-navy">
            Campaign Memberships
          </h2>
          {campaigns.length === 0 ? (
            <EmptyState
              title="Not included in any active campaigns"
              description="Marketing Managers can target this company through ABM audience criteria or manual selection."
            />
          ) : (
            <div className="space-y-2.5">
              {campaigns.map((m) => (
                <div
                  key={m.membershipId}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-3.5 text-xs"
                >
                  <div>
                    <Link
                      to={`/campaigns/${m.campaign._id}`}
                      className="text-sm font-semibold text-navy hover:text-primary hover:underline"
                    >
                      {m.campaign.name}
                    </Link>
                    <p className="text-ink-muted">
                      Added via {m.selectionMode} (Score at entry:{' '}
                      {m.intentScoreAtEntry}) · {formatDate(m.addedAt)}
                    </p>
                  </div>
                  <CampaignStatusBadge status={m.campaign.status} />
                </div>
              ))}
            </div>
          )}
        </Card>
      ) : null}

      {/* Modals */}
      <CompanyFormModal
        open={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        initialData={company}
        salesUsers={salesUsers}
        onSubmitCompany={async (payload) => {
          try {
            await companiesApi.update(company._id, payload);
            toast.success('Account updated', `${payload.name} saved.`);
            setEditModalOpen(false);
            setReloadKey((k) => k + 1);
          } catch (err) {
            toast.error('Update failed', err.message);
          }
        }}
      />

      <ContactFormModal
        open={contactModalOpen}
        onClose={() => setContactModalOpen(false)}
        companies={[company]}
        defaultCompanyId={company._id}
        onSubmitContact={async (payload) => {
          try {
            await contactsApi.create(payload);
            toast.success('Contact added', `${payload.firstName} ${payload.lastName}`);
            setContactModalOpen(false);
            setReloadKey((k) => k + 1);
          } catch (err) {
            toast.error('Failed to add contact', err.message);
          }
        }}
      />

      <LeadFormModal
        open={leadModalOpen}
        onClose={() => setLeadModalOpen(false)}
        companies={[company]}
        contacts={contacts}
        salesUsers={salesUsers}
        defaultCompanyId={company._id}
        onSubmitLead={async (payload) => {
          try {
            await leadsApi.create(payload);
            toast.success('Lead created', payload.title);
            setLeadModalOpen(false);
            setReloadKey((k) => k + 1);
          } catch (err) {
            toast.error('Failed to create lead', err.message);
          }
        }}
      />

      <TaskFormModal
        open={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        companies={[company]}
        leads={leads}
        salesUsers={salesUsers}
        defaultCompanyId={company._id}
        onSubmitTask={async (payload) => {
          try {
            await tasksApi.create(payload);
            toast.success('Task scheduled', payload.title);
            setTaskModalOpen(false);
            setReloadKey((k) => k + 1);
          } catch (err) {
            toast.error('Failed to create task', err.message);
          }
        }}
      />
    </div>
  );
}
