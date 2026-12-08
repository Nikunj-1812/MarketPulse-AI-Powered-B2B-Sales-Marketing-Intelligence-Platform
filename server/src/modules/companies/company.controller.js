import { asyncHandler } from '../../shared/utils/asyncHandler.js';
import { sendSuccess } from '../../shared/utils/apiResponse.js';
import * as companyService from './company.service.js';

export const listCompanies = asyncHandler(async (req, res) => {
  const result = await companyService.listCompanies(
    req.user,
    req.validatedQuery || req.query
  );
  return sendSuccess(
    res,
    { items: result.items, filterOptions: result.filterOptions },
    200,
    { pagination: result.pagination }
  );
});

export const createCompany = asyncHandler(async (req, res) => {
  const company = await companyService.createCompany(req.user, req.body);
  return sendSuccess(res, { company }, 201);
});

export const getCompanyDetails = asyncHandler(async (req, res) => {
  const details = await companyService.getCompanyDetails(req.user, req.params.id);
  return sendSuccess(res, details);
});

export const updateCompany = asyncHandler(async (req, res) => {
  const company = await companyService.updateCompany(req.params.id, req.body);
  return sendSuccess(res, { company });
});

export const deleteOrArchiveCompany = asyncHandler(async (req, res) => {
  const result = await companyService.archiveCompany(req.params.id);
  return sendSuccess(res, result);
});

export const restoreCompany = asyncHandler(async (req, res) => {
  const company = await companyService.restoreCompany(req.params.id);
  return sendSuccess(res, { company });
});

export const recalculateIntent = asyncHandler(async (req, res) => {
  const result = await companyService.recalculateCompanyScore(req.params.id);
  return sendSuccess(res, result);
});

export const bulkArchive = asyncHandler(async (req, res) => {
  const result = await companyService.bulkArchiveCompanies(req.body.ids);
  return sendSuccess(res, result);
});
