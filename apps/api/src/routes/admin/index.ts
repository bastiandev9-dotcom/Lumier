import { Router } from 'express';
import { requireAdmin } from '../../middleware/auth.js';
import dashboardRouter from './dashboard.js';
import adminOrdersRouter from './orders.js';
import adminPaymentsRouter from './payments.js';

const router = Router();

router.use(requireAdmin);
router.use('/dashboard', dashboardRouter);
router.use('/orders', adminOrdersRouter);
router.use('/payments', adminPaymentsRouter);

export default router;
