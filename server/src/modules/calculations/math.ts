/**
 * Shared deterministic math utilities for BeforeYouBuy calculation engines.
 */

export function finiteOrZero(value: number | undefined | null): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return 0;
  }
  return value;
}

export function nonNegative(value: number | undefined | null): number {
  return Math.max(0, finiteOrZero(value));
}

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

/** Round to 2 decimal places using standard half-away-from-zero behavior */
export function roundCurrency(value: number): number {
  if (!Number.isFinite(value)) return 0;
  const factor = 100;
  return Math.round((value + Number.EPSILON * Math.sign(value)) * factor) / factor;
}

export function roundTo(value: number, decimals = 2): number {
  if (!Number.isFinite(value)) return 0;
  const factor = Math.pow(10, decimals);
  return Math.round((value + Number.EPSILON * Math.sign(value)) * factor) / factor;
}

/** Exact physical days/year from days/week, capped at 365 */
export function daysPerYearFromWeek(daysPerWeek: number): number {
  const safeDays = clamp(daysPerWeek, 0, 7);
  return Math.min(365, safeDays * 52);
}

export interface LoanMonthEntry {
  month: number;
  payment: number;
  principalPaid: number;
  interestPaid: number;
  remainingBalance: number;
}

export interface LoanScheduleSummary {
  principal: number;
  monthlyEmi: number;
  totalInterest: number;
  totalPaid: number;
  schedule: LoanMonthEntry[];
}

/**
 * Standard reducing-balance EMI amortization schedule.
 * Correctly handles 0% interest and 0 loan amount without division by zero.
 */
export function computeLoanSchedule(
  principalInput: number,
  annualInterestRatePercent: number,
  durationMonthsInput: number
): LoanScheduleSummary {
  const principal = nonNegative(principalInput);
  const months = Math.floor(nonNegative(durationMonthsInput));
  const annualRate = nonNegative(annualInterestRatePercent);

  if (principal <= 0 || months <= 0) {
    return {
      principal: 0,
      monthlyEmi: 0,
      totalInterest: 0,
      totalPaid: 0,
      schedule: [],
    };
  }

  const monthlyRate = annualRate / 100 / 12;
  const monthlyEmi =
    monthlyRate === 0
      ? principal / months
      : (principal * monthlyRate * Math.pow(1 + monthlyRate, months)) /
        (Math.pow(1 + monthlyRate, months) - 1);

  let balance = principal;
  let totalInterest = 0;
  const schedule: LoanMonthEntry[] = [];

  for (let m = 1; m <= months; m++) {
    const interestPaid = monthlyRate === 0 ? 0 : balance * monthlyRate;
    const isFinal = m === months;
    const principalPaid = isFinal ? balance : Math.min(balance, monthlyEmi - interestPaid);
    const payment = principalPaid + interestPaid;
    balance = Math.max(0, balance - principalPaid);
    totalInterest += interestPaid;

    schedule.push({
      month: m,
      payment: roundCurrency(payment),
      principalPaid: roundCurrency(principalPaid),
      interestPaid: roundCurrency(interestPaid),
      remainingBalance: roundCurrency(balance),
    });
  }

  return {
    principal: roundCurrency(principal),
    monthlyEmi: roundCurrency(monthlyEmi),
    totalInterest: roundCurrency(totalInterest),
    totalPaid: roundCurrency(principal + totalInterest),
    schedule,
  };
}
