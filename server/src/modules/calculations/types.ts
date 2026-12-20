/**
 * Shared pure-TypeScript types for the BeforeYouBuy Calculation Engine.
 * Zero external dependencies so both Express backend and React client share
 * the exact same deterministic financial formulas.
 */

export type ProductCategory =
  | 'smartphones'
  | 'laptops'
  | 'desktops'
  | 'tablets'
  | 'vehicles'
  | 'motorcycles'
  | 'home_appliances'
  | 'furniture'
  | 'electronics'
  | 'fitness_equipment'
  | 'gaming_equipment'
  | 'other';

export type DepreciationModel = 'straight_line' | 'declining_balance' | 'custom';

export type UsageFrequencyMode = 'daily' | 'weekly' | 'monthly' | 'annual' | 'total_lifetime';

export interface ElectricityExpenseConfig {
  enabled: boolean;
  wattageWatts: number;
  dailyUsageHours: number;
  pricePerKwh: number;
  /** Days per week used; clamped to [0, 7] */
  daysPerWeek?: number;
}

export interface RecurringExpenseConfig {
  enabled: boolean;
  amount: number;
}

export interface FinancingConfig {
  enabled: boolean;
  downPayment: number;
  annualInterestRate: number; // % e.g., 12 for 12% p.a.
  loanDurationMonths: number;
  processingFee?: number;
}

export interface RunningExpensesInput {
  electricity: ElectricityExpenseConfig;
  monthlyMaintenance: RecurringExpenseConfig;
  annualMaintenance: RecurringExpenseConfig;
  repairs: RecurringExpenseConfig; // annual expected repair cost
  accessories: RecurringExpenseConfig; // one-time upfront accessory spend
  consumables: RecurringExpenseConfig; // monthly consumables spend
  insurance: RecurringExpenseConfig; // annual insurance cost
  otherRecurring: RecurringExpenseConfig; // monthly miscellaneous recurring
  financing?: FinancingConfig;
}

export interface DepreciationInfoInput {
  model: DepreciationModel;
  /** Annual depreciation % (0–100) for declining_balance or override */
  annualDepreciationRate: number;
  /** Expected resale percentage of purchase price at the end of ownershipDurationYears (0–100) */
  resalePercent: number;
  /** Optional custom year-by-year remaining value % of purchase price (index 0 = end of year 1) */
  customValueCurvePercent?: number[];
  /** Annual inflation assumption % (0–30) applied to future running costs when enabled */
  annualInflationRate: number;
  /** Whether to inflate recurring future cashflows */
  adjustForInflation?: boolean;
}

export interface UsageInfoInput {
  daysPerWeek: number;
  hoursPerDay: number;
  frequencyMode: UsageFrequencyMode;
  expectedUsesPerYear?: number;
  expectedTotalUses?: number;
}

export interface OwnershipInput {
  productName?: string;
  category: ProductCategory;
  purchasePrice: number;
  ownershipDurationYears: number;
  usefulLifespanYears: number;
  runningExpenses: RunningExpensesInput;
  depreciationInfo: DepreciationInfoInput;
  usageInfo: UsageInfoInput;
}

export interface CostBreakdown {
  purchasePrice: number;
  financingInterest: number;
  financingProcessingFee: number;
  electricity: number;
  maintenance: number;
  repairs: number;
  accessories: number;
  consumables: number;
  insurance: number;
  otherRecurring: number;
  grossTotalSpend: number;
  estimatedResaleValue: number;
  /** Reported separately (purchasePrice - estimatedResaleValue). NEVER added to grossTotalSpend. */
  depreciationLoss: number;
  /** Net TCO = grossTotalSpend - estimatedResaleValue */
  totalOwnershipCost: number;
}

