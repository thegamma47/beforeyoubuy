/**
 * Electricity Cost Engine
 *
 * Formulas:
 *   dailyKwh   = (wattageWatts * dailyUsageHours) / 1000 * quantity
 *   monthlyKwh = dailyKwh * daysPerMonth
 *   annualKwh  = monthlyKwh * 12
 *   monthlyCost = monthlyKwh * pricePerKwh
 *   annualCost  = monthlyCost * 12
 */

import { clamp, nonNegative, roundCurrency, roundTo } from './math.js';
import type {
  ElectricityApplianceInput,
  ElectricityApplianceResult,
  ElectricitySummaryResult,
} from './types.js';

export function calculateElectricity(
  appliances: ElectricityApplianceInput[]
): ElectricitySummaryResult {
  const safeList = Array.isArray(appliances) ? appliances : [];

  const computedRaw = safeList.map((item) => {
    const quantity = Math.max(1, Math.floor(nonNegative(item.quantity ?? 1)));
    const wattage = nonNegative(item.wattageWatts);
    const dailyHours = clamp(item.dailyUsageHours, 0, 24);
    const daysPerMonth = clamp(item.daysPerMonth, 0, 31);
    const tariff = nonNegative(item.pricePerKwh);

    const dailyKwh = ((wattage * dailyHours) / 1000) * quantity;
    const monthlyKwh = dailyKwh * daysPerMonth;
    const annualKwh = monthlyKwh * 12;

    const dailyCost = dailyKwh * tariff;
    const monthlyCost = monthlyKwh * tariff;
    const annualCost = monthlyCost * 12;

    return {
      id: item.id,
      name: item.name?.trim() || 'Appliance',
      quantity,
      dailyKwh,
      monthlyKwh,
      annualKwh,
      dailyCost,
      monthlyCost,
      annualCost,
    };
  });

  const totalDailyKwh = computedRaw.reduce((acc, a) => acc + a.dailyKwh, 0);
  const totalMonthlyKwh = computedRaw.reduce((acc, a) => acc + a.monthlyKwh, 0);
  const totalAnnualKwh = computedRaw.reduce((acc, a) => acc + a.annualKwh, 0);
  const totalDailyCost = computedRaw.reduce((acc, a) => acc + a.dailyCost, 0);
  const totalMonthlyCost = computedRaw.reduce((acc, a) => acc + a.monthlyCost, 0);
  const totalAnnualCost = computedRaw.reduce((acc, a) => acc + a.annualCost, 0);

  const results: ElectricityApplianceResult[] = computedRaw.map((a) => ({
    id: a.id,
    name: a.name,
    quantity: a.quantity,
    dailyKwh: roundTo(a.dailyKwh, 3),
    monthlyKwh: roundTo(a.monthlyKwh, 2),
    annualKwh: roundTo(a.annualKwh, 2),
    dailyCost: roundCurrency(a.dailyCost),
    monthlyCost: roundCurrency(a.monthlyCost),
    annualCost: roundCurrency(a.annualCost),
    sharePercent: totalAnnualCost > 0 ? roundTo((a.annualCost / totalAnnualCost) * 100, 1) : 0,
  }));

  return {
    appliances: results,
    totalDailyKwh: roundTo(totalDailyKwh, 3),
    totalMonthlyKwh: roundTo(totalMonthlyKwh, 2),
    totalAnnualKwh: roundTo(totalAnnualKwh, 2),
    totalDailyCost: roundCurrency(totalDailyCost),
    totalMonthlyCost: roundCurrency(totalMonthlyCost),
    totalAnnualCost: roundCurrency(totalAnnualCost),
    fiveYearCost: roundCurrency(totalAnnualCost * 5),
    assumptions: [
      'Uses constant average wattage during active hours (actual inverter ACs/refrigerators cycle lower when room/cavity cools).',
      'Applies a flat per-kWh electricity tariff; progressive state slab rates or fixed meter charges are excluded.',
      'Annual totals multiply monthly consumption by 12 months.',
    ],
  };
}
