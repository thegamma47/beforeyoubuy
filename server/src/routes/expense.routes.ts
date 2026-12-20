import { Router } from 'express';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { createExpenseSchema, updateExpenseSchema } from '../validators/schemas.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  createExpense,
  deleteExpense,
  listExpenses,
  updateExpense,
} from '../services/purchase.service.js';

const router = Router();
router.use(requireAuth);

router.post(
  '/',
  validateBody(createExpenseSchema),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const expense = await createExpense(req.userId!, req.body);
    res.status(201).json({ success: true, data: expense });
  })
);

router.get(
  '/',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const items = await listExpenses(req.userId!, req.query.purchaseId as string | undefined);
    res.json({ success: true, data: items });
  })
);

router.put(
  '/:id',
  validateBody(updateExpenseSchema),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const expense = await updateExpense(req.userId!, String(req.params.id), req.body);
    res.json({ success: true, data: expense });
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const result = await deleteExpense(req.userId!, String(req.params.id));
    res.json({ success: true, data: result });
  })
);

export default router;
