import crypto from 'node:crypto';
import { ROLES } from '../../middleware/rbac.middleware.js';
import { AppError } from '../../shared/errors/AppError.js';
import { assertObjectId } from '../../shared/utils/objectId.js';
import {
  buildPaginationMeta,
  parsePagination,
} from '../../shared/utils/pagination.js';
import { Company } from '../companies/company.model.js';
import {
  assertCanAccessCompany,
  getSalesRepAccessibleCompanyIds,
} from '../companies/company.policy.js';
import { Contact } from '../contacts/contact.model.js';
import { recalculateCompanyIntent } from '../intent/intent.service.js';
import { Lead } from '../leads/lead.model.js';
import { notifyRecipients } from '../notifications/notification.service.js';
import { User } from '../users/user.model.js';
import { Activity } from './activity.model.js';

function sanitizeMetadata(raw = {}) {
  const clean = {};
  const entries = Object.entries(raw || {}).slice(0, 12);
  for (const [key, val] of entries) {
    if (key.startsWith('$') || key.includes('.')) continue;
    if (
      val === null ||
      typeof val === 'boolean' ||
      typeof val === 'number' ||
      typeof val === 'string'
    ) {
      clean[key] = typeof val === 'string' ? val.trim().slice(0, 500) : val;
    }
  }
  return clean;
}

export async function listPublicDemoCompanies() {
  const companies = await Company.find({
    isArchived: false,
    demoVisitorKey: { $exists: true, $ne: null },
  })
    .select('_id name industry location size status intentScore intentLevel demoVisitorKey')
    .sort({ name: 1 })
    .limit(50)
    .lean();

  return companies;
}

