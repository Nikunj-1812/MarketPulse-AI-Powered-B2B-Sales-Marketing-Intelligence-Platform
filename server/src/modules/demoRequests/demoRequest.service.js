import { z } from 'zod';
import { env } from '../../config/env.js';
import { ROLES } from '../../middleware/rbac.middleware.js';
import { AppError } from '../../shared/errors/AppError.js';
import { assertObjectId } from '../../shared/utils/objectId.js';
import {
  buildPaginationMeta,
  escapeRegex,
  parsePagination,
} from '../../shared/utils/pagination.js';
import { recordAuditLog } from '../audit/audit.service.js';
import { notifyRecipients } from '../notifications/notification.service.js';
import { deriveUsernameFromEmail, User } from '../users/user.model.js';
import {
  DEMO_REQUEST_STATUSES,
  DemoAccessRequest,
} from './demoRequest.model.js';

export const createDemoRequestSchema = z.object({
  requesterName: z.string().trim().min(2, 'Your name is required').max(120),
  email: z.string().trim().toLowerCase().email('Valid work email is required'),
  companyName: z.string().trim().min(2, 'Company name is required').max(150),
  phone: z.string().trim().max(30).optional().default(''),
  message: z.string().trim().max(1000).optional().default(''),
});

export const updateDemoRequestStatusSchema = z.object({
  status: z.enum(DEMO_REQUEST_STATUSES),
});

/**
 * Deterministically resolves the single responsible Admin on the server.
 * Priority:
 * 1. Configured DEMO_REQUEST_ADMIN_EMAIL (active Admin)
 * 2. Configured DEMO_REQUEST_ADMIN_USERNAME (active Admin)
 * 3. Primary founding active Admin ordered by { createdAt: 1, _id: 1 } (never random)
 * Returns null if no active Admin exists (handled safely via routingFallback).
 */
export async function resolveResponsibleAdmin(overrides = {}) {
  const targetEmail = (overrides.email ?? env.DEMO_REQUEST_ADMIN_EMAIL ?? '')
    .trim()
    .toLowerCase();
  const targetUsername = (overrides.username ?? env.DEMO_REQUEST_ADMIN_USERNAME ?? '')
    .trim()
    .toLowerCase();

  let admin = null;

  if (targetEmail) {
    admin = await User.findOne({
      email: targetEmail,
      role: ROLES.ADMIN,
      status: 'Active',
    })
      .select('_id name username email role')
      .lean();
  }

  if (!admin && targetUsername) {
    admin = await User.findOne({
      username: targetUsername,
      role: ROLES.ADMIN,
      status: 'Active',
    })
      .select('_id name username email role')
      .lean();
  }

  if (!admin) {
    admin = await User.findOne({
      role: ROLES.ADMIN,
      status: 'Active',
    })
      .select('_id name username email role')
      .sort({ createdAt: 1, _id: 1 })
      .lean();
  }

  if (!admin) return null;

  return {
    _id: admin._id,
    name: admin.name,
    username: admin.username || deriveUsernameFromEmail(admin.email),
    email: admin.email,
  };
}

