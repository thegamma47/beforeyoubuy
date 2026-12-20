/**
 * Core Total Cost of Ownership (TCO) Engine
 *
 * Critical accounting invariant (zero double-counting):
 *   grossTotalSpend = Purchase Price
 *                   + Financing Interest (NOT principal!)
 *                   + Financing Processing Fee
 *                   + Electricity
 *                   + Maintenance (monthly + annual, separately tracked)
 *                   + Repairs
 *                   + Accessories (one-time)
 *                   + Consumables (monthly)
 *                   + Insurance (annual)
 *                   + Other Recurring (monthly)
 *
 *   totalOwnershipCost (TCO) = grossTotalSpend - estimatedResaleValue
 *
 * Note: Depreciation (Purchase Price - estimatedResaleValue) is reported
 * separately for clarity, NEVER added on top of (Purchase Price - Resale Value).
 */

import { computeValueAtAge } from './depreciation.engine.js';
import {
  clamp,
  computeLoanSchedule,
  daysPerYearFromWeek,
  nonNegative,
  roundCurrency,
  roundTo,
} from './math.js';
import type { OwnershipInput, OwnershipResult, TimelinePoint } from './types.js';

function computeResaleAtYear(input: OwnershipInput, year: number): number {
  const price = nonNegative(input.purchasePrice);
  const lifespan = Math.max(0.5, nonNegative(input.usefulLifespanYears || 5));
  const duration = Math.max(0.5, nonNegative(input.ownershipDurationYears || 3));
  const targetResalePct = clamp(input.depreciationInfo.resalePercent, 0, 100);
  const salvageValue = (price * targetResalePct) / 100;
  const model = input.depreciationInfo.model;

  if (model === 'straight_line') {
    // At exact ownership duration, hit the user's explicit resalePercent target smoothly
    const rateLife = duration;
    const depreciable = Math.max(0, price - salvageValue);
    const annual = rateLife > 0 ? depreciable / rateLife : 0;
    return Math.max(0, Math.min(price, price - annual * Math.min(year, Math.max(duration, lifespan * 2))));
  }

  if (model === 'custom' && input.depreciationInfo.customValueCurvePercent?.length) {
    return computeValueAtAge(
      'custom',
      price,
      lifespan,
      input.depreciationInfo.annualDepreciationRate,
      salvageValue,
      year,
      input.depreciationInfo.customValueCurvePercent
    );
  }

  // Declining balance: if annualDepreciationRate is provided use it directly;
  // floor gently at 0 so extending horizon beyond ownershipDuration continues depreciating realistically.
  const rate =
    input.depreciationInfo.annualDepreciationRate > 0
      ? input.depreciationInfo.annualDepreciationRate
      : duration > 0 && targetResalePct < 100 && targetResalePct > 0
        ? (1 - Math.pow(targetResalePct / 100, 1 / duration)) * 100
        : 15;

  return computeValueAtAge('declining_balance', price, lifespan, rate, 0, year);
}

function usesPerYearFromInput(input: OwnershipInput): number {
  const u = input.usageInfo;
  const duration = Math.max(0.5, nonNegative(input.ownershipDurationYears || 1));
  switch (u.frequencyMode) {
    case 'daily':
      return daysPerYearFromWeek(u.daysPerWeek);
    case 'weekly':
      return nonNegative(u.expectedUsesPerYear ?? 52);
    case 'monthly':
      return nonNegative(u.expectedUsesPerYear ?? 12);
    case 'annual':
      return nonNegative(u.expectedUsesPerYear ?? 0);
    case 'total_lifetime':
      return nonNegative(u.expectedTotalUses ?? 0) / duration;
    default:
      return daysPerYearFromWeek(u.daysPerWeek);
  }
}

