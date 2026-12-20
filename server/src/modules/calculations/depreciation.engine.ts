/**
 * Depreciation & Resale Value Engine
 *
 * Supports:
 *   1. Straight-line: value(t) = max(salvage, price - ((price - salvage) / lifespan) * t)
 *   2. Declining-balance: value(t) = max(salvage, price * (1 - rate)^t)
 *   3. Custom curve: linearly interpolates user-defined remaining % array
 *
 * Condition multipliers adjust estimated resale value for standalone valuation.
 */

import { clamp, nonNegative, roundCurrency, roundTo } from './math.js';
import type {
  AssetCondition,
  DepreciationInput,
  DepreciationModel,
  DepreciationResult,
  DepreciationYearRow,
} from './types.js';

export const CONDITION_MULTIPLIERS: Record<AssetCondition, number> = {
  excellent: 1.05,
  good: 1.0,
  fair: 0.88,
  poor: 0.72,
};

export function valueStraightLine(
  purchasePrice: number,
  lifespanYears: number,
  salvageValue: number,
  ageYears: number
): number {
  if (purchasePrice <= 0) return 0;
  const safeLife = Math.max(0.5, lifespanYears);
  const clampedAge = Math.max(0, ageYears);
  const depreciableBase = Math.max(0, purchasePrice - salvageValue);
  const annual = depreciableBase / safeLife;
  return Math.max(salvageValue, purchasePrice - annual * clampedAge);
}

export function valueDecliningBalance(
  purchasePrice: number,
  annualRatePercent: number,
  salvageValue: number,
  ageYears: number
): number {
  if (purchasePrice <= 0) return 0;
  const rate = clamp(annualRatePercent, 0, 100) / 100;
  const clampedAge = Math.max(0, ageYears);
  if (rate >= 1) return clampedAge > 0 ? Math.min(salvageValue, 0) : purchasePrice;
  const raw = purchasePrice * Math.pow(1 - rate, clampedAge);
  return Math.max(Math.min(salvageValue, purchasePrice), raw);
}

export function valueCustomCurve(
  purchasePrice: number,
  customCurvePercent: number[] | undefined,
  ageYears: number
): number | null {
  if (!customCurvePercent || customCurvePercent.length === 0) return null;
  if (purchasePrice <= 0) return 0;
  const t = Math.max(0, ageYears);
  if (t === 0) return purchasePrice;

  // Build points starting at year 0 = 100%
  const points = [100, ...customCurvePercent.map((p) => clamp(p, 0, 100))];
  const lowerIdx = Math.floor(t);
  const upperIdx = Math.ceil(t);

  if (lowerIdx >= points.length - 1) {
    return (points[points.length - 1] / 100) * purchasePrice;
  }

  const lowerPct = points[lowerIdx];
  const upperPct = points[upperIdx];
  const fraction = t - lowerIdx;
  const interpolated = lowerPct + (upperPct - lowerPct) * fraction;
  return (interpolated / 100) * purchasePrice;
}

export function computeValueAtAge(
  model: DepreciationModel,
  purchasePrice: number,
  lifespanYears: number,
  annualRatePercent: number,
  salvageValue: number,
  ageYears: number,
  customCurvePercent?: number[]
): number {
  if (model === 'declining_balance') {
    return valueDecliningBalance(purchasePrice, annualRatePercent, salvageValue, ageYears);
  }
  if (model === 'custom') {
    const custom = valueCustomCurve(purchasePrice, customCurvePercent, ageYears);
    if (custom !== null) return custom;
    return valueDecliningBalance(purchasePrice, annualRatePercent, salvageValue, ageYears);
  }
  return valueStraightLine(purchasePrice, lifespanYears, salvageValue, ageYears);
}

