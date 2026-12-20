import { Router } from 'express';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { createScenarioSchema, updateScenarioSchema } from '../validators/schemas.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  createScenario,
  deleteScenario,
  listScenariosBySimulation,
  updateScenario,
} from '../services/scenario.service.js';

const router = Router();
router.use(requireAuth);

router.post(
  '/',
  validateBody(createScenarioSchema),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const scenario = await createScenario(req.userId!, req.body);
    res.status(201).json({ success: true, data: scenario });
  })
);

router.get(
  '/:simulationId',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const items = await listScenariosBySimulation(req.userId!, String(req.params.simulationId));
    res.json({ success: true, data: items });
  })
);

router.put(
  '/:id',
  validateBody(updateScenarioSchema),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const scenario = await updateScenario(req.userId!, String(req.params.id), req.body);
    res.json({ success: true, data: scenario });
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const result = await deleteScenario(req.userId!, String(req.params.id));
    res.json({ success: true, data: result });
  })
);

export default router;
