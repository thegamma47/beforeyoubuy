/**
 * Buy vs Rent Comparison Engine
 *
 * Buying side:
 *   - Down payment + upfront fees + monthly EMI (or full cash if no loan)
 *   - Maintenance + annual insurance
 *   - Net resale-adjusted cost = Cumulative Cash Out - Estimated Resale Value at month m
 *
 * Renting side:
 *   - Monthly rent escalated year by year: rent(y) = rent(1) * (1 + esc)^(y - 1)
 *   - Additional tenant expenses (and optional maintenance if not included)
 *   - Refundable security deposit is NOT counted as lost cash; instead its
 *     opportunity cost (configurable annual rate, default 6% p.a.) is tracked explicitly.
 */

import { clamp, computeLoanSchedule, nonNegative, roundCurrency, roundTo } from './math.js';
import type { BuyVsRentInput, BuyVsRentResult, BuyVsRentTimelinePoint } from './types.js';

export function calculateBuyVsRent(input: BuyVsRentInput): BuyVsRentResult {
  const durationYears = clamp(input.durationYears || 3, 1, 20);
  const totalMonths = Math.round(durationYears * 12);

  const buyPrice = nonNegative(input.buy.purchasePrice);
  const downPayment = Math.min(buyPrice, nonNegative(input.buy.downPayment));
  const upfrontFees = nonNegative(input.buy.upfrontFees);
  const loanPrincipal = Math.max(0, buyPrice - downPayment);
  const loan = computeLoanSchedule(
    loanPrincipal,
    input.buy.annualInterestRate,
    input.buy.loanDurationMonths
  );
  const buyMonthlyMaint = nonNegative(input.buy.monthlyMaintenance);
  const buyMonthlyInsurance = nonNegative(input.buy.annualInsurance) / 12;
  const endResale = Math.min(buyPrice, nonNegative(input.buy.estimatedResaleValue));

  const baseMonthlyRent = nonNegative(input.rent.monthlyRent);
  const securityDeposit = nonNegative(input.rent.securityDeposit);
  const rentEscalation = clamp(input.rent.annualRentIncreasePercent, 0, 30) / 100;
  const rentAdditionalMonthly =
    nonNegative(input.rent.additionalMonthlyExpenses) +
    (input.rent.maintenanceIncludedInRent ? 0 : buyMonthlyMaint);
  const depositRate = clamp(input.rent.depositOpportunityRatePercent ?? 6, 0, 20) / 100;
  const monthlyDepositOpportunity = (securityDeposit * depositRate) / 12;

  const timeline: BuyVsRentTimelinePoint[] = [];
  const yearlyTimeline: BuyVsRentTimelinePoint[] = [];

  let cumBuyCashOut = downPayment + upfrontFees;
  let cumInterestWithinHorizon = 0;
  let cumRentPaid = 0;
  let cumRentAdditional = 0;
  let cumDepositOpp = 0;
  let breakEvenMonth: number | null = null;

  for (let m = 1; m <= totalMonths; m++) {
    const yearIdx = Math.floor((m - 1) / 12);
    const loanEntry = loan.schedule[m - 1];
    const emiPaid = loanEntry ? loanEntry.payment : 0;
    if (loanEntry) cumInterestWithinHorizon += loanEntry.interestPaid;

    cumBuyCashOut += emiPaid + buyMonthlyMaint + buyMonthlyInsurance;

    // Linear resale interpolation from purchasePrice at m=0 to endResale at m=totalMonths
    const resaleAtMonth = buyPrice - ((buyPrice - endResale) * (m / totalMonths));
    const cumBuyNet = cumBuyCashOut - resaleAtMonth;

    const currentRent = baseMonthlyRent * Math.pow(1 + rentEscalation, yearIdx);
    cumRentPaid += currentRent;
    cumRentAdditional += rentAdditionalMonthly;
    cumDepositOpp += monthlyDepositOpportunity;

    const cumRentTotal = cumRentPaid + cumRentAdditional + cumDepositOpp;
    const diff = cumBuyNet - cumRentTotal;

    if (breakEvenMonth === null && m >= 1 && diff <= 0) {
      breakEvenMonth = m;
    }

    const point: BuyVsRentTimelinePoint = {
      year: roundTo(m / 12, 2),
      month: m,
      cumulativeBuyCashOut: roundCurrency(cumBuyCashOut),
      cumulativeBuyNetCost: roundCurrency(cumBuyNet),
      cumulativeRentCost: roundCurrency(cumRentTotal),
      estimatedResaleValue: roundCurrency(resaleAtMonth),
      differenceBuyMinusRent: roundCurrency(diff),
    };
    timeline.push(point);

    if (m % 12 === 0 || m === totalMonths) {
      yearlyTimeline.push({ ...point, year: roundTo(m / 12, 1) });
    }
  }

  const totalRentingCost = cumRentPaid + cumRentAdditional + cumDepositOpp;
  const resaleAdjustedBuyingCost = cumBuyCashOut - endResale;
  const differenceBuyMinusRent = resaleAdjustedBuyingCost - totalRentingCost;

  let cheaperOption: 'buy' | 'rent' | 'tie' = 'tie';
  if (Math.abs(differenceBuyMinusRent) < 1) {
    cheaperOption = 'tie';
  } else if (differenceBuyMinusRent > 0) {
    cheaperOption = 'rent';
  } else {
    cheaperOption = 'buy';
  }

  const savingsAmount = Math.abs(differenceBuyMinusRent);
  const yearLabel = durationYears === 1 ? '1 year' : `${roundTo(durationYears, 1)} years`;
  const summaryText =
    cheaperOption === 'tie'
      ? `Based on your assumptions, buying and renting have virtually identical estimated cost over ${yearLabel}.`
      : cheaperOption === 'rent'
        ? `Based on your assumptions, renting is estimated to cost ₹${Math.round(savingsAmount).toLocaleString('en-IN')} less over ${yearLabel}.`
        : `Based on your assumptions, buying is estimated to cost ₹${Math.round(savingsAmount).toLocaleString('en-IN')} less over ${yearLabel}.`;

  const keyDrivers: string[] = [];
  if (endResale > 0 && buyPrice > 0) {
    keyDrivers.push(
      `Estimated resale recovery (${roundTo((endResale / buyPrice) * 100, 0)}% of price) offsets buying cost.`
    );
  }
  if (cumInterestWithinHorizon > 0) {
    keyDrivers.push(
      `Loan interest adds ₹${Math.round(cumInterestWithinHorizon).toLocaleString('en-IN')} to buying over ${yearLabel}.`
    );
  }
  if (rentEscalation > 0) {
    keyDrivers.push(
      `Annual rent increase of ${input.rent.annualRentIncreasePercent}% compounds rental cost each year.`
    );
  }
  if (cumDepositOpp > 0) {
    keyDrivers.push(
      `Locked security deposit carries an estimated ₹${Math.round(cumDepositOpp).toLocaleString('en-IN')} opportunity cost at ${input.rent.depositOpportunityRatePercent ?? 6}% p.a.`
    );
  }

  return {
    durationYears,
    loanPrincipal: loan.principal,
    monthlyEmi: loan.monthlyEmi,
    totalLoanInterest: roundCurrency(cumInterestWithinHorizon),
    totalBuyingGrossCost: roundCurrency(cumBuyCashOut),
    resaleAdjustedBuyingCost: roundCurrency(resaleAdjustedBuyingCost),
    averageMonthlyBuyCommitment: roundCurrency(cumBuyCashOut / totalMonths),
    totalRentPaid: roundCurrency(cumRentPaid),
    depositOpportunityCost: roundCurrency(cumDepositOpp),
    totalRentingAdditional: roundCurrency(cumRentAdditional),
    totalRentingCost: roundCurrency(totalRentingCost),
    averageMonthlyRentCommitment: roundCurrency(totalRentingCost / totalMonths),
    differenceBuyMinusRent: roundCurrency(differenceBuyMinusRent),
    cheaperOption,
    savingsAmount: roundCurrency(savingsAmount),
    breakEvenMonth,
    breakEvenYear: breakEvenMonth !== null ? roundTo(breakEvenMonth / 12, 1) : null,
    summaryText,
    timeline,
    yearlyTimeline,
    keyDrivers,
    assumptions: [
      'Security deposit principal is treated as refundable; only its opportunity cost is included in renting cost.',
      'Rent escalates annually on each 12-month anniversary.',
      'Resale value is interpolated linearly from purchase price to estimated end-of-horizon resale value.',
      'This comparison models mathematical cashflows under your inputs, not universal financial advice.',
    ],
  };
}
