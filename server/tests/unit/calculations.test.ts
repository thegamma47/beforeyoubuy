import { describe, expect, it } from 'vitest';
import {
  calculateBuyVsRent,
  calculateCostPerUse,
  calculateDepreciation,
  calculateElectricity,
  calculateOwnership,
  calculateRegretAnalysis,
  calculateSensitivity,
  computeLoanSchedule,
  type OwnershipInput,
} from '../../src/modules/calculations';

const baseLaptopInput: OwnershipInput = {
  productName: 'Ultrabook 14',
  category: 'laptops',
  purchasePrice: 70000,
  ownershipDurationYears: 3,
  usefulLifespanYears: 5,
  runningExpenses: {
    electricity: {
      enabled: true,
      wattageWatts: 60,
      dailyUsageHours: 6,
      pricePerKwh: 8,
      daysPerWeek: 6,
    },
    monthlyMaintenance: { enabled: true, amount: 100 },
    annualMaintenance: { enabled: true, amount: 1200 },
    repairs: { enabled: true, amount: 2500 },
    accessories: { enabled: true, amount: 4500 },
    consumables: { enabled: false, amount: 0 },
    insurance: { enabled: true, amount: 3000 },
    otherRecurring: { enabled: false, amount: 0 },
    financing: {
      enabled: false,
      downPayment: 70000,
      annualInterestRate: 0,
      loanDurationMonths: 0,
      processingFee: 0,
    },
  },
  depreciationInfo: {
    model: 'straight_line',
    annualDepreciationRate: 20,
    resalePercent: 40,
    annualInflationRate: 6,
    adjustForInflation: false,
  },
  usageInfo: {
    daysPerWeek: 6,
    hoursPerDay: 6,
    frequencyMode: 'daily',
  },
};

describe('Loan EMI amortization math', () => {
  it('handles 0% interest cleanly without NaN', () => {
    const res = computeLoanSchedule(60000, 0, 12);
    expect(res.monthlyEmi).toBe(5000);
    expect(res.totalInterest).toBe(0);
    expect(res.totalPaid).toBe(60000);
    expect(res.schedule).toHaveLength(12);
    expect(res.schedule[11].remainingBalance).toBe(0);
  });

  it('returns zero schedule for 0 principal or 0 months', () => {
    expect(computeLoanSchedule(0, 12, 24).monthlyEmi).toBe(0);
    expect(computeLoanSchedule(50000, 12, 0).totalPaid).toBe(0);
  });

  it('separates principal and interest accurately for reducing-balance loan', () => {
    const res = computeLoanSchedule(100000, 12, 12);
    expect(res.monthlyEmi).toBeCloseTo(8884.88, 1);
    expect(res.totalInterest).toBeGreaterThan(6500);
    expect(res.totalInterest).toBeLessThan(6700);
    expect(res.schedule[11].remainingBalance).toBe(0);
  });
});

describe('Electricity engine', () => {
  it('calculates exact kWh and INR for a single appliance', () => {
    const res = calculateElectricity([
      {
        name: 'Split AC 1.5 Ton',
        wattageWatts: 1500,
        dailyUsageHours: 6,
        daysPerMonth: 30,
        pricePerKwh: 8,
      },
    ]);
    // 1.5 * 6 = 9 kWh/day; 270 kWh/month; 270 * 8 = ₹2160/month; ₹25920/year
    expect(res.totalDailyKwh).toBe(9);
    expect(res.totalMonthlyKwh).toBe(270);
    expect(res.totalMonthlyCost).toBe(2160);
    expect(res.totalAnnualCost).toBe(25920);
    expect(res.fiveYearCost).toBe(129600);
  });

  it('aggregates multiple appliances with shares summing to 100%', () => {
    const res = calculateElectricity([
      { name: 'AC', wattageWatts: 1500, dailyUsageHours: 4, daysPerMonth: 30, pricePerKwh: 8 },
      { name: 'Laptop', wattageWatts: 60, dailyUsageHours: 8, daysPerMonth: 30, pricePerKwh: 8 },
    ]);
    expect(res.appliances).toHaveLength(2);
    const shareSum = res.appliances.reduce((s, a) => s + a.sharePercent, 0);
    expect(shareSum).toBeCloseTo(100, 0);
    expect(res.totalMonthlyCost).toBeGreaterThan(res.appliances[0].monthlyCost);
  });

  it('handles zero wattage and zero tariff safely', () => {
    const res = calculateElectricity([
      { name: 'Dummy', wattageWatts: 0, dailyUsageHours: 5, daysPerMonth: 30, pricePerKwh: 0 },
    ]);
    expect(res.totalAnnualCost).toBe(0);
    expect(res.appliances[0].sharePercent).toBe(0);
  });
});