export async function submitDemoAccessRequest(payload, meta = {}) {
  const normalizedEmail = payload.email.toLowerCase().trim();
  const normalizedCompany = payload.companyName.trim().toLowerCase();
  const bucket10Min = Math.floor(Date.now() / (10 * 60 * 1000));
  const dedupeKey = `demo-req:${normalizedEmail}:${normalizedCompany}:${bucket10Min}`;

  // Duplicate submission guard: avoid duplicate notifications and duplicate records within cooldown window
  const existing = await DemoAccessRequest.findOne({ dedupeKey }).lean();
  if (existing) {
    return {
      duplicate: true,
      requestId: String(existing._id),
      status: existing.status,
      routedToAdmin: !existing.routingFallback,
      message: existing.routingFallback
        ? 'Your Demo Access request has already been logged for Administrator follow-up.'
        : 'Your Demo Access request has already been received by our Administrator.',
    };
  }

  const responsibleAdmin = await resolveResponsibleAdmin();
  const routingFallback = !responsibleAdmin;

  const doc = await DemoAccessRequest.create({
    requesterName: payload.requesterName.trim(),
    email: normalizedEmail,
    companyName: payload.companyName.trim(),
    phone: (payload.phone || '').trim(),
    message: (payload.message || '').trim(),
    status: 'New',
    assignedAdminId: responsibleAdmin?._id || null,
    assignedAdminName: responsibleAdmin?.name || '',
    assignedAdminUsername: responsibleAdmin?.username || '',
    routingFallback,
    dedupeKey,
  });

  if (responsibleAdmin) {
    await notifyRecipients([responsibleAdmin._id], {
      type: 'DEMO_ACCESS_REQUEST',
      title: `Demo Access Request (${responsibleAdmin.name} · @${responsibleAdmin.username})`,
      message: `${doc.requesterName} from ${doc.companyName} (${doc.email}) requested Demo Access.`,
      relatedEntityType: 'DemoAccessRequest',
      relatedEntityId: doc._id,
      dedupeKey: `demo-req-notif:${dedupeKey}`,
    });
  }

  await recordAuditLog({
    actor: null,
    action: routingFallback
      ? 'DEMO_ACCESS_REQUEST_UNASSIGNED'
      : 'DEMO_ACCESS_REQUEST_RECEIVED',
    targetUserId: responsibleAdmin?._id || null,
    targetLabel: `${doc.requesterName} (${doc.companyName})`,
    requestId: meta.requestId || '',
    ip: meta.ip || '',
    metadata: {
      demoRequestId: String(doc._id),
      assignedAdminName: responsibleAdmin?.name || null,
      assignedAdminUsername: responsibleAdmin?.username || null,
      routingFallback,
    },
  });

  // Never expose private Admin details publicly on unauthenticated responses
  return {
    duplicate: false,
    requestId: String(doc._id),
    status: doc.status,
    routedToAdmin: !routingFallback,
    message: routingFallback
      ? 'Your Demo Access request was logged safely. No responsible Administrator is currently configured; our team will review it shortly.'
      : 'Thank you. Your Demo Access request has been routed directly to our designated MarketPulse Administrator.',
  };
}

export async function listDemoAccessRequests(actor, query = {}) {
  const { page, limit, skip } = parsePagination(query, 20, 100);
  const filter = {};

  if (query.status) {
    filter.status = String(query.status);
  }
  if (query.onlyMine === 'true') {
    filter.assignedAdminId = actor._id;
  }
  if (query.search) {
    const safe = escapeRegex(query.search.trim());
    filter.$or = [
      { requesterName: { $regex: safe, $options: 'i' } },
      { email: { $regex: safe, $options: 'i' } },
      { companyName: { $regex: safe, $options: 'i' } },
      { message: { $regex: safe, $options: 'i' } },
    ];
  }

  const [items, total, responsibleAdmin] = await Promise.all([
    DemoAccessRequest.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    DemoAccessRequest.countDocuments(filter),
    resolveResponsibleAdmin(),
  ]);

  return {
    items,
    responsibleAdmin: responsibleAdmin
      ? {
          _id: responsibleAdmin._id,
          name: responsibleAdmin.name,
          username: responsibleAdmin.username,
        }
      : null,
    pagination: buildPaginationMeta(total, page, limit),
  };
}

export async function updateDemoAccessRequestStatus(actor, requestId, { status }, meta = {}) {
  const objId = assertObjectId(requestId, 'Demo Request ID');
  const doc = await DemoAccessRequest.findById(objId);
  if (!doc) {
    throw new AppError('Demo Access request not found.', 404, 'NOT_FOUND');
  }

  const prevStatus = doc.status;
  doc.status = status;
  await doc.save();

  await recordAuditLog({
    actor,
    action: 'DEMO_ACCESS_REQUEST_UPDATED',
    targetLabel: `${doc.requesterName} (${doc.companyName})`,
    requestId: meta.requestId || '',
    ip: meta.ip || '',
    metadata: { demoRequestId: String(doc._id), from: prevStatus, to: status },
  });

  return doc.toJSON();
}
