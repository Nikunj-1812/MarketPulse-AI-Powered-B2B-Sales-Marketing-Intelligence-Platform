/**
 * Structured content and clearly marked demonstration workspace previews
 * for the public MarketPulse landing page.
 */

export const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Identify target companies',
    summary:
      'Maintain structured jewellery manufacturer, wholesaler, and retailer account profiles with firmographics, size tiers, and ownership.',
    tag: 'Accounts',
  },
  {
    step: '02',
    title: 'Track engagement activities',
    summary:
      'Capture verified homepage, product, pricing, brochure download, and contact form interactions from the connected demo storefront.',
    tag: 'Signals',
  },
  {
    step: '03',
    title: 'Understand buying signals',
    summary:
      'Group timestamped page views, repeated visits, and form enquiries into a readable per-account activity timeline.',
    tag: 'Timeline',
  },
  {
    step: '04',
    title: 'Calculate intent scores',
    summary:
      'Compute deterministic, capped buying-intent scores (0–100) on the backend and classify accounts into Low, Medium, or High Intent.',
    tag: 'Scoring',
  },
  {
    step: '05',
    title: 'Prioritize high-potential accounts',
    summary:
      'Surface High-Intent accounts, notify assigned representatives in real time over Socket.IO, and schedule structured follow-up tasks.',
    tag: 'Priority',
  },
  {
    step: '06',
    title: 'Convert opportunities into customers',
    summary:
      'Advance leads through explicit pipeline stages from New to Converted while aligning targeted marketing campaigns.',
    tag: 'Revenue',
  },
];

export const INTENT_SCORING_RULES = [
  { activity: 'Homepage visit', points: '+5', category: 'Awareness' },
  { activity: 'Product page visit', points: '+10', category: 'Evaluation' },
  { activity: 'Brochure download', points: '+15', category: 'Research' },
  { activity: 'Pricing page visit', points: '+20', category: 'High Signal' },
  { activity: 'Contact form submission', points: '+30', category: 'Direct Enquiry' },
  { activity: 'Repeated website visit', points: '+10', category: 'Momentum' },
];

export const PLATFORM_MODULES = [
  {
    id: 'account-intel',
    label: '01 / Account Intelligence',
    title: 'Centralized Company Workspaces',
    description:
      'Track firmographics, industry segment, employee band, revenue estimates, account status, and full activity history in one record.',
  },
  {
    id: 'contacts-leads',
    label: '02 / Contacts & Leads',
    title: 'Pipeline Stage Progression',
    description:
      'Manage multi-contact hierarchies and guide leads across New, Contacted, Qualified, Proposal, Negotiation, Converted, and Lost stages.',
  },
  {
    id: 'visitor-tracking',
    label: '03 / Visitor Activity Tracking',
    title: 'Demonstrable Storefront Signals',
    description:
      'Connect your public B2B ERP website with idempotent public event ingestion and clean session-to-company attribution.',
  },
  {
    id: 'intent-scoring',
    label: '04 / Buying Intent Engine',
    title: 'Explainable 0–100 Scoring',
    description:
      'Every point is traceable to recorded website events with transparent score breakdowns rather than black-box guesses.',
  },
  {
    id: 'campaigns',
    label: '05 / Campaign Management',
    title: 'Targeted Audience Execution',
    description:
      'Filter accounts by industry, geography, company size, and minimum intent threshold using persistent CampaignAccounts memberships.',
  },
  {
    id: 'analytics',
    label: '06 / Executive Analytics',
    title: 'Database-Backed Visuals',
    description:
      'Six MongoDB aggregation charts covering lead funnel, industry mix, monthly velocity, campaign results, high-intent accounts, and rep output.',
  },
  {
    id: 'tasks-notifs',
    label: '07 / Tasks & Live Alerts',
    title: 'Real-Time Socket.IO Delivery',
    description:
      'Trigger role-scoped alerts for high-intent surges, lead assignments, and upcoming task deadlines with unread tracking.',
  },
  {
    id: 'rbac',
    label: '08 / Role Governance',
    title: 'Four-Role Access Control',
    description:
      'Strict backend enforcement across Admin, Sales Manager, Sales Representative, and Marketing Manager workspaces.',
  },
];

