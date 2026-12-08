export const ROLES = Object.freeze({
  ADMIN: 'Admin',
  SALES_MANAGER: 'Sales Manager',
  SALES_REP: 'Sales Representative',
  MARKETING_MANAGER: 'Marketing Manager',
});

export const ALL_ROLES = Object.values(ROLES);

export const COMPANY_SIZES = ['Small', 'Medium', 'Large'];
export const COMPANY_STATUSES = ['Prospect', 'Customer', 'Inactive'];
export const INTENT_LEVELS = ['High', 'Medium', 'Low'];

export const LEAD_STATUSES = [
  'New',
  'Contacted',
  'Qualified',
  'Proposal',
  'Negotiation',
  'Converted',
  'Lost',
];

export const LEAD_SOURCES = [
  'Website Enquiry',
  'Outbound Sales',
  'Campaign',
  'Referral',
  'Direct',
];

export const CAMPAIGN_STATUSES = ['Draft', 'Active', 'Completed'];

export const TASK_STATUSES = ['Pending', 'In Progress', 'Completed', 'Overdue'];
export const TASK_WORKFLOW_STATUSES = ['Pending', 'In Progress', 'Completed'];
export const TASK_PRIORITIES = ['Low', 'Medium', 'High'];

export const ACTIVITY_LABELS = {
  HOMEPAGE_VISIT: 'Homepage Visit',
  PRODUCT_PAGE_VISIT: 'Product Page Visit',
  PRICING_PAGE_VISIT: 'Pricing Page Visit',
  BROCHURE_DOWNLOAD: 'Brochure Download',
  CONTACT_FORM_SUBMISSION: 'Contact Form Submission',
  REPEATED_VISIT: 'Repeated Website Visit',
};

export const CHART_COLORS = {
  green: '#22C55E',
  teal: '#14B8A6',
  amber: '#F59E0B',
  red: '#EF4444',
  graphite: '#737373',
  silver: '#A3A3A3',
  // Semantic aliases preserving existing consumers
  primary: '#14B8A6',
  emerald: '#22C55E',
  indigo: '#737373',
  slate: '#A3A3A3',
  rose: '#EF4444',
  sky: '#14B8A6',
};

export const LEAD_STAGE_COLORS = {
  New: CHART_COLORS.silver,
  Contacted: CHART_COLORS.teal,
  Qualified: CHART_COLORS.teal,
  Proposal: CHART_COLORS.amber,
  Negotiation: CHART_COLORS.amber,
  Converted: CHART_COLORS.green,
  Lost: CHART_COLORS.red,
};

export const DEMO_ACCOUNTS = [
  {
    role: 'Admin',
    name: 'Aarav Mehta',
    email: 'admin@marketpulse.example.com',
    password: 'Demo@12345',
    summary: 'Users, roles, all CRM & marketing modules, global analytics',
  },
  {
    role: 'Sales Manager',
    name: 'Neha Kapoor',
    email: 'sales.manager@marketpulse.example.com',
    password: 'Demo@12345',
    summary: 'Companies, team leads, rep assignment, sales tasks & analytics',
  },
  {
    role: 'Sales Representative',
    name: 'Rohan Desai',
    email: 'sales.rep@marketpulse.example.com',
    password: 'Demo@12345',
    summary: 'Assigned companies, leads, notes, follow-up tasks & alerts',
  },
  {
    role: 'Marketing Manager',
    name: 'Kavya Iyer',
    email: 'marketing@marketpulse.example.com',
    password: 'Demo@12345',
    summary: 'ABM campaigns, audience targeting, campaign analytics',
  },
];