export async function recordActivity(payload, authenticatedUser = null) {
  let company = null;

  if (payload.demoVisitorKey) {
    company = await Company.findOne({
      demoVisitorKey: payload.demoVisitorKey,
      isArchived: false,
    });
    if (!company) {
      throw new AppError(
        'Invalid demoVisitorKey: no active demo company matches this identifier.',
        404,
        'DEMO_COMPANY_NOT_FOUND'
      );
    }
  } else if (payload.companyId) {
    if (!authenticatedUser) {
      throw new AppError(
        'Public unauthenticated tracking requests must supply a valid demoVisitorKey rather than an arbitrary companyId.',
        403,
        'DEMO_KEY_REQUIRED'
      );
    }
    const compObjId = assertObjectId(payload.companyId, 'Company ID');
    company = await Company.findOne({ _id: compObjId, isArchived: false });
    if (!company) {
      throw new AppError('Associated company not found or archived.', 404, 'COMPANY_NOT_FOUND');
    }
    await assertCanAccessCompany(authenticatedUser, company);
  }

  const idempotencyKey =
    payload.idempotencyKey ||
    payload.eventId ||
    `${company._id}:${payload.sessionId}:${payload.eventType}:${payload.page}:${payload.occurredAt || Date.now()}-${crypto.randomUUID()}`;

  const existing = await Activity.findOne({ idempotencyKey }).lean();
  if (existing) {
    const freshCompany = await Company.findById(company._id)
      .select('name intentScore intentLevel')
      .lean();
    return {
      activity: existing,
      duplicate: true,
      company: freshCompany,
      createdLeadId: null,
    };
  }

  const metadata = sanitizeMetadata(payload.metadata);
  const occurredAt = payload.occurredAt ? new Date(payload.occurredAt) : new Date();

  let activity;
  try {
    activity = await Activity.create({
      companyId: company._id,
      visitorId: payload.visitorId || `visitor-${payload.sessionId}`,
      sessionId: payload.sessionId,
      eventType: payload.eventType,
      page: payload.page,
      idempotencyKey,
      isSimulated: true,
      metadata,
      occurredAt,
    });
  } catch (err) {
    if (err.code === 11000) {
      const raceExisting = await Activity.findOne({ idempotencyKey }).lean();
      return {
        activity: raceExisting,
        duplicate: true,
        company: {
          _id: company._id,
          name: company.name,
          intentScore: company.intentScore,
          intentLevel: company.intentLevel,
        },
        createdLeadId: null,
      };
    }
    throw err;
  }

  const intentResult = await recalculateCompanyIntent(company._id, {
    notifyOnHighIntent: true,
  });

  // Optionally create a Lead when a visitor submits the demo ERP contact form
  let createdLeadId = null;
  if (
    payload.eventType === 'CONTACT_FORM_SUBMISSION' &&
    metadata.createLead !== false
  ) {
    const enquiryTitle =
      typeof metadata.subject === 'string' && metadata.subject
        ? `ERP Website Enquiry: ${metadata.subject}`
        : `AurumERP Demo Website Enquiry — ${company.name}`;

    let contactId = null;
    if (
      typeof metadata.contactEmail === 'string' &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(metadata.contactEmail)
    ) {
      const normalizedEmail = metadata.contactEmail.toLowerCase();
      let contact = await Contact.findOne({
        companyId: company._id,
        email: normalizedEmail,
      });

      if (!contact && typeof metadata.contactName === 'string' && metadata.contactName.trim()) {
        const parts = metadata.contactName.trim().split(/\s+/);
        const firstName = parts[0] || 'Demo';
        const lastName = parts.slice(1).join(' ') || 'Enquirer';
        contact = await Contact.create({
          firstName,
          lastName,
          email: normalizedEmail,
          phone: typeof metadata.contactPhone === 'string' ? metadata.contactPhone : '',
          designation:
            typeof metadata.designation === 'string' && metadata.designation
              ? metadata.designation
              : 'Prospective Buyer',
          companyId: company._id,
        });
      }
      if (contact) contactId = contact._id;
    }

    const noteLines = [
      'Submitted via AurumERP Demo Website contact form (Simulated Demo Enquiry).',
      metadata.interestedPlan ? `Interested Plan: ${metadata.interestedPlan}` : null,
      metadata.message ? `Message: ${metadata.message}` : null,
    ].filter(Boolean);

    const newLead = await Lead.create({
      title: enquiryTitle.slice(0, 180),
      companyId: company._id,
      contactId,
      assignedTo: company.assignedTo || null,
      source: 'Website Enquiry',
      status: 'New',
      estimatedValue:
        typeof metadata.estimatedValue === 'number' && metadata.estimatedValue >= 0
          ? metadata.estimatedValue
          : 450000,
      notes: [
        {
          content: noteLines.join(' | '),
          authorName: 'Demo Website Tracker',
          createdAt: new Date(),
        },
      ],
    });

    createdLeadId = newLead._id.toString();

    const managers = await User.find({
      role: { $in: [ROLES.SALES_MANAGER, ROLES.ADMIN] },
      status: 'Active',
    })
      .select('_id')
      .lean();

    const recipients = [
      ...(company.assignedTo ? [company.assignedTo] : []),
      ...managers.map((m) => m._id),
    ];

    await notifyRecipients(recipients, {
      type: 'LEAD_ASSIGNED',
      title: `New Website Enquiry Lead: ${company.name}`,
      message: `${company.name} submitted a demo ERP enquiry ("${newLead.title}").`,
      relatedEntityType: 'Lead',
      relatedEntityId: newLead._id,
      dedupeKey: `website-lead:${newLead._id.toString()}`,
    });
  }

  const updatedActivity = await Activity.findById(activity._id).lean();

  return {
    activity: updatedActivity,
    duplicate: false,
    company: intentResult?.company || company.toJSON(),
    intentBreakdown: intentResult?.breakdown || null,
    createdLeadId,
  };
}

export async function listActivities(user, query = {}) {
  const { page, limit, skip } = parsePagination(query, 20, 100);
  const filter = {};

  if (user.role === ROLES.SALES_REP) {
    const allowedCompanyIds = await getSalesRepAccessibleCompanyIds(user._id);
    if (query.companyId) {
      const requested = assertObjectId(query.companyId, 'Company ID');
      if (!allowedCompanyIds.some((id) => String(id) === String(requested))) {
        throw new AppError(
          'You are not authorized to view activities for this company.',
          403,
          'FORBIDDEN'
        );
      }
      filter.companyId = requested;
    } else {
      filter.companyId = { $in: allowedCompanyIds };
    }
  } else if (query.companyId) {
    filter.companyId = assertObjectId(query.companyId, 'Company ID');
  }

  if (query.eventType) {
    filter.eventType = String(query.eventType);
  }

  if (query.sessionId) {
    filter.sessionId = String(query.sessionId);
  }

  const [items, total] = await Promise.all([
    Activity.find(filter)
      .populate('companyId', 'name industry location intentScore intentLevel')
      .sort({ occurredAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Activity.countDocuments(filter),
  ]);

  return {
    items,
    pagination: buildPaginationMeta(total, page, limit),
  };
}
