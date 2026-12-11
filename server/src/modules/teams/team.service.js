import { z } from 'zod';
import { AppError } from '../../shared/errors/AppError.js';
import { assertObjectId } from '../../shared/utils/objectId.js';
import { ROLES } from '../../middleware/rbac.middleware.js';
import { recordAuditLog } from '../audit/audit.service.js';
import { notifyRecipients } from '../notifications/notification.service.js';
import { User } from '../users/user.model.js';
import { Team } from './team.model.js';

export const createTeamSchema = z.object({
  name: z.string().trim().min(2, 'Team name is required').max(100),
  description: z.string().trim().max(400).optional().default(''),
  department: z.string().trim().max(100).optional().default('Sales'),
  managerId: z.string().trim().optional().nullable().transform((v) => (v === '' ? null : v)),
  members: z.array(z.string().trim()).optional().default([]),
});

export const updateTeamSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  description: z.string().trim().max(400).optional(),
  department: z.string().trim().max(100).optional(),
  managerId: z.string().trim().optional().nullable().transform((v) => (v === '' ? null : v)),
  status: z.enum(['Active', 'Archived']).optional(),
});

export const memberSchema = z.object({
  userId: z.string().trim().min(1, 'User ID is required'),
});

export async function listTeams(actor) {
  const filter = {};
  if (actor.role !== ROLES.ADMIN) {
    filter.status = 'Active';
    filter.$or = [{ managerId: actor._id }, { members: actor._id }];
  }

  const items = await Team.find(filter)
    .populate('managerId', 'name email role status')
    .populate('members', 'name email role status jobTitle department')
    .sort({ createdAt: -1 })
    .lean();

  return items;
}

export async function createTeam(actor, payload, meta = {}) {
  const existing = await Team.findOne({ name: payload.name.trim() });
  if (existing) {
    throw new AppError('A team with this name already exists.', 409, 'CONFLICT');
  }

  let managerObjId = null;
  if (payload.managerId) {
    managerObjId = assertObjectId(payload.managerId, 'Manager ID');
    const mgr = await User.findById(managerObjId).select('_id').lean();
    if (!mgr) throw new AppError('Team manager not found.', 404, 'NOT_FOUND');
  }

  const memberIds = (payload.members || []).map((id) => assertObjectId(id, 'Member ID'));

  const team = await Team.create({
    name: payload.name.trim(),
    description: payload.description || '',
    department: payload.department || 'Sales',
    managerId: managerObjId,
    members: memberIds,
    createdBy: actor._id,
  });

  if (memberIds.length > 0) {
    await User.updateMany(
      { _id: { $in: memberIds } },
      { $set: { teamId: team._id, ...(managerObjId ? { managerId: managerObjId } : {}) } }
    );
    await notifyRecipients(memberIds, {
      type: 'TEAM_ASSIGNED',
      title: 'Assigned to team',
      message: `You were added to team ${team.name}.`,
      relatedEntityType: 'Team',
      relatedEntityId: team._id,
      dedupeKey: `team-add:${team._id}:${Date.now()}`,
    });
  }

  await recordAuditLog({
    actor,
    action: 'TEAM_CREATED',
    targetLabel: team.name,
    requestId: meta.requestId || '',
    ip: meta.ip || '',
    metadata: { teamId: String(team._id), department: team.department, memberCount: memberIds.length },
  });

  return Team.findById(team._id)
    .populate('managerId', 'name email role status')
    .populate('members', 'name email role status jobTitle department')
    .lean();
}

export async function updateTeam(actor, teamId, updates, meta = {}) {
  const objId = assertObjectId(teamId, 'Team ID');
  const team = await Team.findById(objId);
  if (!team) throw new AppError('Team not found.', 404, 'NOT_FOUND');

  if (updates.name && updates.name.trim() !== team.name) {
    const dup = await Team.findOne({ name: updates.name.trim(), _id: { $ne: objId } });
    if (dup) throw new AppError('Another team already uses this name.', 409, 'CONFLICT');
    team.name = updates.name.trim();
  }

  if (updates.description !== undefined) team.description = updates.description;
  if (updates.department !== undefined) team.department = updates.department;
  if (updates.status !== undefined) team.status = updates.status;

  if (updates.managerId !== undefined) {
    if (updates.managerId) {
      const mgrId = assertObjectId(updates.managerId, 'Manager ID');
      const mgr = await User.findById(mgrId).select('_id').lean();
      if (!mgr) throw new AppError('Manager user not found.', 404, 'NOT_FOUND');
      team.managerId = mgrId;
      await User.updateMany(
        { _id: { $in: team.members, $ne: mgrId } },
        { $set: { managerId: mgrId } }
      );
    } else {
      team.managerId = null;
    }
  }

  await team.save();

  await recordAuditLog({
    actor,
    action: 'TEAM_UPDATED',
    targetLabel: team.name,
    requestId: meta.requestId || '',
    ip: meta.ip || '',
    metadata: { teamId: String(team._id), fields: Object.keys(updates) },
  });

  return Team.findById(team._id)
    .populate('managerId', 'name email role status')
    .populate('members', 'name email role status jobTitle department')
    .lean();
}

export async function addTeamMember(actor, teamId, userId, meta = {}) {
  const teamObjId = assertObjectId(teamId, 'Team ID');
  const userObjId = assertObjectId(userId, 'User ID');

  const [team, user] = await Promise.all([
    Team.findById(teamObjId),
    User.findById(userObjId),
  ]);
  if (!team) throw new AppError('Team not found.', 404, 'NOT_FOUND');
  if (!user) throw new AppError('User not found.', 404, 'NOT_FOUND');

  await Team.updateOne({ _id: teamObjId }, { $addToSet: { members: userObjId } });
  user.teamId = teamObjId;
  if (team.managerId && String(team.managerId) !== String(userObjId)) {
    user.managerId = team.managerId;
  }
  await user.save();

  await notifyRecipients([userObjId], {
    type: 'TEAM_ASSIGNED',
    title: 'Team assignment updated',
    message: `You were assigned to team ${team.name}.`,
    relatedEntityType: 'Team',
    relatedEntityId: team._id,
    dedupeKey: `team-member:${team._id}:${userObjId}:${Date.now()}`,
  });

  await recordAuditLog({
    actor,
    action: 'TEAM_MEMBER_ADDED',
    targetUserId: userObjId,
    targetLabel: `${user.name} -> ${team.name}`,
    requestId: meta.requestId || '',
    ip: meta.ip || '',
  });

  return Team.findById(teamObjId)
    .populate('managerId', 'name email role status')
    .populate('members', 'name email role status jobTitle department')
    .lean();
}

export async function removeTeamMember(actor, teamId, userId, meta = {}) {
  const teamObjId = assertObjectId(teamId, 'Team ID');
  const userObjId = assertObjectId(userId, 'User ID');

  const team = await Team.findById(teamObjId);
  if (!team) throw new AppError('Team not found.', 404, 'NOT_FOUND');

  await Team.updateOne({ _id: teamObjId }, { $pull: { members: userObjId } });
  await User.updateOne({ _id: userObjId, teamId: teamObjId }, { $set: { teamId: null } });

  await recordAuditLog({
    actor,
    action: 'TEAM_MEMBER_REMOVED',
    targetUserId: userObjId,
    targetLabel: `${team.name}`,
    requestId: meta.requestId || '',
    ip: meta.ip || '',
  });

  return Team.findById(teamObjId)
    .populate('managerId', 'name email role status')
    .populate('members', 'name email role status jobTitle department')
    .lean();
}
