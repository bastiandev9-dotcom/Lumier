import { Router } from 'express';
import { requireAdmin } from '../../middleware/auth.js';
import dashboardRouter from './dashboard.js';
import adminOrdersRouter from './orders.js';
import adminPaymentsRouter from './payments.js';
import adminProductsRouter from './products.js';
import adminCategoriesRouter from './categories.js';
import adminBrandsRouter from './brands.js';
import adminUsersRouter from './users.js';
import adminSettingsRouter from './settings.js';
import adminReportsRouter from './reports.js';
import adminUploadsRouter from './uploads.js';

const router = Router();

router.use(requireAdmin);
router.use('/dashboard', dashboardRouter);
router.use('/orders', adminOrdersRouter);
router.use('/payments', adminPaymentsRouter);
router.use('/products', adminProductsRouter);
router.use('/categories', adminCategoriesRouter);
router.use('/brands', adminBrandsRouter);
router.use('/users', adminUsersRouter);
router.use('/settings', adminSettingsRouter);
router.use('/reports', adminReportsRouter);
router.use('/uploads', adminUploadsRouter);

export default router;