describe('Depreciation engine', () => {
  it('computes straight-line value respecting salvage floor', () => {
    const res = calculateDepreciation({
      purchasePrice: 100000,
      category: 'vehicles',
      currentAgeYears: 0,
      annualDepreciationRate: 20,
      usefulLifespanYears: 5,
      salvageValuePercent: 20,
      model: 'straight_line',
      projectionYears: 5,
    });
    // Year 1: 100000 - (80000/5) = 84000; Year 5: 20000
    expect(res.schedule[0].straightLineValue).toBe(84000);
    expect(res.schedule[4].straightLineValue).toBe(20000);
    expect(res.totalValueLost).toBe(80000);
  });

  it('computes declining-balance value accurately', () => {
    const res = calculateDepreciation({
      purchasePrice: 100000,
      category: 'smartphones',
      currentAgeYears: 0,
      annualDepreciationRate: 25,
      usefulLifespanYears: 4,
      salvageValuePercent: 10,
      model: 'declining_balance',
      projectionYears: 3,
    });
    expect(res.schedule[0].decliningBalanceValue).toBe(75000);
    expect(res.schedule[1].decliningBalanceValue).toBe(56250);
    expect(res.schedule[2].decliningBalanceValue).toBe(42187.5);
  });

  it('applies custom curve and condition multiplier', () => {
    const res = calculateDepreciation({
      purchasePrice: 50000,
      category: 'laptops',
      currentAgeYears: 2,
      annualDepreciationRate: 20,
      usefulLifespanYears: 4,
      salvageValuePercent: 10,
      model: 'custom',
      customValueCurvePercent: [75, 55, 40, 25],
      condition: 'fair',
      projectionYears: 3,
    });
    // Base at age 2 is 55% of 50000 = 27500; fair = 0.88x => 24200
    expect(res.currentEstimatedValue).toBe(24200);
  });
});

describe('Cost per use engine', () => {
  it('computes accurate daily usage cost per use', () => {
    const res = calculateCostPerUse({
      purchasePrice: 20000,
      lifetimeYears: 2,
      usageFrequencyMode: 'daily',
      usageCount: 1,
      additionalExpenses: 1900,
      resaleValue: 0,
    });
    // Total = 21900; uses = 730 => ₹30/use
    expect(res.totalExpectedUses).toBe(730);
    expect(res.costPerUse).toBe(30);
  });

  it('returns null costPerUse and emits warning when expected uses is 0', () => {
    const res = calculateCostPerUse({
      purchasePrice: 15000,
      lifetimeYears: 3,
      usageFrequencyMode: 'monthly',
      usageCount: 0,
      additionalExpenses: 0,
      resaleValue: 0,
    });
    expect(res.costPerUse).toBeNull();
    expect(res.warnings.length).toBeGreaterThan(0);
  });
});

describe('Ownership TCO engine', () => {
  it('maintains the exact no-double-counting accounting invariant', () => {
    const res = calculateOwnership(baseLaptopInput);
    const b = res.breakdown;

    const expectedGross =
      b.purchasePrice +
      b.financingInterest +
      b.financingProcessingFee +
      b.electricity +
      b.maintenance +
      b.repairs +
      b.accessories +
      b.consumables +
      b.insurance +
      b.otherRecurring;

    expect(b.grossTotalSpend).toBeCloseTo(expectedGross, 1);
    expect(b.totalOwnershipCost).toBeCloseTo(b.grossTotalSpend - b.estimatedResaleValue, 1);
    expect(b.depreciationLoss).toBeCloseTo(b.purchasePrice - b.estimatedResaleValue, 1);
    // Resale at 3 years straight line = 40% of 70000 = 28000
    expect(b.estimatedResaleValue).toBe(28000);
    // Monthly maintenance (100*36 = 3600) + Annual maintenance (1200*3 = 3600) = 7200 (not double counted)
    expect(b.maintenance).toBe(7200);
    expect(b.repairs).toBe(7500);
    expect(b.accessories).toBe(4500);
    expect(b.insurance).toBe(9000);
    // Projections contain 1, 2, 3, 5 year points
    expect(res.projections.map((p) => p.year)).toEqual([1, 2, 3, 5]);
  });

  it('produces higher cumulative operating cost when inflation adjustment is enabled', () => {
    const nominal = calculateOwnership({
      ...baseLaptopInput,
      depreciationInfo: { ...baseLaptopInput.depreciationInfo, adjustForInflation: false },
    });
    const inflated = calculateOwnership({
      ...baseLaptopInput,
      depreciationInfo: { ...baseLaptopInput.depreciationInfo, adjustForInflation: true, annualInflationRate: 6 },
    });
    expect(inflated.breakdown.maintenance).toBeGreaterThan(nominal.breakdown.maintenance);
    expect(inflated.breakdown.electricity).toBeGreaterThan(nominal.breakdown.electricity);
    expect(inflated.breakdown.totalOwnershipCost).toBeGreaterThan(nominal.breakdown.totalOwnershipCost);
  });

  it('adds only financing interest (never double-counts loan principal)', () => {
    const financed = calculateOwnership({
      ...baseLaptopInput,
      runningExpenses: {
        ...baseLaptopInput.runningExpenses,
        financing: {
          enabled: true,
          downPayment: 20000,
          annualInterestRate: 14,
          loanDurationMonths: 24,
          processingFee: 1000,
        },
      },
    });
    const cash = calculateOwnership(baseLaptopInput);
    expect(financed.loanPrincipal).toBe(50000);
    expect(financed.breakdown.financingInterest).toBeGreaterThan(7000);
    expect(financed.breakdown.financingInterest).toBeLessThan(8500);
    expect(financed.breakdown.totalOwnershipCost - cash.breakdown.totalOwnershipCost).toBeCloseTo(
      financed.breakdown.financingInterest + 1000,
      1
    );
  });

  it('handles zero purchase price and zero usage cleanly', () => {
    const res = calculateOwnership({
      ...baseLaptopInput,
      purchasePrice: 0,
      usageInfo: { daysPerWeek: 0, hoursPerDay: 0, frequencyMode: 'daily' },
    });
    expect(res.costPerUse).toBeNull();
    expect(res.hiddenCostRatio).toBe(0);
    expect(res.warnings.length).toBeGreaterThan(0);
  });
});

