import { asyncHandler } from '../../shared/utils/asyncHandler.js';
import { sendSuccess } from '../../shared/utils/apiResponse.js';
import * as contactService from './contact.service.js';

export const listContacts = asyncHandler(async (req, res) => {
  const result = await contactService.listContacts(
    req.user,
    req.validatedQuery || req.query
  );
  return sendSuccess(res, { items: result.items }, 200, {
    pagination: result.pagination,
  });
});

export const getContact = asyncHandler(async (req, res) => {
  const contact = await contactService.getContactById(req.user, req.params.id);
  return sendSuccess(res, { contact });
});

export const createContact = asyncHandler(async (req, res) => {
  const contact = await contactService.createContact(req.user, req.body);
  return sendSuccess(res, { contact }, 201);
});

export const updateContact = asyncHandler(async (req, res) => {
  const contact = await contactService.updateContact(
    req.user,
    req.params.id,
    req.body
  );
  return sendSuccess(res, { contact });
});

export const deleteContact = asyncHandler(async (req, res) => {
  const result = await contactService.deleteContact(req.params.id);
  return sendSuccess(res, result);
});

export const bulkDelete = asyncHandler(async (req, res) => {
  const result = await contactService.bulkDeleteContacts(req.body.ids);
  return sendSuccess(res, result);
});
