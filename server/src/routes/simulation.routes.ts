import { Router } from 'express';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { createSimulationSchema, updateSimulationSchema } from '../validators/schemas.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  createSimulation,
  deleteSimulation,
  duplicateSimulation,
  enableShareLink,
  getSharedSimulationPublic,
  getSimulationById,
  listSimulations,
  revokeShareLink,
  updateSimulation,
} from '../services/simulation.service.js';

const router = Router();

// Public share endpoint (no auth required; exposes zero private account data)
router.get(
  '/shared/:shareId',
  asyncHandler(async (req, res) => {
    const data = await getSharedSimulationPublic(String(req.params.shareId));
    res.json({ success: true, data });
  })
);

router.use(requireAuth);

router.post(
  '/',
  validateBody(createSimulationSchema),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const sim = await createSimulation(req.userId!, req.body);
    res.status(201).json({ success: true, data: sim });
  })
);

router.get(
  '/',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const result = await listSimulations(req.userId!, {
      search: req.query.search as string | undefined,
      category: req.query.category as string | undefined,
      status: req.query.status as string | undefined,
      sortBy: req.query.sortBy as
        | 'updatedAt'
        | 'purchasePrice'
        | 'tco'
        | 'riskScore'
        | 'productName'
        | undefined,
      sortOrder: req.query.sortOrder as 'asc' | 'desc' | undefined,
      page: Number(req.query.page) || 1,
      limit: Number(req.query.limit) || 12,
    });
    res.json({ success: true, data: result });
  })
);

router.get(
  '/:id',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const sim = await getSimulationById(req.userId!, String(req.params.id));
    res.json({ success: true, data: sim });
  })
);

router.put(
  '/:id',
  validateBody(updateSimulationSchema),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const sim = await updateSimulation(req.userId!, String(req.params.id), req.body);
    res.json({ success: true, data: sim });
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const result = await deleteSimulation(req.userId!, String(req.params.id));
    res.json({ success: true, data: result });
  })
);

router.post(
  '/:id/duplicate',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const sim = await duplicateSimulation(req.userId!, String(req.params.id));
    res.status(201).json({ success: true, data: sim });
  })
);

router.post(
  '/:id/share',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const share = await enableShareLink(req.userId!, String(req.params.id));
    res.json({ success: true, data: share });
  })
);

router.delete(
  '/:id/share',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const share = await revokeShareLink(req.userId!, String(req.params.id));
    res.json({ success: true, data: share });
  })
);

export default router;
