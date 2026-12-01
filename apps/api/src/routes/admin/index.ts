import { Router } from 'express';
import { requireAdmin } from '../../middleware/auth.js';
import dashboardRouter from './dashboard.js';

const router = Router();

router.use(requireAdmin);
router.use('/dashboard', dashboardRouter);

export default router;