export function calculateOwnership(input: OwnershipInput): OwnershipResult {
  const price = nonNegative(input.purchasePrice);
  const durationYears = clamp(input.ownershipDurationYears || 3, 0.5, 20);
  const totalMonths = Math.max(1, Math.round(durationYears * 12));
  const totalDays = Math.round(durationYears * 365);

  const re = input.runningExpenses;
  const dep = input.depreciationInfo;
  const inflationEnabled = Boolean(dep.adjustForInflation);
  const inflationRate = inflationEnabled ? clamp(dep.annualInflationRate, 0, 30) / 100 : 0;

  // Financing (EMI schedule separates principal from interest)
  const fin = re.financing;
  const financingActive = Boolean(fin?.enabled);
  const downPayment = financingActive ? Math.min(price, nonNegative(fin?.downPayment)) : price;
  const loanPrincipal = financingActive ? Math.max(0, price - downPayment) : 0;
  const processingFee = financingActive ? nonNegative(fin?.processingFee) : 0;
  const loan = financingActive
    ? computeLoanSchedule(loanPrincipal, fin?.annualInterestRate ?? 0, fin?.loanDurationMonths ?? 0)
    : computeLoanSchedule(0, 0, 0);

  // Base monthly expense rates (Year 1)
  const elecActive = Boolean(re.electricity.enabled);
  const elecDaysPerWeek = re.electricity.daysPerWeek ?? input.usageInfo.daysPerWeek;
  const elecDaysPerYear = daysPerYearFromWeek(elecDaysPerWeek);
  const baseAnnualElectricity = elecActive
    ? ((nonNegative(re.electricity.wattageWatts) * clamp(re.electricity.dailyUsageHours, 0, 24)) /
        1000) *
      elecDaysPerYear *
      nonNegative(re.electricity.pricePerKwh)
    : 0;
  const baseMonthlyElectricity = baseAnnualElectricity / 12;

  const baseMonthlyMaint =
    (re.monthlyMaintenance.enabled ? nonNegative(re.monthlyMaintenance.amount) : 0) +
    (re.annualMaintenance.enabled ? nonNegative(re.annualMaintenance.amount) / 12 : 0);
  const baseMonthlyRepairs = re.repairs.enabled ? nonNegative(re.repairs.amount) / 12 : 0;
  const upfrontAccessories = re.accessories.enabled ? nonNegative(re.accessories.amount) : 0;
  const baseMonthlyConsumables = re.consumables.enabled ? nonNegative(re.consumables.amount) : 0;
  const baseMonthlyInsurance = re.insurance.enabled ? nonNegative(re.insurance.amount) / 12 : 0;
  const baseMonthlyOther = re.otherRecurring.enabled ? nonNegative(re.otherRecurring.amount) : 0;

  const annualUses = usesPerYearFromInput(input);
  const usageHoursPerDay = clamp(input.usageInfo.hoursPerDay, 0, 24);
  const annualHours = daysPerYearFromWeek(input.usageInfo.daysPerWeek) * usageHoursPerDay;

  // Simulate month-by-month up to max(5 years, user duration)
  const maxYearsToSimulate = Math.max(5, Math.ceil(durationYears));
  const maxMonthsToSimulate = Math.max(totalMonths, maxYearsToSimulate * 12);

  let elecCum = 0;
  let maintCum = 0;
  let repairCum = 0;
  let accCum = upfrontAccessories;
  let consumCum = 0;
  let insCum = 0;
  let otherCum = 0;
  let interestCum = 0;

  let prevYearOperatingCum = 0;
  let prevYearNetTco = 0;

  const yearlySeries: TimelinePoint[] = [];
  let durationSnapshot: {
    elec: number;
    maint: number;
    repair: number;
    acc: number;
    consum: number;
    ins: number;
    other: number;
    interest: number;
  } | null = null;

  for (let m = 1; m <= maxMonthsToSimulate; m++) {
    const yearIdx = Math.floor((m - 1) / 12); // 0 for year 1
    const inflationFactor = Math.pow(1 + inflationRate, yearIdx);

    elecCum += baseMonthlyElectricity * inflationFactor;
    maintCum += baseMonthlyMaint * inflationFactor;
    repairCum += baseMonthlyRepairs * inflationFactor;
    consumCum += baseMonthlyConsumables * inflationFactor;
    insCum += baseMonthlyInsurance * inflationFactor;
    otherCum += baseMonthlyOther * inflationFactor;

    const loanEntry = loan.schedule[m - 1];
    if (loanEntry) {
      interestCum += loanEntry.interestPaid;
    }

    if (m === totalMonths) {
      durationSnapshot = {
        elec: elecCum,
        maint: maintCum,
        repair: repairCum,
        acc: accCum,
        consum: consumCum,
        ins: insCum,
        other: otherCum,
        interest: interestCum,
      };
    }

    if (m % 12 === 0) {
      const year = m / 12;
      const operatingCum = elecCum + maintCum + repairCum + accCum + consumCum + insCum + otherCum + interestCum + processingFee;
      const grossCum = price + operatingCum;
      const resale = computeResaleAtYear(input, year);
      const depCum = Math.max(0, price - resale);
      const netTco = grossCum - resale;
      const annualOp = operatingCum - prevYearOperatingCum;
      const annualTotalWithDep = netTco - prevYearNetTco;
      prevYearOperatingCum = operatingCum;
      prevYearNetTco = netTco;

      const usesCum = Math.round(annualUses * year);

      yearlySeries.push({
        year,
        months: m,
        cumulativeGrossCost: roundCurrency(grossCum),
        cumulativeNetTco: roundCurrency(netTco),
        annualOperatingCost: roundCurrency(annualOp),
        annualTotalCostWithDepreciation: roundCurrency(annualTotalWithDep),
        monthlyAverageCost: roundCurrency(netTco / m),
        electricityCumulative: roundCurrency(elecCum),
        maintenanceCumulative: roundCurrency(maintCum),
        repairCumulative: roundCurrency(repairCum),
        accessoriesCumulative: roundCurrency(accCum),
        consumablesCumulative: roundCurrency(consumCum),
        insuranceCumulative: roundCurrency(insCum),
        otherCumulative: roundCurrency(otherCum),
        financingInterestCumulative: roundCurrency(interestCum),
        estimatedResaleValue: roundCurrency(resale),
        depreciationCumulative: roundCurrency(depCum),
        totalUsesCumulative: usesCum,
        costPerUse: usesCum > 0 ? roundCurrency(netTco / usesCum) : null,
      });
    }
  }

  const snap = durationSnapshot ?? {
    elec: elecCum,
    maint: maintCum,
    repair: repairCum,
    acc: accCum,
    consum: consumCum,
    ins: insCum,
    other: otherCum,
    interest: interestCum,
  };

  // Explicit user resalePct is honored at exact ownershipDurationYears for straight_line,
  // and computed consistently by the selected depreciation model for declining_balance/custom.
  const estimatedResaleValue = computeResaleAtYear(input, durationYears);
  const depreciationLoss = Math.max(0, price - estimatedResaleValue);

  const grossTotalSpend =
    price +
    snap.interest +
    processingFee +
    snap.elec +
    snap.maint +
    snap.repair +
    snap.acc +
    snap.consum +
    snap.ins +
    snap.other;

  const totalOwnershipCost = grossTotalSpend - estimatedResaleValue;
  const runningCostTotal =
    snap.interest +
    processingFee +
    snap.elec +
    snap.maint +
    snap.repair +
    snap.acc +
    snap.consum +
    snap.ins +
    snap.other;

  const totalExpectedUses = Math.round(annualUses * durationYears);
  const totalExpectedHours = roundTo(annualHours * durationYears, 1);

  const averageMonthlyCost = totalOwnershipCost / totalMonths;
  const costPerDay = totalOwnershipCost / Math.max(1, totalDays);
  const costPerHour = totalExpectedHours > 0 ? roundCurrency(totalOwnershipCost / totalExpectedHours) : null;
  const costPerUse = totalExpectedUses > 0 ? roundCurrency(totalOwnershipCost / totalExpectedUses) : null;

  const projectionYearsSet = [1, 2, 3, 5];
  const projections = yearlySeries.filter((p) => projectionYearsSet.includes(p.year));

  const assumptions: string[] = [
    `Ownership duration: ${roundTo(durationYears, 1)} year${durationYears === 1 ? '' : 's'} (${totalMonths} months).`,
    `Depreciation model: ${dep.model.replace('_', ' ')}. Resale value (${roundCurrency(estimatedResaleValue)}) is deducted once from gross spend.`,
    inflationEnabled
      ? `Recurring costs escalate at ${dep.annualInflationRate}% annual inflation.`
      : 'Nominal projection (0% inflation adjustment on recurring expenses).',
  ];
  if (elecActive) {
    assumptions.push(
      `Electricity calculated at ${re.electricity.wattageWatts}W × ${re.electricity.dailyUsageHours}h/day × ${roundTo(elecDaysPerYear, 0)} days/year at ₹${re.electricity.pricePerKwh}/kWh.`
    );
  }
  if (financingActive && loanPrincipal > 0) {
    assumptions.push(
      `Financing separates principal (already in purchase price) from interest (${roundCurrency(snap.interest)} accrued within ownership window).`
    );
  }

  const warnings: string[] = [];
  if (totalExpectedUses === 0) {
    warnings.push('Expected usage is zero — cost per use is unavailable until usage is specified.');
  }
  if (price === 0) {
    warnings.push('Purchase price is ₹0 — ratio metrics against purchase price are omitted.');
  }
  if (financingActive && (fin?.loanDurationMonths ?? 0) > totalMonths) {
    warnings.push(
      `Loan term (${fin?.loanDurationMonths} mo) exceeds ownership duration (${totalMonths} mo). Total interest shown covers only the first ${totalMonths} months.`
    );
  }

  return {
    ownershipDurationYears: durationYears,
    totalMonths,
    totalDays,
    totalExpectedUses,
    totalExpectedHours,
    breakdown: {
      purchasePrice: roundCurrency(price),
      financingInterest: roundCurrency(snap.interest),
      financingProcessingFee: roundCurrency(processingFee),
      electricity: roundCurrency(snap.elec),
      maintenance: roundCurrency(snap.maint),
      repairs: roundCurrency(snap.repair),
      accessories: roundCurrency(snap.acc),
      consumables: roundCurrency(snap.consum),
      insurance: roundCurrency(snap.ins),
      otherRecurring: roundCurrency(snap.other),
      grossTotalSpend: roundCurrency(grossTotalSpend),
      estimatedResaleValue: roundCurrency(estimatedResaleValue),
      depreciationLoss: roundCurrency(depreciationLoss),
      totalOwnershipCost: roundCurrency(totalOwnershipCost),
    },
    averageMonthlyCost: roundCurrency(averageMonthlyCost),
    costPerDay: roundCurrency(costPerDay),
    costPerHour,
    costPerUse,
    hiddenCostRatio: price > 0 ? roundTo((runningCostTotal / price) * 100, 1) : 0,
    runningCostTotal: roundCurrency(runningCostTotal),
    runningCostShareOfTco:
      totalOwnershipCost > 0 ? roundTo((runningCostTotal / totalOwnershipCost) * 100, 1) : 0,
    monthlyEmi: loan.monthlyEmi,
    loanPrincipal: loan.principal,
    inflationAdjusted: inflationEnabled,
    projections,
    yearlySeries,
    assumptions,
    warnings,
  };
}
