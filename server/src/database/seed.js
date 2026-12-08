import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { connectDatabase, disconnectDatabase } from './connect.js';
import { ROLES } from '../middleware/rbac.middleware.js';
import { User } from '../modules/users/user.model.js';
import { Company } from '../modules/companies/company.model.js';
import { Contact } from '../modules/contacts/contact.model.js';
import { Lead } from '../modules/leads/lead.model.js';
import { Activity } from '../modules/activities/activity.model.js';
import { Campaign } from '../modules/campaigns/campaign.model.js';
import { CampaignAccount } from '../modules/campaigns/campaignAccount.model.js';
import { Task } from '../modules/tasks/task.model.js';
import { Notification } from '../modules/notifications/notification.model.js';
import { recalculateCompanyIntent } from '../modules/intent/intent.service.js';

export const DEMO_PASSWORD = 'Demo@12345';

export async function runSeed({ closeConnection = true } = {}) {
  if (env.NODE_ENV === 'production' && process.env.ALLOW_DEMO_SEED !== 'true') {
    throw new Error(
      'Refusing to run demo seed in production without ALLOW_DEMO_SEED=true'
    );
  }

  await connectDatabase();

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, env.BCRYPT_SALT_ROUNDS);

  // 1. Four required demo role accounts + a second Sales Rep for multi-rep analytics/RBAC testing
  const demoUsersSpec = [
    {
      key: 'admin',
      name: 'Aarav Mehta',
      email: 'admin@marketpulse.example.com',
      role: ROLES.ADMIN,
      jobTitle: 'Platform Administrator',
      department: 'IT & Operations',
      phone: '+91 98200 10001',
    },
    {
      key: 'salesManager',
      name: 'Neha Kapoor',
      email: 'sales.manager@marketpulse.example.com',
      role: ROLES.SALES_MANAGER,
      jobTitle: 'VP of Enterprise Sales',
      department: 'Sales',
      phone: '+91 98200 10002',
    },
    {
      key: 'salesRep1',
      name: 'Rohan Desai',
      email: 'sales.rep@marketpulse.example.com',
      role: ROLES.SALES_REP,
      jobTitle: 'Senior Account Executive',
      department: 'Sales',
      phone: '+91 98200 10003',
    },
    {
      key: 'salesRep2',
      name: 'Meera Nair',
      email: 'meera.rep@marketpulse.example.com',
      role: ROLES.SALES_REP,
      jobTitle: 'Account Executive — South India',
      department: 'Sales',
      phone: '+91 98200 10004',
    },
    {
      key: 'marketingManager',
      name: 'Kavya Iyer',
      email: 'marketing@marketpulse.example.com',
      role: ROLES.MARKETING_MANAGER,
      jobTitle: 'ABM & Growth Marketing Lead',
      department: 'Marketing',
      phone: '+91 98200 10005',
    },
  ];

  const users = {};
  for (const spec of demoUsersSpec) {
    const doc = await User.findOneAndUpdate(
      { email: spec.email },
      {
        $set: {
          name: spec.name,
          email: spec.email,
          passwordHash,
          role: spec.role,
          status: 'Active',
          jobTitle: spec.jobTitle,
          department: spec.department,
          phone: spec.phone,
        },
      },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
    );
    users[spec.key] = doc;
  }

  // 2. Eight fictional jewellery B2B accounts across Manufacturing, Retail, Wholesale, Diamond
  const companiesSpec = [
    {
      key: 'zaveri',
      name: 'Zaveri Heritage Jewels Pvt Ltd',
      website: 'https://zaveriheritage.example.com',
      industry: 'Jewellery Manufacturing',
      location: 'Mumbai, India',
      employeeCount: 320,
      annualRevenue: 85000000,
      size: 'Large',
      status: 'Prospect',
      demoVisitorKey: 'zaveri-heritage-mumbai',
      assignedTo: users.salesRep1._id,
    },
    {
      key: 'suratDiamond',
      name: 'Surat Diamond & Bullion Exports',
      website: 'https://suratdiamondexports.example.com',
      industry: 'Diamond & Bullion Wholesale',
      location: 'Surat, India',
      employeeCount: 450,
      annualRevenue: 140000000,
      size: 'Large',
      status: 'Prospect',
      demoVisitorKey: 'surat-diamond-exports',
      assignedTo: users.salesRep1._id,
    },
    {
      key: 'jaipurKundan',
      name: 'Jaipur Royal Kundan House',
      website: 'https://jaipurkundan.example.com',
      industry: 'Jewellery Manufacturing',
      location: 'Jaipur, India',
      employeeCount: 140,
      annualRevenue: 38000000,
      size: 'Medium',
      status: 'Prospect',
      demoVisitorKey: 'jaipur-royal-kundan',
      assignedTo: users.salesRep1._id,
    },
    {
      key: 'deccanOrnaments',
      name: 'Deccan Fine Ornaments Retail',
      website: 'https://deccanornaments.example.com',
      industry: 'Jewellery Retail',
      location: 'Hyderabad, India',
      employeeCount: 210,
      annualRevenue: 62000000,
      size: 'Large',
      status: 'Customer',
      demoVisitorKey: 'deccan-fine-ornaments',
      assignedTo: users.salesRep2._id,
    },
    {
      key: 'bengaluruSolitaire',
      name: 'Bengaluru Solitaire Studio',
      website: 'https://bengalurusolitaire.example.com',
      industry: 'Jewellery Retail',
      location: 'Bengaluru, India',
      employeeCount: 85,
      annualRevenue: 24000000,
      size: 'Medium',
      status: 'Prospect',
      demoVisitorKey: 'bengaluru-solitaire-studio',
      assignedTo: users.salesRep2._id,
    },
    {
      key: 'malabarCraft',
      name: 'Malabar Goldcraft Wholesalers',
      website: 'https://malabargoldcraft.example.com',
      industry: 'Jewellery Wholesale',
      location: 'Kochi, India',
      employeeCount: 115,
      annualRevenue: 47000000,
      size: 'Medium',
      status: 'Customer',
      demoVisitorKey: 'malabar-goldcraft-kochi',
      assignedTo: users.salesRep2._id,
    },
    {
      key: 'ahmedabadSilver',
      name: 'Ahmedabad Hallmark Silversmiths',
      website: 'https://ahmedabadsilver.example.com',
      industry: 'Jewellery Wholesale',
      location: 'Ahmedabad, India',
      employeeCount: 38,
      annualRevenue: 9500000,
      size: 'Small',
      status: 'Prospect',
      demoVisitorKey: 'ahmedabad-silversmiths',
      assignedTo: users.salesRep1._id,
    },
    {
      key: 'chennaiBridal',
      name: 'Chennai Temple Bridal Jewellers',
      website: 'https://chennaibridaljewels.example.com',
      industry: 'Jewellery Retail',
      location: 'Chennai, India',
      employeeCount: 28,
      annualRevenue: 7200000,
      size: 'Small',
      status: 'Inactive',
      demoVisitorKey: 'chennai-temple-bridal',
      assignedTo: users.salesRep2._id,
    },
  ];

  const companies = {};
  for (const spec of companiesSpec) {
    const doc = await Company.findOneAndUpdate(
      { demoVisitorKey: spec.demoVisitorKey },
      {
        $set: {
          name: spec.name,
          website: spec.website,
          industry: spec.industry,
          location: spec.location,
          employeeCount: spec.employeeCount,
          annualRevenue: spec.annualRevenue,
          size: spec.size,
          status: spec.status,
          demoVisitorKey: spec.demoVisitorKey,
          assignedTo: spec.assignedTo,
          createdBy: users.admin._id,
          isArchived: false,
          archivedAt: null,
        },
      },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
    );
    companies[spec.key] = doc;
  }

  // 3. Contacts (2 per company = 16 realistic stakeholders)
  const contactsSpec = [
    { key: 'zaveriCeo', companyKey: 'zaveri', firstName: 'Rajesh', lastName: 'Zaveri', email: 'rajesh.zaveri@zaveriheritage.example.com', phone: '+91 98211 22001', designation: 'Managing Director' },
    { key: 'zaveriIt', companyKey: 'zaveri', firstName: 'Priya', lastName: 'Patel', email: 'priya.patel@zaveriheritage.example.com', phone: '+91 98211 22002', designation: 'Head of ERP & IT' },
    { key: 'suratMd', companyKey: 'suratDiamond', firstName: 'Harsh', lastName: 'Savani', email: 'harsh.savani@suratdiamondexports.example.com', phone: '+91 98251 33001', designation: 'Director of Operations' },
    { key: 'suratFin', companyKey: 'suratDiamond', firstName: 'Anjali', lastName: 'Shah', email: 'anjali.shah@suratdiamondexports.example.com', phone: '+91 98251 33002', designation: 'VP Finance & Bullion Accounting' },
    { key: 'jaipurCeo', companyKey: 'jaipurKundan', firstName: 'Vikram', lastName: 'Rathore', email: 'vikram@jaipurkundan.example.com', phone: '+91 98290 44001', designation: 'Founder & CEO' },
    { key: 'jaipurOps', companyKey: 'jaipurKundan', firstName: 'Sneha', lastName: 'Agarwal', email: 'sneha@jaipurkundan.example.com', phone: '+91 98290 44002', designation: 'Karigar Production Manager' },
    { key: 'deccanCeo', companyKey: 'deccanOrnaments', firstName: 'Karthik', lastName: 'Reddy', email: 'karthik@deccanornaments.example.com', phone: '+91 98490 55001', designation: 'Chief Executive Officer' },
    { key: 'deccanRetail', companyKey: 'deccanOrnaments', firstName: 'Divya', lastName: 'Rao', email: 'divya@deccanornaments.example.com', phone: '+91 98490 55002', designation: 'Head of Retail Stores' },
    { key: 'blrFounder', companyKey: 'bengaluruSolitaire', firstName: 'Siddharth', lastName: 'Menon', email: 'siddharth@bengalurusolitaire.example.com', phone: '+91 98450 66001', designation: 'Co-Founder' },
    { key: 'blrPos', companyKey: 'bengaluruSolitaire', firstName: 'Nandini', lastName: 'Kulkarni', email: 'nandini@bengalurusolitaire.example.com', phone: '+91 98450 66002', designation: 'Retail Technology Lead' },
    { key: 'malabarMd', companyKey: 'malabarCraft', firstName: 'Faisal', lastName: 'Varma', email: 'faisal@malabargoldcraft.example.com', phone: '+91 98470 77001', designation: 'Managing Partner' },
    { key: 'malabarSupply', companyKey: 'malabarCraft', firstName: 'Lakshmi', lastName: 'krishnan', email: 'lakshmi@malabargoldcraft.example.com', phone: '+91 98470 77002', designation: 'Inventory Controller' },
    { key: 'ahmOwner', companyKey: 'ahmedabadSilver', firstName: 'Chirag', lastName: 'Modi', email: 'chirag@ahmedabadsilver.example.com', phone: '+91 98240 88001', designation: 'Proprietor' },
    { key: 'chennaiMd', companyKey: 'chennaiBridal', firstName: 'Arun', lastName: 'Subramanian', email: 'arun@chennaibridaljewels.example.com', phone: '+91 98400 99001', designation: 'Store Director' },
  ];

  const contacts = {};
  for (const spec of contactsSpec) {
    const company = companies[spec.companyKey];
    const doc = await Contact.findOneAndUpdate(
      { companyId: company._id, email: spec.email },
      {
        $set: {
          firstName: spec.firstName,
          lastName: spec.lastName,
          email: spec.email,
          phone: spec.phone,
          designation: spec.designation,
          companyId: company._id,
          createdBy: users.salesManager._id,
        },
      },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
    );
    contacts[spec.key] = doc;
  }

  // 4. Deterministic Website Activities across companies & recalculate real intent scores
  const now = Date.now();
  const hoursAgo = (h) => new Date(now - h * 3600 * 1000);
  const daysAgo = (d) => new Date(now - d * 24 * 3600 * 1000);

  const seedActivities = [
    // Zaveri Heritage -> 5 + 10 + 20 + 15 + 30 = 80 + 10 repeat = 90 (High Intent!)
    { key: 'seed-act-zav-1', companyKey: 'zaveri', sessionId: 'sess-zav-a', eventType: 'HOMEPAGE_VISIT', page: '/', occurredAt: daysAgo(5) },
    { key: 'seed-act-zav-2', companyKey: 'zaveri', sessionId: 'sess-zav-a', eventType: 'PRODUCT_PAGE_VISIT', page: '/product', occurredAt: daysAgo(5) },
    { key: 'seed-act-zav-3', companyKey: 'zaveri', sessionId: 'sess-zav-b', eventType: 'PRICING_PAGE_VISIT', page: '/pricing', occurredAt: daysAgo(3) },
    { key: 'seed-act-zav-4', companyKey: 'zaveri', sessionId: 'sess-zav-b', eventType: 'BROCHURE_DOWNLOAD', page: '/brochure', occurredAt: daysAgo(3) },
    { key: 'seed-act-zav-5', companyKey: 'zaveri', sessionId: 'sess-zav-c', eventType: 'CONTACT_FORM_SUBMISSION', page: '/contact', occurredAt: daysAgo(1) },

    // Surat Diamond -> 5 + 20 + 15 + 30 + 10 repeat = 80 (High Intent!)
    { key: 'seed-act-sur-1', companyKey: 'suratDiamond', sessionId: 'sess-sur-a', eventType: 'HOMEPAGE_VISIT', page: '/', occurredAt: daysAgo(6) },
    { key: 'seed-act-sur-2', companyKey: 'suratDiamond', sessionId: 'sess-sur-a', eventType: 'PRICING_PAGE_VISIT', page: '/pricing', occurredAt: daysAgo(6) },
    { key: 'seed-act-sur-3', companyKey: 'suratDiamond', sessionId: 'sess-sur-b', eventType: 'BROCHURE_DOWNLOAD', page: '/brochure', occurredAt: daysAgo(2) },
    { key: 'seed-act-sur-4', companyKey: 'suratDiamond', sessionId: 'sess-sur-b', eventType: 'CONTACT_FORM_SUBMISSION', page: '/contact', occurredAt: daysAgo(2) },

    // Deccan Ornaments -> 10 + 20 + 15 + 30 = 75 (High Intent!)
    { key: 'seed-act-dec-1', companyKey: 'deccanOrnaments', sessionId: 'sess-dec-a', eventType: 'PRODUCT_PAGE_VISIT', page: '/product', occurredAt: daysAgo(8) },
    { key: 'seed-act-dec-2', companyKey: 'deccanOrnaments', sessionId: 'sess-dec-a', eventType: 'PRICING_PAGE_VISIT', page: '/pricing', occurredAt: daysAgo(8) },
    { key: 'seed-act-dec-3', companyKey: 'deccanOrnaments', sessionId: 'sess-dec-a', eventType: 'BROCHURE_DOWNLOAD', page: '/brochure', occurredAt: daysAgo(8) },
    { key: 'seed-act-dec-4', companyKey: 'deccanOrnaments', sessionId: 'sess-dec-a', eventType: 'CONTACT_FORM_SUBMISSION', page: '/contact', occurredAt: daysAgo(8) },

    // Jaipur Kundan -> 5 + 10 + 20 + 15 + 10 repeat = 60 (Medium Intent — ready to cross to High in live demo!)
    { key: 'seed-act-jai-1', companyKey: 'jaipurKundan', sessionId: 'sess-jai-a', eventType: 'HOMEPAGE_VISIT', page: '/', occurredAt: daysAgo(4) },
    { key: 'seed-act-jai-2', companyKey: 'jaipurKundan', sessionId: 'sess-jai-a', eventType: 'PRODUCT_PAGE_VISIT', page: '/product', occurredAt: daysAgo(4) },
    { key: 'seed-act-jai-3', companyKey: 'jaipurKundan', sessionId: 'sess-jai-b', eventType: 'PRICING_PAGE_VISIT', page: '/pricing', occurredAt: daysAgo(2) },
    { key: 'seed-act-jai-4', companyKey: 'jaipurKundan', sessionId: 'sess-jai-b', eventType: 'BROCHURE_DOWNLOAD', page: '/brochure', occurredAt: daysAgo(2) },

    // Bengaluru Solitaire -> 5 + 10 + 20 + 10 repeat = 45 (Medium Intent)
    { key: 'seed-act-blr-1', companyKey: 'bengaluruSolitaire', sessionId: 'sess-blr-a', eventType: 'HOMEPAGE_VISIT', page: '/', occurredAt: daysAgo(5) },
    { key: 'seed-act-blr-2', companyKey: 'bengaluruSolitaire', sessionId: 'sess-blr-a', eventType: 'PRODUCT_PAGE_VISIT', page: '/product', occurredAt: daysAgo(5) },
    { key: 'seed-act-blr-3', companyKey: 'bengaluruSolitaire', sessionId: 'sess-blr-b', eventType: 'PRICING_PAGE_VISIT', page: '/pricing', occurredAt: daysAgo(2) },

    // Malabar Goldcraft -> 5 + 10 + 15 = 30 (Low Intent)
    { key: 'seed-act-mal-1', companyKey: 'malabarCraft', sessionId: 'sess-mal-a', eventType: 'HOMEPAGE_VISIT', page: '/', occurredAt: daysAgo(10) },
    { key: 'seed-act-mal-2', companyKey: 'malabarCraft', sessionId: 'sess-mal-a', eventType: 'PRODUCT_PAGE_VISIT', page: '/product', occurredAt: daysAgo(10) },
    { key: 'seed-act-mal-3', companyKey: 'malabarCraft', sessionId: 'sess-mal-a', eventType: 'BROCHURE_DOWNLOAD', page: '/brochure', occurredAt: daysAgo(10) },

    // Ahmedabad Silver -> 5 + 10 = 15 (Low Intent)
    { key: 'seed-act-ahm-1', companyKey: 'ahmedabadSilver', sessionId: 'sess-ahm-a', eventType: 'HOMEPAGE_VISIT', page: '/', occurredAt: daysAgo(7) },
    { key: 'seed-act-ahm-2', companyKey: 'ahmedabadSilver', sessionId: 'sess-ahm-a', eventType: 'PRODUCT_PAGE_VISIT', page: '/product', occurredAt: daysAgo(7) },
  ];

  for (const act of seedActivities) {
    const company = companies[act.companyKey];
    await Activity.findOneAndUpdate(
      { idempotencyKey: act.key },
      {
        $set: {
          companyId: company._id,
          visitorId: `visitor-${act.companyKey}`,
          sessionId: act.sessionId,
          eventType: act.eventType,
          page: act.page,
          idempotencyKey: act.key,
          isSimulated: true,
          occurredAt: act.occurredAt,
          metadata: { seededDemo: true },
        },
      },
      { upsert: true, returnDocument: 'after' }
    );
  }

  for (const company of Object.values(companies)) {
    await recalculateCompanyIntent(company._id, { notifyOnHighIntent: false });
  }

  // 5. Three Marketing Campaigns + CampaignAccounts memberships
  const campaignsSpec = [
    {
      name: 'India High-Intent Jewellery ERP Q4 ABM Drive',
      description: 'Target Medium & Large Indian jewellery businesses showing >= 60 buying intent for AurumERP Enterprise suite.',
      targetIndustry: 'Jewellery',
      targetLocation: 'India',
      minimumIntentScore: 60,
      targetSizes: ['Medium', 'Large'],
      targetConversions: 2,
      startDate: daysAgo(30),
      endDate: new Date(now + 30 * 24 * 3600 * 1000),
      status: 'Active',
      memberKeys: ['zaveri', 'jaipurKundan', 'deccanOrnaments', 'suratDiamond'],
    },
    {
      name: 'South India Multi-Store Retail POS Modernization',
      description: 'Promote BIS HUID hallmarking and multi-branch retail POS modules to South Indian jewellery retail chains.',
      targetIndustry: 'Jewellery Retail',
      targetLocation: 'India',
      minimumIntentScore: 40,
      targetSizes: ['Medium', 'Large'],
      targetConversions: 2,
      startDate: daysAgo(60),
      endDate: daysAgo(5),
      status: 'Completed',
      memberKeys: ['deccanOrnaments', 'bengaluruSolitaire', 'malabarCraft'],
    },
    {
      name: 'Wedding Season Karigar & Casting Control Launch',
      description: 'Upcoming campaign targeting gold & kundan manufacturers ahead of bridal production peak.',
      targetIndustry: 'Jewellery Manufacturing',
      targetLocation: 'India',
      minimumIntentScore: 50,
      targetSizes: ['Medium', 'Large'],
      targetConversions: 3,
      startDate: new Date(now + 7 * 24 * 3600 * 1000),
      endDate: new Date(now + 60 * 24 * 3600 * 1000),
      status: 'Draft',
      memberKeys: ['zaveri', 'jaipurKundan'],
    },
  ];

  const campaigns = [];
  for (const spec of campaignsSpec) {
    const camp = await Campaign.findOneAndUpdate(
      { name: spec.name },
      {
        $set: {
          name: spec.name,
          description: spec.description,
          targetIndustry: spec.targetIndustry,
          targetLocation: spec.targetLocation,
          minimumIntentScore: spec.minimumIntentScore,
          targetSizes: spec.targetSizes,
          targetConversions: spec.targetConversions,
          startDate: spec.startDate,
          endDate: spec.endDate,
          status: spec.status,
          createdBy: users.marketingManager._id,
          isArchived: false,
        },
      },
      { upsert: true, returnDocument: 'after' }
    );
    campaigns.push(camp);

    for (const cKey of spec.memberKeys) {
      const comp = await Company.findById(companies[cKey]._id).lean();
      await CampaignAccount.findOneAndUpdate(
        { campaignId: camp._id, companyId: comp._id },
        {
          $set: {
            campaignId: camp._id,
            companyId: comp._id,
            addedBy: users.marketingManager._id,
            selectionMode: 'Criteria Match',
            intentScoreAtEntry: comp.intentScore || 0,
            simulatedTouches: spec.status === 'Draft' ? 0 : 2,
          },
        },
        { upsert: true, returnDocument: 'after' }
      );
    }
  }

  // 6. Ten Leads across all 7 stages and across recent months for rich monthly charts
  const leadsSpec = [
    {
      title: 'Zaveri Heritage — Enterprise Manufacturing & HUID ERP (12 Plants)',
      companyKey: 'zaveri',
      contactKey: 'zaveriCeo',
      assignedTo: users.salesRep1._id,
      campaignId: campaigns[0]._id,
      source: 'Website Enquiry',
      status: 'Negotiation',
      estimatedValue: 1850000,
      followUpAt: hoursAgo(-18),
      createdAt: daysAgo(12),
      note: 'Completed live hallmarking & karigar wastage demo with MD and IT Head; commercial terms under final review.',
    },
    {
      title: 'Surat Diamond Exports — Parcel & Bullion Ledger Suite',
      companyKey: 'suratDiamond',
      contactKey: 'suratMd',
      assignedTo: users.salesRep1._id,
      campaignId: campaigns[0]._id,
      source: 'Website Enquiry',
      status: 'Proposal',
      estimatedValue: 2200000,
      followUpAt: hoursAgo(-36),
      createdAt: daysAgo(20),
      note: 'Sent multi-currency diamond parcel tracking proposal and security architecture deck.',
    },
    {
      title: 'Jaipur Royal Kundan — Karigar Job-Work & Stone Setting Module',
      companyKey: 'jaipurKundan',
      contactKey: 'jaipurCeo',
      assignedTo: users.salesRep1._id,
      campaignId: campaigns[0]._id,
      source: 'Campaign',
      status: 'Qualified',
      estimatedValue: 780000,
      followUpAt: hoursAgo(-48),
      createdAt: daysAgo(35),
      note: 'Confirmed budget for Q1 rollout; scheduling technical workshop with production lead.',
    },
    {
      title: 'Deccan Fine Ornaments — 14-Showroom Retail POS License',
      companyKey: 'deccanOrnaments',
      contactKey: 'deccanCeo',
      assignedTo: users.salesRep2._id,
      campaignId: campaigns[0]._id,
      source: 'Campaign',
      status: 'Converted',
      estimatedValue: 1650000,
      convertedAt: daysAgo(8),
      createdAt: daysAgo(45),
      note: 'Signed annual enterprise subscription for all 14 Hyderabad showrooms.',
    },
    {
      title: 'Malabar Goldcraft — Wholesale Distribution & Approval Memo ERP',
      companyKey: 'malabarCraft',
      contactKey: 'malabarMd',
      assignedTo: users.salesRep2._id,
      campaignId: campaigns[1]._id,
      source: 'Outbound Sales',
      status: 'Converted',
      estimatedValue: 1120000,
      convertedAt: daysAgo(22),
      createdAt: daysAgo(70),
      note: 'Go-live completed; customer onboarded onto wholesale distribution tier.',
    },
    {
      title: 'Deccan Ornaments — Phase 2 Bridal Custom Order Add-on',
      companyKey: 'deccanOrnaments',
      contactKey: 'deccanRetail',
      assignedTo: users.salesRep2._id,
      campaignId: campaigns[0]._id,
      source: 'Referral',
      status: 'Converted',
      estimatedValue: 540000,
      convertedAt: daysAgo(3),
      createdAt: daysAgo(15),
      note: 'Expansion module signed following successful showroom rollout.',
    },
    {
      title: 'Bengaluru Solitaire Studio — Boutique POS & Cert Tracker',
      companyKey: 'bengaluruSolitaire',
      contactKey: 'blrFounder',
      assignedTo: users.salesRep2._id,
      campaignId: campaigns[1]._id,
      source: 'Website Enquiry',
      status: 'Contacted',
      estimatedValue: 620000,
      followUpAt: hoursAgo(-24),
      createdAt: daysAgo(6),
      note: 'Initial discovery call held; sharing GIA/IGI certificate API walkthrough.',
    },
    {
      title: 'Ahmedabad Silversmiths — Silver Wholesale Billing Starter',
      companyKey: 'ahmedabadSilver',
      contactKey: 'ahmOwner',
      assignedTo: users.salesRep1._id,
      campaignId: null,
      source: 'Outbound Sales',
      status: 'New',
      estimatedValue: 320000,
      followUpAt: hoursAgo(-72),
      createdAt: daysAgo(2),
      note: 'Prospect requested pricing comparison against legacy desktop accounting software.',
    },
    {
      title: 'Chennai Temple Bridal — Single Store POS Upgrade',
      companyKey: 'chennaiBridal',
      contactKey: 'chennaiMd',
      assignedTo: users.salesRep2._id,
      campaignId: null,
      source: 'Direct',
      status: 'Lost',
      estimatedValue: 290000,
      lostReason: 'Deferred ERP investment until next fiscal year.',
      createdAt: daysAgo(95),
      note: 'Closed-lost for current quarter; keep in nurture pool.',
    },
  ];

  const leads = [];
  for (const spec of leadsSpec) {
    const company = companies[spec.companyKey];
    const contact = contacts[spec.contactKey];
    let lead = await Lead.findOne({ title: spec.title, companyId: company._id });
    if (!lead) {
      lead = new Lead({
        title: spec.title,
        companyId: company._id,
        contactId: contact?._id || null,
        assignedTo: spec.assignedTo,
        createdBy: users.salesManager._id,
        campaignId: spec.campaignId,
        source: spec.source,
        status: spec.status,
        estimatedValue: spec.estimatedValue,
        followUpAt: spec.followUpAt || null,
        convertedAt: spec.convertedAt || null,
        lostReason: spec.lostReason || '',
        notes: [
          {
            content: spec.note,
            authorId: spec.assignedTo,
            authorName:
              String(spec.assignedTo) === String(users.salesRep1._id)
                ? users.salesRep1.name
                : users.salesRep2.name,
            createdAt: spec.createdAt,
          },
        ],
      });
    } else {
      lead.status = spec.status;
      lead.estimatedValue = spec.estimatedValue;
      lead.assignedTo = spec.assignedTo;
      lead.campaignId = spec.campaignId;
      lead.convertedAt = spec.convertedAt || null;
    }
    await lead.save();
    // Preserve realistic historical createdAt for monthly lead generation chart
    await Lead.collection.updateOne(
      { _id: lead._id },
      { $set: { createdAt: spec.createdAt } }
    );
    leads.push(lead);
  }

  // 7. Tasks covering Overdue (dueAt in past & Pending), Due Soon (within 24h), In Progress, Completed
  const tasksSpec = [
    {
      title: 'Finalize Enterprise SLA & HUID data migration checklist with Zaveri Heritage',
      description: 'Review 12-plant opening metal balance import template with Priya Patel.',
      assignedTo: users.salesRep1._id,
      companyId: companies.zaveri._id,
      leadId: leads[0]._id,
      priority: 'High',
      dueAt: hoursAgo(-10), // Due in 10 hours (Due Soon!)
      status: 'In Progress',
    },
    {
      title: 'Follow up on Surat Diamond security questionnaire',
      description: 'Send SOC & role-permission matrix requested by Anjali Shah.',
      assignedTo: users.salesRep1._id,
      companyId: companies.suratDiamond._id,
      leadId: leads[1]._id,
      priority: 'High',
      dueAt: hoursAgo(28), // 28 hours in past -> derived Overdue!
      status: 'Pending',
    },
    {
      title: 'Schedule Karigar module technical walkthrough for Jaipur Kundan',
      description: 'Confirm calendar invite with Vikram Rathore and Sneha Agarwal.',
      assignedTo: users.salesRep1._id,
      companyId: companies.jaipurKundan._id,
      leadId: leads[2]._id,
      priority: 'Medium',
      dueAt: hoursAgo(-48),
      status: 'Pending',
    },
    {
      title: 'Send GIA/IGI certificate integration guide to Bengaluru Solitaire',
      description: 'Include barcode tag printer compatibility sheet.',
      assignedTo: users.salesRep2._id,
      companyId: companies.bengaluruSolitaire._id,
      leadId: leads[6]._id,
      priority: 'Medium',
      dueAt: hoursAgo(-16),
      status: 'Pending',
    },
    {
      title: 'Complete post-rollout QBR check-in with Deccan Fine Ornaments',
      description: 'Verify showroom billing latency across all 14 stores.',
      assignedTo: users.salesRep2._id,
      companyId: companies.deccanOrnaments._id,
      leadId: leads[3]._id,
      priority: 'Low',
      dueAt: daysAgo(4),
      status: 'Completed',
    },
    {
      title: 'Review Q4 ABM campaign conversion attribution',
      description: 'Audit high-intent jewellery manufacturing accounts for next wave.',
      assignedTo: users.marketingManager._id,
      companyId: companies.zaveri._id,
      leadId: null,
      priority: 'Medium',
      dueAt: hoursAgo(-20),
      status: 'In Progress',
    },
  ];

  const createdTasks = [];
  for (const spec of tasksSpec) {
    const t = await Task.findOneAndUpdate(
      { title: spec.title, assignedTo: spec.assignedTo },
      {
        $set: {
          ...spec,
          createdBy: users.salesManager._id,
          completedAt: spec.status === 'Completed' ? daysAgo(4) : null,
        },
      },
      { upsert: true, returnDocument: 'after' }
    );
    createdTasks.push(t);
  }

  // 8. Seed representative Notifications across all 5 trigger types
  const notificationsSpec = [
    {
      recipientId: users.salesRep1._id,
      type: 'HIGH_INTENT_COMPANY',
      title: 'High-Intent Account Identified: Zaveri Heritage Jewels Pvt Ltd',
      message: 'Zaveri Heritage Jewels Pvt Ltd reached 90/100 (High Intent) after pricing, brochure, and enquiry activity.',
      relatedEntityType: 'Company',
      relatedEntityId: companies.zaveri._id,
      dedupeKey: `seed-high-intent:${companies.zaveri._id}`,
    },
    {
      recipientId: users.salesRep1._id,
      type: 'TASK_DUE_SOON',
      title: 'Task Due Within 24h: Finalize Enterprise SLA with Zaveri Heritage',
      message: 'Follow-up task for Zaveri Heritage Jewels Pvt Ltd is approaching its due date.',
      relatedEntityType: 'Task',
      relatedEntityId: createdTasks[0]._id,
      dedupeKey: `seed-task-due:${createdTasks[0]._id}`,
    },
    {
      recipientId: users.salesRep1._id,
      type: 'LEAD_ASSIGNED',
      title: 'Lead Assigned: Surat Diamond Exports — Parcel & Bullion Ledger Suite',
      message: 'Neha Kapoor assigned a high-priority ₹22,00,000 opportunity to you.',
      relatedEntityType: 'Lead',
      relatedEntityId: leads[1]._id,
      dedupeKey: `seed-lead-assigned:${leads[1]._id}`,
    },
    {
      recipientId: users.salesManager._id,
      type: 'LEAD_STATUS_CHANGED',
      title: 'Lead Converted: Deccan Ornaments — Phase 2 Bridal Custom Order Add-on',
      message: 'Meera Nair moved Deccan Ornaments Phase 2 expansion to Converted (₹5,40,000).',
      relatedEntityType: 'Lead',
      relatedEntityId: leads[5]._id,
      dedupeKey: `seed-lead-converted:${leads[5]._id}`,
    },
    {
      recipientId: users.marketingManager._id,
      type: 'CAMPAIGN_TARGET_REACHED',
      title: 'Campaign Target Reached: India High-Intent Jewellery ERP Q4 ABM Drive',
      message: 'Your Q4 ABM campaign reached 2/2 converted leads across targeted high-intent accounts.',
      relatedEntityType: 'Campaign',
      relatedEntityId: campaigns[0]._id,
      dedupeKey: `seed-camp-target:${campaigns[0]._id}`,
    },
    {
      recipientId: users.admin._id,
      type: 'HIGH_INTENT_COMPANY',
      title: 'High-Intent Account Identified: Surat Diamond & Bullion Exports',
      message: 'Surat Diamond & Bullion Exports reached 80/100 (High Intent).',
      relatedEntityType: 'Company',
      relatedEntityId: companies.suratDiamond._id,
      dedupeKey: `seed-admin-high-intent:${companies.suratDiamond._id}`,
    },
  ];

  for (const n of notificationsSpec) {
    await Notification.findOneAndUpdate(
      { recipientId: n.recipientId, dedupeKey: n.dedupeKey },
      { $setOnInsert: { ...n, isRead: false } },
      { upsert: true, returnDocument: 'after' }
    );
  }

  const summary = {
    users: await User.countDocuments(),
    companies: await Company.countDocuments({ isArchived: false }),
    contacts: await Contact.countDocuments(),
    leads: await Lead.countDocuments(),
    activities: await Activity.countDocuments(),
    campaigns: await Campaign.countDocuments({ isArchived: false }),
    campaignAccounts: await CampaignAccount.countDocuments(),
    tasks: await Task.countDocuments(),
    notifications: await Notification.countDocuments(),
  };

  console.log('[Seed] MarketPulse demo data seeded successfully:', summary);

  if (closeConnection) {
    await disconnectDatabase();
  }

  return summary;
}

const isMainModule =
  process.argv[1] &&
  import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop());

if (isMainModule) {
  runSeed({ closeConnection: true })
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[Seed] Failed:', err);
      process.exit(1);
    });
}
