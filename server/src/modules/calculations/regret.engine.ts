/**
 * Purchase Regret / Financial Risk Analysis Engine
 *
 * Produces a transparent 0–100 financial risk score derived strictly from
 * measurable indicators calculated from user inputs. Never pretends to
 * predict emotions or label an expensive purchase as "bad" solely for price.
 */

import { clamp, roundTo } from './math.js';
import type { RegretAnalysisInput, RegretIndicator, RegretAnalysisResult, RiskLevel } from './types.js';

function levelFromScore(score: number): RiskLevel {
  if (score < 30) return 'low';
  if (score < 55) return 'moderate';
  if (score < 75) return 'elevated';
  return 'high';
}

export function calculateRegretAnalysis(input: RegretAnalysisInput): RegretAnalysisResult {
  const { ownershipInput, ownershipResult, buyVsRentComparison, monthlyIncome } = input;
  const { breakdown, ownershipDurationYears, averageMonthlyCost, costPerUse, totalExpectedUses } =
    ownershipResult;
  const price = breakdown.purchasePrice;
  const missingAssumptions: string[] = [];

  if (!ownershipInput.runningExpenses.electricity.enabled) {
    missingAssumptions.push('Electricity consumption is disabled (skip if non-electric product).');
  }
  if (!ownershipInput.runningExpenses.repairs.enabled) {
    missingAssumptions.push('Expected annual repairs are not included.');
  }
  if (totalExpectedUses === 0) {
    missingAssumptions.push('Expected usage count is zero.');
  }
  if (!monthlyIncome) {
    missingAssumptions.push('Monthly income not supplied (affordability ratio uses absolute running cost share).');
  }

  // 1. High ownership cost burden (running costs relative to purchase price)
  const hiddenRatioPct = price > 0 ? (ownershipResult.runningCostTotal / price) * 100 : 0;
  let ownershipBurdenScore = clamp((hiddenRatioPct / 65) * 100, 0, 100);
  let ownershipBurdenMetric = `${roundTo(hiddenRatioPct, 1)}% above price`;
  let ownershipBurdenFormula = '(Running Costs / Purchase Price) × 100';
  let ownershipBurdenExplain =
    hiddenRatioPct >= 30
      ? `Running and financing costs add ${roundTo(hiddenRatioPct, 1)}% on top of the sticker price over ${ownershipDurationYears} year${ownershipDurationYears === 1 ? '' : 's'}.`
      : `Ongoing ownership expenses add a relatively modest ${roundTo(hiddenRatioPct, 1)}% to the sticker price.`;

  if (monthlyIncome && monthlyIncome > 0) {
    const incomeSharePct = (averageMonthlyCost / monthlyIncome) * 100;
    ownershipBurdenScore = clamp(
      ownershipBurdenScore * 0.55 + clamp((incomeSharePct / 25) * 100, 0, 100) * 0.45,
      0,
      100
    );
    ownershipBurdenMetric = `${roundTo(incomeSharePct, 1)}% of monthly income`;
    ownershipBurdenFormula = '0.55×RunningRatioScore + 0.45×(MonthlyTCO / Income)';
    ownershipBurdenExplain += ` Average monthly cost consumes ${roundTo(incomeSharePct, 1)}% of your stated monthly income.`;
  }

  // 2. Depreciation risk
  const depPct = price > 0 ? (breakdown.depreciationLoss / price) * 100 : 0;
  const annualizedDepPct = ownershipDurationYears > 0 ? depPct / ownershipDurationYears : 0;
  const depScore = clamp((depPct / 80) * 80 + (annualizedDepPct / 30) * 20, 0, 100);

  // 3. Maintenance + repairs risk
  const maintAndRepairs = breakdown.maintenance + breakdown.repairs;
  const maintRatioPct = price > 0 ? (maintAndRepairs / price) * 100 : 0;
  const maintScore = clamp((maintRatioPct / 30) * 100, 0, 100);

  // 4. Low usage frequency risk
  const usesPerYear = ownershipDurationYears > 0 ? totalExpectedUses / ownershipDurationYears : 0;
  const usageActive = totalExpectedUses > 0;
  let usageScore = 50;
  if (usageActive) {
    if (usesPerYear >= 250) usageScore = 10;
    else if (usesPerYear >= 150) usageScore = 25;
    else if (usesPerYear >= 75) usageScore = 45;
    else if (usesPerYear >= 30) usageScore = 68;
    else if (usesPerYear >= 12) usageScore = 82;
    else usageScore = 95;
  }

  // 5. Cost per use risk (relative to sticker price percentage per use — avoids penalizing expensive items unfairly)
  const cpuPctOfPrice =
    costPerUse !== null && price > 0 ? (costPerUse / price) * 100 : 0;
  const cpuScore =
    costPerUse === null
      ? 50
      : clamp((cpuPctOfPrice / 4) * 100, 5, 100);

  // 6. Electricity consumption risk
  const elecActive = ownershipInput.runningExpenses.electricity.enabled && breakdown.electricity > 0;
  const elecPctOfPrice = price > 0 ? (breakdown.electricity / price) * 100 : 0;
  const elecScore = elecActive ? clamp((elecPctOfPrice / 40) * 100, 0, 100) : 0;

  // 7. Financing burden risk
  const finActive = Boolean(ownershipInput.runningExpenses.financing?.enabled && ownershipResult.loanPrincipal > 0);
  const interestPctOfPrice = price > 0 ? (breakdown.financingInterest / price) * 100 : 0;
  const finScore = finActive ? clamp((interestPctOfPrice / 25) * 100, 0, 100) : 0;

  // 8. Buy vs rent economics
  const bvrActive = Boolean(buyVsRentComparison);
  let bvrScore = 0;
  let bvrMetric = 'Not compared';
  let bvrExplain = 'Run a Buy vs Rent comparison to include alternative-option economics.';
  if (buyVsRentComparison) {
    if (buyVsRentComparison.cheaperOption === 'rent') {
      const ratio = price > 0 ? (buyVsRentComparison.savingsAmount / price) * 100 : 25;
      bvrScore = clamp(45 + ratio * 1.5, 45, 100);
      bvrMetric = `Rent saves ₹${Math.round(buyVsRentComparison.savingsAmount).toLocaleString('en-IN')}`;
      bvrExplain = `Renting may be ₹${Math.round(buyVsRentComparison.savingsAmount).toLocaleString('en-IN')} cheaper over ${buyVsRentComparison.durationYears} year${buyVsRentComparison.durationYears === 1 ? '' : 's'} under your current assumptions.`;
    } else if (buyVsRentComparison.cheaperOption === 'buy') {
      bvrScore = 15;
      bvrMetric = `Buy saves ₹${Math.round(buyVsRentComparison.savingsAmount).toLocaleString('en-IN')}`;
      bvrExplain = `Buying beats renting by ₹${Math.round(buyVsRentComparison.savingsAmount).toLocaleString('en-IN')} over ${buyVsRentComparison.durationYears} year${buyVsRentComparison.durationYears === 1 ? '' : 's'} under your current assumptions.`;
    } else {
      bvrScore = 35;
      bvrMetric = 'Cost neutral';
      bvrExplain = 'Buying and renting are effectively cost-neutral under your assumptions.';
    }
  }

  const rawIndicators: Omit<RegretIndicator, 'weight' | 'contribution'>[] = [
    {
      key: 'ownership_burden',
      label: 'Hidden ownership cost burden',
      score: Math.round(ownershipBurdenScore),
      status: levelFromScore(ownershipBurdenScore),
      metricValue: ownershipBurdenMetric,
      formula: ownershipBurdenFormula,
      explanation: ownershipBurdenExplain,
      active: price > 0,
    },
    {
      key: 'depreciation',
      label: 'Depreciation loss',
      score: Math.round(depScore),
      status: levelFromScore(depScore),
      metricValue: `${roundTo(depPct, 1)}% value lost`,
      formula: '(Purchase Price − Resale Value) / Purchase Price × 100',
      explanation: `This item is projected to lose approximately ${roundTo(depPct, 1)}% (₹${Math.round(breakdown.depreciationLoss).toLocaleString('en-IN')}) of its value over ${ownershipDurationYears} year${ownershipDurationYears === 1 ? '' : 's'}.`,
      active: price > 0,
    },
    {
      key: 'maintenance',
      label: 'Maintenance & repair load',
      score: Math.round(maintScore),
      status: levelFromScore(maintScore),
      metricValue: `${roundTo(maintRatioPct, 1)}% of price`,
      formula: '(Maintenance + Repairs) / Purchase Price × 100',
      explanation: `Estimated maintenance and repairs equal ${roundTo(maintRatioPct, 1)}% (₹${Math.round(maintAndRepairs).toLocaleString('en-IN')}) of the initial purchase price.`,
      active: maintAndRepairs > 0,
    },
    {
      key: 'usage_frequency',
      label: 'Usage frequency',
      score: Math.round(usageScore),
      status: levelFromScore(usageScore),
      metricValue: usageActive ? `${Math.round(usesPerYear)} uses/yr` : 'Not set',
      formula: 'Total Expected Uses / Ownership Duration (years)',
      explanation: usageActive
        ? `At roughly ${Math.round(usesPerYear)} uses per year (${Math.round(usesPerYear / 12)}/month), utilization risk is ${levelFromScore(usageScore)}.`
        : 'Expected usage was not entered; provide realistic usage days to sharpen this indicator.',
      active: usageActive,
    },
    {
      key: 'cost_per_use',
      label: 'Cost per use efficiency',
      score: Math.round(cpuScore),
      status: levelFromScore(cpuScore),
      metricValue: costPerUse !== null ? `₹${costPerUse.toLocaleString('en-IN')}/use` : 'N/A',
      formula: '(Net TCO / Total Uses) ÷ Purchase Price × 100',
      explanation:
        costPerUse !== null
          ? `Each use consumes ${roundTo(cpuPctOfPrice, 2)}% of the sticker price (₹${costPerUse.toLocaleString('en-IN')} per use).`
          : 'Cost per use could not be scored because expected uses is zero.',
      active: costPerUse !== null && price > 0,
    },
    {
      key: 'electricity',
      label: 'Electricity impact',
      score: Math.round(elecScore),
      status: levelFromScore(elecScore),
      metricValue: elecActive ? `${roundTo(elecPctOfPrice, 1)}% of price` : 'Disabled',
      formula: 'Cumulative Electricity Cost / Purchase Price × 100',
      explanation: elecActive
        ? `Power consumption adds ₹${Math.round(breakdown.electricity).toLocaleString('en-IN')} (${roundTo(elecPctOfPrice, 1)}% of price) over ownership.`
        : 'Electricity expense is turned off for this simulation.',
      active: elecActive,
    },
    {
      key: 'financing_burden',
      label: 'Financing interest cost',
      score: Math.round(finScore),
      status: levelFromScore(finScore),
      metricValue: finActive ? `${roundTo(interestPctOfPrice, 1)}% interest` : 'Cash purchase',
      formula: 'Interest Paid in Window / Purchase Price × 100',
      explanation: finActive
        ? `Loan interest adds ₹${Math.round(breakdown.financingInterest).toLocaleString('en-IN')} (${roundTo(interestPctOfPrice, 1)}% of the purchase price).`
        : 'Purchased without financing — zero interest burden.',
      active: finActive,
    },
    {
      key: 'buy_vs_rent',
      label: 'Buy vs Rent economics',
      score: Math.round(bvrScore),
      status: levelFromScore(bvrScore),
      metricValue: bvrMetric,
      formula: 'Resale-Adjusted Buy Cost − Renting Cost',
      explanation: bvrExplain,
      active: bvrActive,
    },
  ];

  // Base target weights (re-normalized across active indicators only)
  const baseWeights: Record<RegretIndicator['key'], number> = {
    ownership_burden: 0.2,
    depreciation: 0.18,
    maintenance: 0.14,
    usage_frequency: 0.14,
    cost_per_use: 0.12,
    electricity: 0.08,
    financing_burden: 0.07,
    buy_vs_rent: 0.07,
  };

  const activeWeightSum = rawIndicators
    .filter((i) => i.active)
    .reduce((acc, i) => acc + baseWeights[i.key], 0);

  const indicators: RegretIndicator[] = rawIndicators.map((ind) => {
    const weight = ind.active && activeWeightSum > 0 ? baseWeights[ind.key] / activeWeightSum : 0;
    const contribution = ind.score * weight;
    return {
      ...ind,
      weight: roundTo(weight, 3),
      contribution: roundTo(contribution, 1),
    };
  });

  const overallScore = Math.round(
    clamp(
      indicators.reduce((acc, i) => acc + i.contribution, 0),
      0,
      100
    )
  );
  const riskLevel = levelFromScore(overallScore);

  const findings: string[] = [];
  if (maintRatioPct >= 10) {
    findings.push(
      `Your estimated maintenance and repairs represent ${roundTo(maintRatioPct, 1)}% of the original purchase price.`
    );
  }
  if (depPct >= 25) {
    findings.push(
      `This product may lose approximately ${roundTo(depPct, 1)}% of its estimated value over ${ownershipDurationYears} year${ownershipDurationYears === 1 ? '' : 's'}.`
    );
  }
  if (usageActive && usesPerYear < 60) {
    findings.push(
      `Cost per use is elevated due to relatively low expected usage (${Math.round(usesPerYear)} uses per year).`
    );
  }
  if (elecActive && elecPctOfPrice >= 15) {
    findings.push(
      `Electricity expenses alone account for ${roundTo(elecPctOfPrice, 1)}% of the purchase price over ${ownershipDurationYears} year${ownershipDurationYears === 1 ? '' : 's'}.`
    );
  }
  if (finActive && interestPctOfPrice >= 8) {
    findings.push(
      `Financing interest adds ₹${Math.round(breakdown.financingInterest).toLocaleString('en-IN')} (${roundTo(interestPctOfPrice, 1)}% of sticker price) inside your ownership horizon.`
    );
  }
  if (buyVsRentComparison?.cheaperOption === 'rent') {
    findings.push(
      `Renting may cost ₹${Math.round(buyVsRentComparison.savingsAmount).toLocaleString('en-IN')} less over ${buyVsRentComparison.durationYears} years under your current assumptions.`
    );
  }
  if (findings.length === 0) {
    findings.push(
      'No major cost-structure red flags surfaced under your current assumptions. Verify resale and maintenance inputs before buying.'
    );
  }

  const headline =
    riskLevel === 'low'
      ? 'Low financial risk under current assumptions'
      : riskLevel === 'moderate'
        ? 'Moderate ownership risk — review key cost drivers'
        : riskLevel === 'elevated'
          ? 'Elevated cost burden — consider alternatives or renting'
          : 'High financial risk relative to expected utilization';

  const activeCount = indicators.filter((i) => i.active).length;
  const dataCompletenessPercent = Math.round((activeCount / indicators.length) * 100);

  return {
    overallScore,
    riskLevel,
    headline,
    indicators,
    findings,
    dataCompletenessPercent,
    missingAssumptions,
    methodologyNote:
      'Risk score is a weighted average (0–100) of active financial ratios. Weights are automatically normalized across enabled indicators. It measures cost efficiency and assumption risk, not emotional regret or product quality.',
  };
}
