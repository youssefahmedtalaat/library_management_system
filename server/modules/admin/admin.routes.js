import { Router } from 'express';
import * as adminController from './admin.controller.js';
import * as storefrontController from '../storefront/storefront.controller.js';
import adminStorefrontRoutes from './admin.storefront.routes.js';
import { authenticateToken, requireRole } from '../../middlewares/auth.js';
import { singleImageUpload } from '../../middlewares/upload.js';

const router = Router();

// Protect all admin routes with authentication and 'admin' role
router.use(authenticateToken, requireRole('admin'));

// File upload for storefront & catalog images (JPG, PNG, WEBP, SVG up to 5 MB)
router.post('/upload', singleImageUpload, storefrontController.handleUpload);

// Storefront & Homepage CMS manager
router.use('/storefront', adminStorefrontRoutes);

// Staff management
router.get('/staff', adminController.getStaff);
router.post('/staff', adminController.createStaff);
router.put('/staff/:id/status', adminController.updateStaffStatus);

// System policies
router.get('/policies', adminController.getPolicies);
router.put('/policies', adminController.updatePolicies);

// Regulatory audit logs
router.get('/audit-logs', adminController.getAuditLogs);

export default router;