export const CORE_FEATURES = [
  {
    id: 'feature-accounts',
    eyebrow: 'Account Intelligence',
    title: 'Understand which business accounts deserve immediate attention.',
    description:
      'Filter accounts by industry, location, company size, account status, and intent level with server-side pagination and instant score sorting.',
    highlights: ['Firmographic profiles', 'Intent level tags', 'Full account timeline'],
    metricLabel: 'Classification Bands',
    metricValue: 'Low (0–39) · Medium (40–69) · High (70–100)',
  },
  {
    id: 'feature-intent',
    eyebrow: 'Buying Intent',
    title: 'Turn anonymous browsing patterns into transparent buying scores.',
    description:
      'Backend-enforced scoring awards weighted points per validated event type, deduplicates retries, and caps total scores cleanly at 100.',
    highlights: ['Idempotent event processing', 'Per-activity score breakdown', 'Zero client score spoofing'],
    metricLabel: 'Maximum Intent Cap',
    metricValue: '100 pts normalized ceiling',
  },
  {
    id: 'feature-leads',
    eyebrow: 'Lead Management',
    title: 'Keep sales representatives aligned from first enquiry to close.',
    description:
      'Assign opportunities to representatives, associate multiple contacts per company, attach follow-up tasks, and record interaction notes.',
    highlights: ['7 structured pipeline stages', 'Rep-scoped assignments', 'Conversion tracking'],
    metricLabel: 'Pipeline Stages',
    metricValue: 'New → Contacted → Qualified → Proposal → Negotiation → Converted',
  },
  {
    id: 'feature-tracking',
    eyebrow: 'Visitor Tracking',
    title: 'Inspect real storefront interactions across your product and pricing pages.',
    description:
      'Our companion AurumERP jewellery software website emits validated page visits, brochure downloads, and enquiry events directly into MarketPulse.',
    highlights: ['Product & pricing telemetry', 'Brochure download capture', 'Enquiry-to-lead flow'],
    metricLabel: 'Tracked Event Types',
    metricValue: '6 validated signal categories',
  },
  {
    id: 'feature-campaigns',
    eyebrow: 'Campaign Management',
    title: 'Build focused account campaigns around high-intent criteria.',
    description:
      'Define target industries, locations, sizes, and minimum intent scores, then evaluate targeted accounts, enquiries, and conversion rates.',
    highlights: ['Persistent CampaignAccounts', 'Audience rule snapshots', 'Conversion rate readout'],
    metricLabel: 'Campaign Lifecycle',
    metricValue: 'Draft · Active · Completed',
  },
  {
    id: 'feature-analytics',
    eyebrow: 'Analytics',
    title: 'Measure funnel velocity and team performance from live database records.',
    description:
      'Date-filtered aggregations visualize pipeline stages, industry distribution, monthly lead trends, and individual representative conversions.',
    highlights: ['6 core aggregation views', '7d / 30d / 90d / custom windows', 'Role-scoped visibility'],
    metricLabel: 'Reporting Source',
    metricValue: 'Direct MongoDB aggregation pipelines',
  },
];

/**
 * Sample workspace figures for the Showcase preview.
 * Explicitly labeled as Sample / Demonstration Workspace data in the UI.
 */
