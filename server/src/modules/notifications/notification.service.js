import { Notification } from './notification.model.js';
import { User } from '../users/user.model.js';
import { emitToUser } from '../../sockets/socketServer.js';
import { AppError } from '../../shared/errors/AppError.js';
import { assertObjectId } from '../../shared/utils/objectId.js';
import {
  buildPaginationMeta,
  parsePagination,
} from '../../shared/utils/pagination.js';

export async function createNotification({
  recipientId,
  type,
  title,
  message,
  relatedEntityType = null,
  relatedEntityId = null,
  dedupeKey,
}) {
  if (!recipientId || !dedupeKey) return null;

  try {
    const notification = await Notification.create({
      recipientId,
      type,
      title,
      message,
      relatedEntityType,
      relatedEntityId,
      dedupeKey,
    });

    const unreadCount = await Notification.countDocuments({
      recipientId,
      isRead: false,
    });

    emitToUser(recipientId, 'notification:new', {
      notification: notification.toJSON(),
      unreadCount,
    });

    return notification;
  } catch (err) {
    if (err.code === 11000) {
      return Notification.findOne({ recipientId, dedupeKey });
    }
    throw err;
  }
}

export async function notifyRecipients(recipientIds, payload) {
  const uniqueIds = Array.from(
    new Set(
      recipientIds
        .filter(Boolean)
        .map((id) => String(id))
    )
  );
  if (!uniqueIds.length) return [];

  const activeUsers = await User.find({
    _id: { $in: uniqueIds },
    status: 'Active',
  })
    .select('_id')
    .lean();

  const results = [];
  for (const u of activeUsers) {
    const created = await createNotification({
      ...payload,
      recipientId: u._id,
    });
    if (created) results.push(created);
  }
  return results;
}

export async function listUserNotifications(userId, query = {}) {
  const { page, limit, skip } = parsePagination(query, 20, 100);
  const filter = { recipientId: userId };

  if (query.unreadOnly === 'true' || query.unreadOnly === true) {
    filter.isRead = false;
  }
  if (query.type) {
    filter.type = String(query.type);
  }

  const [items, total, unreadCount] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Notification.countDocuments(filter),
    Notification.countDocuments({ recipientId: userId, isRead: false }),
  ]);

  return {
    items,
    unreadCount,
    pagination: buildPaginationMeta(total, page, limit),
  };
}

export async function markNotificationRead(userId, notificationId) {
  const objId = assertObjectId(notificationId, 'Notification ID');
  const existing = await Notification.findById(objId);

  if (!existing) {
    throw new AppError('Notification not found.', 404, 'NOT_FOUND');
  }

  if (String(existing.recipientId) !== String(userId)) {
    throw new AppError(
      'You are not authorized to access this notification.',
      403,
      'FORBIDDEN'
    );
  }

  if (!existing.isRead) {
    existing.isRead = true;
    existing.readAt = new Date();
    await existing.save();
  }

  const unreadCount = await Notification.countDocuments({
    recipientId: userId,
    isRead: false,
  });

  emitToUser(userId, 'notification:unread_count', { unreadCount });

  return { notification: existing.toJSON(), unreadCount };
}

export async function markAllNotificationsRead(userId) {
  const now = new Date();
  const result = await Notification.updateMany(
    { recipientId: userId, isRead: false },
    { $set: { isRead: true, readAt: now } }
  );

  emitToUser(userId, 'notification:unread_count', { unreadCount: 0 });

  return {
    updatedCount: result.modifiedCount || 0,
    unreadCount: 0,
  };
}
