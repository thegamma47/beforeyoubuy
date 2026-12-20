/**
 * Cost Per Use Engine
 *
 * Formulas:
 *   totalOwnershipCost = purchasePrice + additionalExpenses - resaleValue
 *   costPerUse = totalOwnershipCost / totalExpectedUses  (null if totalExpectedUses <= 0)
 */

import { nonNegative, roundCurrency, roundTo } from './math.js';
import type { CostPerUseInput, CostPerUseResult } from './types.js';

export function calculateCostPerUse(input: CostPerUseInput): CostPerUseResult {
  const purchasePrice = nonNegative(input.purchasePrice);
  const additionalExpenses = nonNegative(input.additionalExpenses);
  const resaleValue = nonNegative(input.resaleValue);
  const lifetimeYears = Math.max(0.1, nonNegative(input.lifetimeYears || 1));
  const usageCount = nonNegative(input.usageCount);

  const totalOwnershipCost = Math.max(0, purchasePrice + additionalExpenses - resaleValue);

  let totalExpectedUses = 0;
  switch (input.usageFrequencyMode) {
    case 'daily':
      totalExpectedUses = usageCount * 365 * lifetimeYears;
      break;
    case 'weekly':
      totalExpectedUses = usageCount * 52 * lifetimeYears;
      break;
    case 'monthly':
      totalExpectedUses = usageCount * 12 * lifetimeYears;
      break;
    case 'annual':
      totalExpectedUses = usageCount * lifetimeYears;
      break;
    case 'total_lifetime':
      totalExpectedUses = usageCount;
      break;
  }

  const roundedUses = Math.round(totalExpectedUses);
  const usesPerYear = lifetimeYears > 0 ? roundedUses / lifetimeYears : 0;
  const usesPerMonth = usesPerYear / 12;

  const warnings: string[] = [];
  if (roundedUses === 0) {
    warnings.push('Total expected uses is zero — cost per use cannot be calculated until usage is greater than 0.');
  }
  if (resaleValue > purchasePrice + additionalExpenses) {
    warnings.push('Estimated resale value exceeds total spend; net cost is floored at zero.');
  }

  const costPerUse = roundedUses > 0 ? roundCurrency(totalOwnershipCost / roundedUses) : null;
  const costPerYear = roundCurrency(totalOwnershipCost / lifetimeYears);
  const costPerMonth = roundCurrency(totalOwnershipCost / (lifetimeYears * 12));
  const costPerDay = roundCurrency(totalOwnershipCost / (lifetimeYears * 365));

  const targets = [10, 25, 50, 100, 250];
  const breakEvenUsesAtTarget = targets
    .filter((t) => totalOwnershipCost / t >= 1 && totalOwnershipCost / t <= 50000)
    .map((targetCostPerUse) => ({
      targetCostPerUse,
      usesNeeded: Math.ceil(totalOwnershipCost / targetCostPerUse),
    }));

  return {
    totalOwnershipCost: roundCurrency(totalOwnershipCost),
    totalExpectedUses: roundedUses,
    usesPerMonth: roundTo(usesPerMonth, 1),
    usesPerYear: roundTo(usesPerYear, 1),
    costPerUse,
    costPerMonth,
    costPerYear,
    costPerDay,
    breakEvenUsesAtTarget,
    assumptions: [
      `Net ownership cost = Purchase price + Additional expenses − Resale value.`,
      `Expected lifetime set to ${roundTo(lifetimeYears, 1)} year${lifetimeYears === 1 ? '' : 's'}.`,
      `Usage frequency basis: ${input.usageFrequencyMode.replace('_', ' ')} (${usageCount}).`,
    ],
    warnings,
  };
}
