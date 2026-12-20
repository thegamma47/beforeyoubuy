import { Router } from 'express';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import {
  createMaintenanceSchema,
  createPurchaseSchema,
  updateMaintenanceSchema,
  updatePurchaseSchema,
} from '../validators/schemas.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  createMaintenanceRecord,
  createPurchase,
  deleteMaintenanceRecord,
  deletePurchase,
  getPurchaseDetail,
  listMaintenanceRecords,
  listPurchases,
  updateMaintenanceRecord,
  updatePurchase,
} from '../services/purchase.service.js';

const router = Router();
router.use(requireAuth);

router.post(
  '/',
  validateBody(createPurchaseSchema),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const purchase = await createPurchase(req.userId!, req.body);
    res.status(201).json({ success: true, data: purchase });
  })
);

router.get(
  '/',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const items = await listPurchases(req.userId!);
    res.json({ success: true, data: items });
  })
);

// Maintenance reminders sub-routes (defined before /:id)
router.get(
  '/maintenance/all',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const items = await listMaintenanceRecords(
      req.userId!,
      req.query.purchaseId as string | undefined
    );
    res.json({ success: true, data: items });
  })
);

router.post(
  '/maintenance',
  validateBody(createMaintenanceSchema),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const rec = await createMaintenanceRecord(req.userId!, req.body);
    res.status(201).json({ success: true, data: rec });
  })
);

router.put(
  '/maintenance/:recordId',
  validateBody(updateMaintenanceSchema),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const rec = await updateMaintenanceRecord(req.userId!, String(req.params.recordId), req.body);
    res.json({ success: true, data: rec });
  })
);

router.delete(
  '/maintenance/:recordId',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const result = await deleteMaintenanceRecord(req.userId!, String(req.params.recordId));
    res.json({ success: true, data: result });
  })
);

router.get(
  '/:id',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const detail = await getPurchaseDetail(req.userId!, String(req.params.id));
    res.json({ success: true, data: detail });
  })
);

router.put(
  '/:id',
  validateBody(updatePurchaseSchema),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const purchase = await updatePurchase(req.userId!, String(req.params.id), req.body);
    res.json({ success: true, data: purchase });
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const result = await deletePurchase(req.userId!, String(req.params.id));
    res.json({ success: true, data: result });
  })
);

export default router;