export const SHOWCASE_TABS = [
  {
    id: 'overview',
    label: 'Account Priority',
    kpis: [
      { label: 'Monitored Accounts', value: '24', note: 'Sample dataset' },
      { label: 'High-Intent Accounts', value: '7', note: 'Score 70–100' },
      { label: 'Active Campaigns', value: '3', note: 'Target segments' },
      { label: 'Open Pipeline Value', value: '$184K', note: 'Active opportunities' },
    ],
    rows: [
      { company: 'Zaveri Heritage Jewels', segment: 'Retailer · Mumbai', score: 90, band: 'High Intent', stage: 'Negotiation' },
      { company: 'Suvarna Craft Exports', segment: 'Manufacturer · Surat', score: 75, band: 'High Intent', stage: 'Proposal' },
      { company: 'Kundan Wholesale House', segment: 'Wholesaler · Jaipur', score: 55, band: 'Medium Intent', stage: 'Qualified' },
      { company: 'Mehta Ornaments Pvt Ltd', segment: 'Retailer · Delhi', score: 25, band: 'Low Intent', stage: 'Contacted' },
    ],
  },
  {
    id: 'breakdown',
    label: 'Intent Breakdown',
    kpis: [
      { label: 'Selected Account', value: 'Zaveri Heritage', note: '90 / 100 High Intent' },
      { label: 'Pricing Visits', value: '+20', note: 'Pricing tier review' },
      { label: 'Brochure Download', value: '+15', note: 'ERP spec sheet' },
      { label: 'Contact Enquiry', value: '+30', note: 'Demo requested' },
    ],
    rows: [
      { company: 'Contact form submitted — Demo request', segment: 'AurumERP /contact', score: 30, band: '+30 pts', stage: 'Enquiry' },
      { company: 'Pricing page evaluated — Enterprise plan', segment: 'AurumERP /pricing', score: 20, band: '+20 pts', stage: 'High Signal' },
      { company: 'Product brochure downloaded (PDF)', segment: 'AurumERP /product', score: 15, band: '+15 pts', stage: 'Research' },
      { company: 'Product & repeat session recorded', segment: 'AurumERP /product', score: 20, band: '+20 pts', stage: 'Repeat' },
    ],
  },
  {
    id: 'campaigns',
    label: 'Campaign Reach',
    kpis: [
      { label: 'Targeted Accounts', value: '12', note: 'Jewellery · Score >= 60' },
      { label: 'Contacts Reached', value: '29', note: 'Decision makers' },
      { label: 'Captured Enquiries', value: '6', note: 'Demo submissions' },
      { label: 'Converted Leads', value: '2', note: '33.3% sample rate' },
    ],
    rows: [
      { company: 'West India High-Intent ERP Push', segment: 'Active · Jewellery Retail', score: 85, band: 'Active', stage: '6 Enquiries' },
      { company: 'Surat Manufacturing Suite Outreach', segment: 'Active · Manufacturers', score: 72, band: 'Active', stage: '4 Enquiries' },
      { company: 'Festive Wholesale Modernization', segment: 'Completed · Wholesalers', score: 65, band: 'Completed', stage: '2 Converted' },
      { company: 'Q4 Tier-1 Retail Expansion', segment: 'Draft · Pan-India', score: 45, band: 'Draft', stage: 'Planned' },
    ],
  },
];

export const BUSINESS_BENEFITS = [
  {
    title: 'Prioritize accounts with visible intent',
    description:
      'Stop spreading sales outreach evenly across cold lists. Focus calls on companies actively inspecting pricing, product capabilities, and brochures.',
  },
  {
    title: 'Eliminate blind handoffs between teams',
    description:
      'Marketing defines intent-qualified audiences while sales managers assign resulting enquiries directly to representatives with full context.',
  },
  {
    title: 'Keep customer context attached to every lead',
    description:
      'Every contact, company interaction note, activity event, and scheduled follow-up task stays linked to the account timeline.',
  },
  {
    title: 'Enforce clean role boundaries by default',
    description:
      'Admins, Sales Managers, Sales Representatives, and Marketing Managers work within clear, backend-enforced permissions.',
  },
  {
    title: 'Act immediately on live buying signals',
    description:
      'Socket.IO notifications alert representatives the moment an assigned lead updates or an account crosses into High Intent.',
  },
  {
    title: 'Explain every metric from raw database records',
    description:
      'All pipeline charts and intent scores derive directly from persisted MongoDB documents and deterministic formulas.',
  },
];