export interface TimelinePoint {
  year: number;
  months: number;
  cumulativeGrossCost: number;
  cumulativeNetTco: number;
  annualOperatingCost: number;
  annualTotalCostWithDepreciation: number;
  monthlyAverageCost: number;
  electricityCumulative: number;
  maintenanceCumulative: number;
  repairCumulative: number;
  accessoriesCumulative: number;
  consumablesCumulative: number;
  insuranceCumulative: number;
  otherCumulative: number;
  financingInterestCumulative: number;
  estimatedResaleValue: number;
  depreciationCumulative: number;
  totalUsesCumulative: number;
  costPerUse: number | null;
}

export interface OwnershipResult {
  ownershipDurationYears: number;
  totalMonths: number;
  totalDays: number;
  totalExpectedUses: number;
  totalExpectedHours: number;
  breakdown: CostBreakdown;
  averageMonthlyCost: number;
  costPerDay: number;
  costPerHour: number | null;
  costPerUse: number | null;
  hiddenCostRatio: number; // (totalOwnershipCost - depreciationLoss) / purchasePrice * 100
  runningCostTotal: number;
  runningCostShareOfTco: number;
  monthlyEmi: number;
  loanPrincipal: number;
  inflationAdjusted: boolean;
  /** Exact 1, 2, 3, 5 year projections (and user duration if distinct) */
  projections: TimelinePoint[];
  /** Year-by-year points from Year 1 up to max(5, ceil(ownershipDurationYears)) */
  yearlySeries: TimelinePoint[];
  assumptions: string[];
  warnings: string[];
}

export interface ElectricityApplianceInput {
  id?: string;
  name: string;
  wattageWatts: number;
  dailyUsageHours: number;
  daysPerMonth: number;
  pricePerKwh: number;
  quantity?: number;
}

export interface ElectricityApplianceResult {
  id?: string;
  name: string;
  quantity: number;
  dailyKwh: number;
  monthlyKwh: number;
  annualKwh: number;
  dailyCost: number;
  monthlyCost: number;
  annualCost: number;
  sharePercent: number;
}

export interface ElectricitySummaryResult {
  appliances: ElectricityApplianceResult[];
  totalDailyKwh: number;
  totalMonthlyKwh: number;
  totalAnnualKwh: number;
  totalDailyCost: number;
  totalMonthlyCost: number;
  totalAnnualCost: number;
  fiveYearCost: number;
  assumptions: string[];
}

export type AssetCondition = 'excellent' | 'good' | 'fair' | 'poor';

export interface DepreciationInput {
  purchasePrice: number;
  category: ProductCategory;
  currentAgeYears: number;
  annualDepreciationRate: number; // %
  usefulLifespanYears: number;
  salvageValuePercent: number; // %
  model: DepreciationModel;
  condition?: AssetCondition;
  customValueCurvePercent?: number[];
  projectionYears?: number;
}

export interface DepreciationYearRow {
  year: number;
  straightLineValue: number;
  decliningBalanceValue: number;
  customValue: number | null;
  selectedValue: number;
  annualDepreciation: number;
  cumulativeLoss: number;
  lossPercent: number;
}

export interface DepreciationResult {
  model: DepreciationModel;
  conditionMultiplier: number;
  currentEstimatedValue: number;
  futureEstimatedValue: number;
  projectedAnnualDepreciation: number;
  totalValueLost: number;
  totalValueLostPercent: number;
  estimatedResaleValue: number;
  schedule: DepreciationYearRow[];
  assumptions: string[];
  disclaimer: string;
}

export interface CostPerUseInput {
  productName?: string;
  purchasePrice: number;
  lifetimeYears: number;
  usageFrequencyMode: UsageFrequencyMode;
  usageCount: number;
  additionalExpenses: number;
  resaleValue: number;
}

export interface CostPerUseResult {
  totalOwnershipCost: number;
  totalExpectedUses: number;
  usesPerMonth: number;
  usesPerYear: number;
  costPerUse: number | null;
  costPerMonth: number;
  costPerYear: number;
  costPerDay: number;
  breakEvenUsesAtTarget: {
    targetCostPerUse: number;
    usesNeeded: number;
  }[];
  assumptions: string[];
  warnings: string[];
}

