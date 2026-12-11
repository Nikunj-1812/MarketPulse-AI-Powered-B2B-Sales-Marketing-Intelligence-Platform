import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import { env } from '../config/env.js';
import { upload } from '../config/upload.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { ROLES, requireRoles } from '../middleware/rbac.middleware.js';
import {
  sensitiveWriteRateLimiter,
  trackerRateLimiter,
} from '../middleware/rateLimiter.js';
import { checkDatabaseHealth } from '../database/connect.js';
import { sendSuccess } from '../shared/utils/apiResponse.js';

import authRoutes from '../modules/auth/auth.routes.js';
import userRoutes from '../modules/users/user.routes.js';
import companyRoutes from '../modules/companies/company.routes.js';
import contactRoutes from '../modules/contacts/contact.routes.js';
import leadRoutes from '../modules/leads/lead.routes.js';
import activityRoutes from '../modules/activities/activity.routes.js';
import campaignRoutes from '../modules/campaigns/campaign.routes.js';
import taskRoutes from '../modules/tasks/task.routes.js';
import notificationRoutes from '../modules/notifications/notification.routes.js';
import analyticsRoutes from '../modules/analytics/analytics.routes.js';
import teamRoutes from '../modules/teams/team.routes.js';
import profileRoutes from '../modules/profile/profile.routes.js';
import auditRoutes from '../modules/audit/audit.routes.js';
import demoRequestRoutes from '../modules/demoRequests/demoRequest.routes.js';

const DEFAULT_BROCHURE_CONTENT = `====================================================================
AURUM ERP — CLOUD ERP FOR JEWELLERY MANUFACTURERS, WHOLESALERS & RETAILERS
Product Architecture & Capability Brochure (Educational Demo Edition)
====================================================================

1. KARAT & PURITY INVENTORY LEDGER
   - Real-time fine-metal accounting across 14K, 18K, 22K, and 24K bullion.
   - Stone & diamond parcel tracking by carat, clarity, cut, and certificate ID.
   - BIS Hallmarking HUID batch reconciliation across branches.

2. MANUFACTURING & KARIGAR JOB-WORK CONTROL
   - CAD-to-casting work orders with stage-level wastage & dust recovery limits.
   - Karigar issue/receipt vouchers with automated metal balance statements.

3. WHOLESALE & MULTI-BRANCH RETAIL POS
   - Live gold/silver rate-board pricing, making-charge formulas, and GST invoicing.
   - Approval memos, exhibition stock transfers, and custom bridal order tracking.

4. ENTERPRISE SECURITY & DEPLOYMENT
   - Role-based branch permissions, daily encrypted backups, and tally/ERP exports.

Contact: sales@aurumerp.example.com | Demo Portal powered by MarketPulse ABM
====================================================================
`;

export function createApiRouter() {
  const router = Router();

  const healthCheck = async (_req, res) => {
    const database = await checkDatabaseHealth();
    const healthy = database.state === 'connected';
    const memoryRssMB = Math.round(process.memoryUsage().rss / (1024 * 1024));
    return res.status(healthy ? 200 : 503).json({
      success: healthy,
      status: healthy ? 'ok' : 'degraded',
      service: 'marketpulse-api',
      environment: env.NODE_ENV,
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.round(process.uptime()),
      memoryRssMB,
      database,
    });
  };

  router.get('/health', healthCheck);
  router.get('/health/ready', healthCheck);
  router.get('/health/live', (_req, res) =>
    res.status(200).json({ success: true, status: 'alive' })
  );

  // Public downloadable ERP brochure for the Demo Jewellery ERP Website
  router.get('/brochure/download', trackerRateLimiter, (_req, res) => {
    const customPdf = path.resolve(env.serverRoot, env.UPLOAD_DIR, 'aurum-erp-brochure.pdf');
    if (fs.existsSync(customPdf)) {
      return res.download(customPdf, 'AurumERP-Jewellery-Product-Brochure.pdf');
    }
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="AurumERP-Jewellery-Product-Brochure.txt"'
    );
    return res.status(200).send(DEFAULT_BROCHURE_CONTENT);
  });

  // Protected brochure / attachment upload via Multer (Admin & Marketing Manager)
  router.post(
    '/files/upload',
    sensitiveWriteRateLimiter,
    requireAuth,
    requireRoles(ROLES.ADMIN, ROLES.MARKETING_MANAGER),
    upload.single('file'),
    (req, res) => {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          error: { code: 'VALIDATION_ERROR', message: 'No file uploaded.' },
        });
      }
      return sendSuccess(
        res,
        {
          filename: req.file.filename,
          originalName: req.file.originalname,
          mimeType: req.file.mimetype,
          sizeBytes: req.file.size,
        },
        201
      );
    }
  );

  router.use('/auth', authRoutes);
  router.use('/users', userRoutes);
  router.use('/companies', companyRoutes);
  router.use('/contacts', contactRoutes);
  router.use('/leads', leadRoutes);
  router.use('/activities', activityRoutes);
  router.use('/campaigns', campaignRoutes);
  router.use('/tasks', taskRoutes);
  router.use('/notifications', notificationRoutes);
  router.use('/analytics', analyticsRoutes);
  router.use('/teams', teamRoutes);
  router.use('/profile', profileRoutes);
  router.use('/admin', auditRoutes);
  router.use('/demo-requests', demoRequestRoutes);

  return router;
}