export function calculateDepreciation(input: DepreciationInput): DepreciationResult {
  const purchasePrice = nonNegative(input.purchasePrice);
  const lifespanYears = Math.max(0.5, nonNegative(input.usefulLifespanYears || 5));
  const currentAgeYears = Math.max(0, nonNegative(input.currentAgeYears));
  const projectionYears = Math.max(1, Math.min(20, Math.ceil(nonNegative(input.projectionYears ?? lifespanYears))));
  const salvagePct = clamp(input.salvageValuePercent, 0, 100);
  const salvageValue = (purchasePrice * salvagePct) / 100;
  const annualRate = clamp(input.annualDepreciationRate, 0, 100);
  const condition: AssetCondition = input.condition ?? 'good';
  const conditionMultiplier = CONDITION_MULTIPLIERS[condition] ?? 1.0;

  const scheduleYears = Math.max(projectionYears, Math.ceil(currentAgeYears), Math.ceil(lifespanYears));
  const schedule: DepreciationYearRow[] = [];

  let prevSelected = purchasePrice;
  for (let year = 1; year <= scheduleYears; year++) {
    const sl = valueStraightLine(purchasePrice, lifespanYears, salvageValue, year);
    const db = valueDecliningBalance(purchasePrice, annualRate, salvageValue, year);
    const cu = valueCustomCurve(purchasePrice, input.customValueCurvePercent, year);
    const selectedRaw = computeValueAtAge(
      input.model,
      purchasePrice,
      lifespanYears,
      annualRate,
      salvageValue,
      year,
      input.customValueCurvePercent
    );
    const annualDep = Math.max(0, prevSelected - selectedRaw);
    prevSelected = selectedRaw;

    const cumLoss = Math.max(0, purchasePrice - selectedRaw);
    schedule.push({
      year,
      straightLineValue: roundCurrency(sl),
      decliningBalanceValue: roundCurrency(db),
      customValue: cu !== null ? roundCurrency(cu) : null,
      selectedValue: roundCurrency(selectedRaw),
      annualDepreciation: roundCurrency(annualDep),
      cumulativeLoss: roundCurrency(cumLoss),
      lossPercent: purchasePrice > 0 ? roundTo((cumLoss / purchasePrice) * 100, 1) : 0,
    });
  }

  const currentBase = computeValueAtAge(
    input.model,
    purchasePrice,
    lifespanYears,
    annualRate,
    salvageValue,
    currentAgeYears,
    input.customValueCurvePercent
  );
  const futureAge = Math.max(currentAgeYears, projectionYears);
  const futureBase = computeValueAtAge(
    input.model,
    purchasePrice,
    lifespanYears,
    annualRate,
    salvageValue,
    futureAge,
    input.customValueCurvePercent
  );

  // Apply condition multiplier, bounded to purchasePrice
  const currentEstimated = Math.min(purchasePrice, currentBase * conditionMultiplier);
  const futureEstimated = Math.min(purchasePrice, futureBase * conditionMultiplier);
  const totalValueLost = Math.max(0, purchasePrice - futureEstimated);
  const effectiveYears = Math.max(1, futureAge);
  const projectedAnnualDep = totalValueLost / effectiveYears;

  const modelLabel =
    input.model === 'straight_line'
      ? 'Straight-line depreciation'
      : input.model === 'declining_balance'
        ? `Declining-balance (${annualRate}% p.a.)`
        : 'Custom depreciation curve';

  return {
    model: input.model,
    conditionMultiplier,
    currentEstimatedValue: roundCurrency(currentEstimated),
    futureEstimatedValue: roundCurrency(futureEstimated),
    projectedAnnualDepreciation: roundCurrency(projectedAnnualDep),
    totalValueLost: roundCurrency(totalValueLost),
    totalValueLostPercent:
      purchasePrice > 0 ? roundTo((totalValueLost / purchasePrice) * 100, 1) : 0,
    estimatedResaleValue: roundCurrency(currentAgeYears > 0 ? currentEstimated : futureEstimated),
    schedule,
    assumptions: [
      `Selected model: ${modelLabel}.`,
      `Salvage floor set to ${salvagePct}% (${roundCurrency(salvageValue)}).`,
      `Condition adjustment: ${condition} (${conditionMultiplier}x resale multiplier).`,
      `Projection horizon: ${futureAge} year${futureAge === 1 ? '' : 's'}.`,
    ],
    disclaimer:
      'Resale values are mathematical projections based on your chosen depreciation assumptions, not guaranteed secondary-market quotes.',
  };
}
