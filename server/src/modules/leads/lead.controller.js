import { asyncHandler } from '../../shared/utils/asyncHandler.js';
import { sendSuccess } from '../../shared/utils/apiResponse.js';
import * as leadService from './lead.service.js';

export const listLeads = asyncHandler(async (req, res) => {
  const result = await leadService.listLeads(
    req.user,
    req.validatedQuery || req.query
  );
  return sendSuccess(res, { items: result.items }, 200, {
    pagination: result.pagination,
  });
});

export const getLead = asyncHandler(async (req, res) => {
  const lead = await leadService.getLeadById(req.user, req.params.id);
  return sendSuccess(res, { lead });
});

export const createLead = asyncHandler(async (req, res) => {
  const lead = await leadService.createLead(req.user, req.body);
  return sendSuccess(res, { lead }, 201);
});

export const updateLead = asyncHandler(async (req, res) => {
  const lead = await leadService.updateLead(req.user, req.params.id, req.body);
  return sendSuccess(res, { lead });
});

export const addNote = asyncHandler(async (req, res) => {
  const lead = await leadService.addLeadNote(
    req.user,
    req.params.id,
    req.body.content
  );
  return sendSuccess(res, { lead }, 201);
});

export const deleteLead = asyncHandler(async (req, res) => {
  const result = await leadService.deleteLead(req.params.id);
  return sendSuccess(res, result);
});

export const bulkUpdate = asyncHandler(async (req, res) => {
  const result = await leadService.bulkUpdateLeads(req.user, req.body);
  return sendSuccess(res, result);
});