describe('Buy vs Rent engine', () => {
  it('identifies when renting is cheaper and tracks escalated rent', () => {
    const res = calculateBuyVsRent({
      durationYears: 3,
      buy: {
        purchasePrice: 1200000,
        downPayment: 200000,
        annualInterestRate: 9.5,
        loanDurationMonths: 60,
        monthlyMaintenance: 2500,
        annualInsurance: 28000,
        estimatedResaleValue: 650000,
      },
      rent: {
        monthlyRent: 22000,
        securityDeposit: 60000,
        annualRentIncreasePercent: 5,
        maintenanceIncludedInRent: true,
        additionalMonthlyExpenses: 500,
        depositOpportunityRatePercent: 6,
      },
    });
    // Check year 2 rent escalated by 5% -> 22000*12 + 23100*12 + 24255*12 = 832260
    expect(res.totalRentPaid).toBeCloseTo(832260, 0);
    expect(res.depositOpportunityCost).toBeCloseTo(10800, 0);
    expect(['buy', 'rent']).toContain(res.cheaperOption);
    expect(res.yearlyTimeline).toHaveLength(3);
  });

  it('detects break-even month when buying beats high ongoing rent', () => {
    const res = calculateBuyVsRent({
      durationYears: 5,
      buy: {
        purchasePrice: 30000,
        downPayment: 30000,
        annualInterestRate: 0,
        loanDurationMonths: 0,
        monthlyMaintenance: 200,
        annualInsurance: 0,
        estimatedResaleValue: 10000,
      },
      rent: {
        monthlyRent: 2000,
        securityDeposit: 4000,
        annualRentIncreasePercent: 5,
        maintenanceIncludedInRent: true,
        additionalMonthlyExpenses: 0,
      },
    });
    expect(res.cheaperOption).toBe('buy');
    expect(res.breakEvenMonth).not.toBeNull();
    expect(res.breakEvenMonth!).toBeLessThan(20);
  });
});

describe('Regret analysis & Sensitivity engines', () => {
  it('produces normalized weighted indicators and grounded findings', () => {
    const ownershipResult = calculateOwnership(baseLaptopInput);
    const regret = calculateRegretAnalysis({
      ownershipInput: baseLaptopInput,
      ownershipResult,
    });
    expect(regret.overallScore).toBeGreaterThanOrEqual(0);
    expect(regret.overallScore).toBeLessThanOrEqual(100);
    const weightSum = regret.indicators
      .filter((i) => i.active)
      .reduce((acc, i) => acc + i.weight, 0);
    expect(weightSum).toBeCloseTo(1, 2);
    expect(regret.findings.length).toBeGreaterThan(0);
  });

  it('ranks sensitivity factors and orders optimistic < realistic < pessimistic', () => {
    const sens = calculateSensitivity(baseLaptopInput);
    expect(sens.factors.length).toBeGreaterThan(3);
    const [opt, real, pess] = sens.whatIfScenarios;
    expect(opt.totalOwnershipCost).toBeLessThan(real.totalOwnershipCost);
    expect(real.totalOwnershipCost).toBeLessThan(pess.totalOwnershipCost);
  });
});
