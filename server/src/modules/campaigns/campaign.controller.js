import { asyncHandler } from '../../shared/utils/asyncHandler.js';
import { sendSuccess } from '../../shared/utils/apiResponse.js';
import * as campaignService from './campaign.service.js';

export const previewAudience = asyncHandler(async (req, res) => {
  const result = await campaignService.previewMatchingCompanies(req.body);
  return sendSuccess(res, result);
});

export const listCampaigns = asyncHandler(async (req, res) => {
  const result = await campaignService.listCampaigns(
    req.validatedQuery || req.query
  );
  return sendSuccess(res, { items: result.items }, 200, {
    pagination: result.pagination,
  });
});

export const createCampaign = asyncHandler(async (req, res) => {
  const details = await campaignService.createCampaign(req.user, req.body);
  return sendSuccess(res, details, 201);
});

export const getCampaignDetails = asyncHandler(async (req, res) => {
  const details = await campaignService.getCampaignDetails(req.params.id);
  return sendSuccess(res, details);
});

export const updateCampaign = asyncHandler(async (req, res) => {
  const details = await campaignService.updateCampaign(
    req.user,
    req.params.id,
    req.body
  );
  return sendSuccess(res, details);
});

export const addAccounts = asyncHandler(async (req, res) => {
  const details = await campaignService.addCompaniesToCampaign(
    req.user,
    req.params.id,
    req.body.companyIds
  );
  return sendSuccess(res, details);
});

export const syncAudience = asyncHandler(async (req, res) => {
  const details = await campaignService.syncAudienceNow(req.user, req.params.id);
  return sendSuccess(res, details);
});

export const removeAccount = asyncHandler(async (req, res) => {
  const details = await campaignService.removeCompanyFromCampaign(
    req.params.id,
    req.params.companyId
  );
  return sendSuccess(res, details);
});

export const simulateEngagement = asyncHandler(async (req, res) => {
  const details = await campaignService.simulateCampaignEngagement(
    req.user,
    req.params.id,
    req.body
  );
  return sendSuccess(res, details);
});

export const archiveCampaign = asyncHandler(async (req, res) => {
  const result = await campaignService.archiveCampaign(req.params.id);
  return sendSuccess(res, result);
});

export const bulkArchive = asyncHandler(async (req, res) => {
  const result = await campaignService.bulkArchiveCampaigns(req.body.ids);
  return sendSuccess(res, result);
});
