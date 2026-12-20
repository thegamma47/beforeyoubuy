/**
 * Sensitivity & What-If Analysis Engine
 *
 * Runs one-at-a-time assumption shocks and generates Optimistic / Realistic / Pessimistic
 * scenario comparisons strictly through the shared ownership & regret engines.
 */

import { clamp, roundCurrency, roundTo } from './math.js';
import { calculateOwnership } from './ownership.engine.js';
import { calculateRegretAnalysis } from './regret.engine.js';
import type { OwnershipInput, SensitivityFactor, SensitivityResult, WhatIfScenarioResult } from './types.js';

function deepClone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj)) as T;
}

export function calculateSensitivity(input: OwnershipInput): SensitivityResult {
  const baseResult = calculateOwnership(input);
  const baseTco = baseResult.breakdown.totalOwnershipCost;

  const makeFactor = (
    id: string,
    label: string,
    changeLabel: string,
    mutate: (draft: OwnershipInput) => void
  ): SensitivityFactor => {
    const draft = deepClone(input);
    mutate(draft);
    const adjusted = calculateOwnership(draft);
    const adjustedTco = adjusted.breakdown.totalOwnershipCost;
    const deltaAmount = adjustedTco - baseTco;
    const deltaPercent = baseTco !== 0 ? (deltaAmount / Math.abs(baseTco)) * 100 : 0;

    return {
      id,
      label,
      changeLabel,
      baseTco: roundCurrency(baseTco),
      adjustedTco: roundCurrency(adjustedTco),
      deltaAmount: roundCurrency(deltaAmount),
      deltaPercent: roundTo(deltaPercent, 1),
      baseCostPerUse: baseResult.costPerUse,
      adjustedCostPerUse: adjusted.costPerUse,
    };
  };

  const factors: SensitivityFactor[] = [];

  if (input.runningExpenses.electricity.enabled && input.runningExpenses.electricity.pricePerKwh > 0) {
    factors.push(
      makeFactor('electricity_up_10', 'Electricity tariff', '+10%', (d) => {
        d.runningExpenses.electricity.pricePerKwh *= 1.1;
      })
    );
  }

  if (
    input.runningExpenses.monthlyMaintenance.enabled ||
    input.runningExpenses.annualMaintenance.enabled
  ) {
    factors.push(
      makeFactor('maintenance_up_20', 'Maintenance expenses', '+20%', (d) => {
        d.runningExpenses.monthlyMaintenance.amount *= 1.2;
        d.runningExpenses.annualMaintenance.amount *= 1.2;
      })
    );
  }

  if (input.runningExpenses.repairs.enabled && input.runningExpenses.repairs.amount > 0) {
    factors.push(
      makeFactor('repairs_up_30', 'Repair costs', '+30%', (d) => {
        d.runningExpenses.repairs.amount *= 1.3;
      })
    );
  }

  factors.push(
    makeFactor('resale_down_15', 'Resale value', '−15%', (d) => {
      d.depreciationInfo.resalePercent = clamp(d.depreciationInfo.resalePercent * 0.85, 0, 100);
      d.depreciationInfo.annualDepreciationRate = clamp(
        d.depreciationInfo.annualDepreciationRate * 1.15,
        0,
        95
      );
    })
  );

  factors.push(
    makeFactor('resale_up_15', 'Resale value', '+15%', (d) => {
      d.depreciationInfo.resalePercent = clamp(d.depreciationInfo.resalePercent * 1.15, 0, 100);
      d.depreciationInfo.annualDepreciationRate = clamp(
        d.depreciationInfo.annualDepreciationRate * 0.85,
        0,
        95
      );
    })
  );

  if (input.runningExpenses.financing?.enabled) {
    factors.push(
      makeFactor('interest_up_2', 'Loan interest rate', '+2% pts', (d) => {
        if (d.runningExpenses.financing) {
          d.runningExpenses.financing.annualInterestRate += 2;
        }
      })
    );
  }

  factors.push(
    makeFactor('usage_double', 'Product usage', '2× usage', (d) => {
      d.usageInfo.daysPerWeek = clamp(d.usageInfo.daysPerWeek * 2, 0, 7);
      if (d.usageInfo.expectedUsesPerYear !== undefined) {
        d.usageInfo.expectedUsesPerYear *= 2;
      }
      if (d.usageInfo.expectedTotalUses !== undefined) {
        d.usageInfo.expectedTotalUses *= 2;
      }
    })
  );

  factors.push(
    makeFactor('duration_plus_1', 'Ownership duration', '+1 year', (d) => {
      d.ownershipDurationYears = clamp(d.ownershipDurationYears + 1, 0.5, 20);
    })
  );

  // Sort by absolute impact on TCO descending
  factors.sort((a, b) => Math.abs(b.deltaAmount) - Math.abs(a.deltaAmount));

  // Optimistic / Realistic / Pessimistic scenarios
  const optInput = deepClone(input);
  optInput.depreciationInfo.resalePercent = clamp(optInput.depreciationInfo.resalePercent * 1.2, 0, 95);
  optInput.depreciationInfo.annualDepreciationRate = clamp(
    optInput.depreciationInfo.annualDepreciationRate * 0.85,
    0,
    95
  );
  optInput.runningExpenses.repairs.amount *= 0.7;
  optInput.runningExpenses.monthlyMaintenance.amount *= 0.85;
  optInput.runningExpenses.annualMaintenance.amount *= 0.85;
  optInput.runningExpenses.electricity.pricePerKwh *= 0.95;

  const pessInput = deepClone(input);
  pessInput.depreciationInfo.resalePercent = clamp(pessInput.depreciationInfo.resalePercent * 0.75, 0, 95);
  pessInput.depreciationInfo.annualDepreciationRate = clamp(
    pessInput.depreciationInfo.annualDepreciationRate * 1.2,
    0,
    95
  );
  pessInput.runningExpenses.repairs.amount *= 1.5;
  pessInput.runningExpenses.monthlyMaintenance.amount *= 1.25;
  pessInput.runningExpenses.annualMaintenance.amount *= 1.25;
  pessInput.runningExpenses.electricity.pricePerKwh *= 1.15;

  const optRes = calculateOwnership(optInput);
  const pessRes = calculateOwnership(pessInput);

  const realRegret = calculateRegretAnalysis({ ownershipInput: input, ownershipResult: baseResult });
  const optRegret = calculateRegretAnalysis({ ownershipInput: optInput, ownershipResult: optRes });
  const pessRegret = calculateRegretAnalysis({ ownershipInput: pessInput, ownershipResult: pessRes });

  const whatIfScenarios: WhatIfScenarioResult[] = [
    {
      kind: 'optimistic',
      label: 'Optimistic',
      description: '+20% resale retention, −30% repairs, −15% maintenance, −5% tariff',
      totalOwnershipCost: optRes.breakdown.totalOwnershipCost,
      averageMonthlyCost: optRes.averageMonthlyCost,
      estimatedResaleValue: optRes.breakdown.estimatedResaleValue,
      costPerUse: optRes.costPerUse,
      regretScore: optRegret.overallScore,
      deltaFromRealistic: roundCurrency(optRes.breakdown.totalOwnershipCost - baseTco),
    },
    {
      kind: 'realistic',
      label: 'Realistic (Current)',
      description: 'Your current simulation assumptions without adjustments',
      totalOwnershipCost: baseResRound(baseTco),
      averageMonthlyCost: baseResult.averageMonthlyCost,
      estimatedResaleValue: baseResult.breakdown.estimatedResaleValue,
      costPerUse: baseResult.costPerUse,
      regretScore: realRegret.overallScore,
      deltaFromRealistic: 0,
    },
    {
      kind: 'pessimistic',
      label: 'Pessimistic',
      description: '−25% resale retention, +50% repairs, +25% maintenance, +15% tariff',
      totalOwnershipCost: pessRes.breakdown.totalOwnershipCost,
      averageMonthlyCost: pessRes.averageMonthlyCost,
      estimatedResaleValue: pessRes.breakdown.estimatedResaleValue,
      costPerUse: pessRes.costPerUse,
      regretScore: pessRegret.overallScore,
      deltaFromRealistic: roundCurrency(pessRes.breakdown.totalOwnershipCost - baseTco),
    },
  ];

  return {
    baseTco: roundCurrency(baseTco),
    factors,
    whatIfScenarios,
  };
}

function baseResRound(n: number): number {
  return roundCurrency(n);
}