export interface BuyVsRentInput {
  durationYears: number;
  buy: {
    purchasePrice: number;
    downPayment: number;
    annualInterestRate: number;
    loanDurationMonths: number;
    monthlyMaintenance: number;
    annualInsurance: number;
    estimatedResaleValue: number;
    upfrontFees?: number;
  };
  rent: {
    monthlyRent: number;
    securityDeposit: number;
    annualRentIncreasePercent: number;
    maintenanceIncludedInRent: boolean;
    additionalMonthlyExpenses: number;
    /** Annual opportunity cost on locked refundable deposit (e.g., 6% FD rate) */
    depositOpportunityRatePercent?: number;
  };
}

export interface BuyVsRentTimelinePoint {
  year: number;
  month: number;
  cumulativeBuyCashOut: number;
  cumulativeBuyNetCost: number; // cash out minus estimated resale value
  cumulativeRentCost: number;
  estimatedResaleValue: number;
  differenceBuyMinusRent: number;
}

export interface BuyVsRentResult {
  durationYears: number;
  loanPrincipal: number;
  monthlyEmi: number;
  totalLoanInterest: number;
  totalBuyingGrossCost: number;
  resaleAdjustedBuyingCost: number;
  averageMonthlyBuyCommitment: number;
  totalRentPaid: number;
  depositOpportunityCost: number;
  totalRentingAdditional: number;
  totalRentingCost: number;
  averageMonthlyRentCommitment: number;
  /** Positive means renting is cheaper by that amount; negative means buying is cheaper */
  differenceBuyMinusRent: number;
  cheaperOption: 'buy' | 'rent' | 'tie';
  savingsAmount: number;
  /** Month number when cumulative net buying cost <= cumulative renting cost, or null */
  breakEvenMonth: number | null;
  breakEvenYear: number | null;
  summaryText: string;
  timeline: BuyVsRentTimelinePoint[];
  yearlyTimeline: BuyVsRentTimelinePoint[];
  keyDrivers: string[];
  assumptions: string[];
}

export type RiskLevel = 'low' | 'moderate' | 'elevated' | 'high';

export interface RegretIndicator {
  key:
    | 'ownership_burden'
    | 'depreciation'
    | 'maintenance'
    | 'usage_frequency'
    | 'cost_per_use'
    | 'electricity'
    | 'financing_burden'
    | 'buy_vs_rent';
  label: string;
  score: number; // 0 (low risk) to 100 (high risk)
  weight: number; // sums to 1 across active indicators
  contribution: number;
  status: RiskLevel;
  metricValue: string;
  formula: string;
  explanation: string;
  active: boolean;
}

export interface RegretAnalysisInput {
  ownershipInput: OwnershipInput;
  ownershipResult: OwnershipResult;
  buyVsRentComparison?: {
    cheaperOption: 'buy' | 'rent' | 'tie';
    savingsAmount: number;
    durationYears: number;
  };
  /** Optional user monthly income to evaluate affordability without assuming it */
  monthlyIncome?: number;
}

export interface RegretAnalysisResult {
  overallScore: number; // 0–100
  riskLevel: RiskLevel;
  headline: string;
  indicators: RegretIndicator[];
  findings: string[];
  dataCompletenessPercent: number;
  missingAssumptions: string[];
  methodologyNote: string;
}

export interface SensitivityFactor {
  id: string;
  label: string;
  changeLabel: string;
  baseTco: number;
  adjustedTco: number;
  deltaAmount: number;
  deltaPercent: number;
  baseCostPerUse: number | null;
  adjustedCostPerUse: number | null;
}

export interface WhatIfScenarioResult {
  kind: 'optimistic' | 'realistic' | 'pessimistic';
  label: string;
  description: string;
  totalOwnershipCost: number;
  averageMonthlyCost: number;
  estimatedResaleValue: number;
  costPerUse: number | null;
  regretScore: number;
  deltaFromRealistic: number;
}

export interface SensitivityResult {
  baseTco: number;
  factors: SensitivityFactor[];
  whatIfScenarios: WhatIfScenarioResult[];
}
