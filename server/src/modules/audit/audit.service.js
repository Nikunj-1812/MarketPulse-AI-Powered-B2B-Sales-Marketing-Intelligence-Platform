import { AuditLog } from './audit.model.js';
import {
  buildPaginationMeta,
  escapeRegex,
  parsePagination,
} from '../../shared/utils/pagination.js';

const SENSITIVE_META_KEYS = new Set([
  'password',
  'passwordHash',
  'newPassword',
  'currentPassword',
  'token',
  'accessToken',
  'activationToken',
  'resetToken',
  'secret',
]);

function sanitizeAuditMetadata(raw = {}) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const clean = {};
  for (const [k, v] of Object.entries(raw)) {
    if (SENSITIVE_META_KEYS.has(k)) continue;
    clean[k] = v;
  }
  return clean;
}

export async function recordAuditLog({
  actor = null,
  action,
  targetUserId = null,
  targetLabel = '',
  requestId = '',
  outcome = 'SUCCESS',
  ip = '',
  metadata = {},
}) {
  return AuditLog.create({
    actorId: actor?._id || null,
    actorName: actor?.name || 'System',
    actorRole: actor?.role || 'Public',
    action,
    targetUserId,
    targetLabel,
    requestId: requestId || '',
    outcome,
    ip: ip ? String(ip).slice(0, 64) : '',
    metadata: sanitizeAuditMetadata(metadata),
  });
}

export async function listAuditLogs(query = {}) {
  const { page, limit, skip } = parsePagination(query, 25, 100);
  const filter = {};

  if (query.action) {
    filter.action = String(query.action);
  }
  if (query.outcome) {
    filter.outcome = String(query.outcome);
  }
  if (query.search) {
    const safe = escapeRegex(query.search.trim());
    filter.$or = [
      { actorName: { $regex: safe, $options: 'i' } },
      { targetLabel: { $regex: safe, $options: 'i' } },
      { action: { $regex: safe, $options: 'i' } },
    ];
  }

  const [items, total] = await Promise.all([
    AuditLog.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    AuditLog.countDocuments(filter),
  ]);

  return {
    items,
    pagination: buildPaginationMeta(total, page, limit),
  };
}
