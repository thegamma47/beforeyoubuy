import { Router } from 'express';
import {
  calculateBuyVsRent,
  calculateCostPerUse,
  calculateDepreciation,
  calculateElectricity,
  calculateOwnership,
  calculateRegretAnalysis,
  calculateSensitivity,
} from '../modules/calculations/index.js';
import { validateBody } from '../middleware/validate.js';
import {
  buyVsRentCalcSchema,
  costPerUseCalcSchema,
  depreciationCalcSchema,
  electricityCalcSchema,
  ownershipCalcSchema,
  regretCalcSchema,
} from '../validators/schemas.js';

const router = Router();

router.post('/ownership', validateBody(ownershipCalcSchema), (req, res) => {
  const result = calculateOwnership(req.body);
  const regret = calculateRegretAnalysis({ ownershipInput: req.body, ownershipResult: result });
  res.json({ success: true, data: { result, regret } });
});

router.post('/depreciation', validateBody(depreciationCalcSchema), (req, res) => {
  const result = calculateDepreciation(req.body);
  res.json({ success: true, data: result });
});

router.post('/electricity', validateBody(electricityCalcSchema), (req, res) => {
  const result = calculateElectricity(req.body.appliances);
  res.json({ success: true, data: result });
});

router.post('/cost-per-use', validateBody(costPerUseCalcSchema), (req, res) => {
  const result = calculateCostPerUse(req.body);
  res.json({ success: true, data: result });
});

router.post('/buy-vs-rent', validateBody(buyVsRentCalcSchema), (req, res) => {
  const result = calculateBuyVsRent(req.body);
  res.json({ success: true, data: result });
});

router.post('/regret-analysis', validateBody(regretCalcSchema), (req, res) => {
  const ownershipResult = calculateOwnership(req.body);
  const result = calculateRegretAnalysis({
    ownershipInput: req.body,
    ownershipResult,
    buyVsRentComparison: req.body.buyVsRentComparison,
    monthlyIncome: req.body.monthlyIncome,
  });
  res.json({ success: true, data: result });
});

router.post('/sensitivity', validateBody(ownershipCalcSchema), (req, res) => {
  const result = calculateSensitivity(req.body);
  res.json({ success: true, data: result });
});

export default router;
