import { Router } from 'express';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  getDashboardExpenseSummary,
  getDashboardOverview,
  getRecentDashboardActivity,
} from '../services/dashboard.service.js';

const router = Router();
router.use(requireAuth);

router.get(
  '/overview',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const data = await getDashboardOverview(req.userId!);
    res.json({ success: true, data });
  })
);

router.get(
  '/recent',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const data = await getRecentDashboardActivity(req.userId!);
    res.json({ success: true, data });
  })
);

router.get(
  '/expenses',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const data = await getDashboardExpenseSummary(req.userId!);
    res.json({ success: true, data });
  })
);

export default router;
