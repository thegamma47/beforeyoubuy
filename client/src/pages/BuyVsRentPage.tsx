import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
} from 'recharts';
import { calculateBuyVsRent, type BuyVsRentInput } from '@engine/index';
import { Field, Input, Switch } from '@/components/ui/primitives';
import { NoticeBanner, PageHeader, StatCard } from '@/components/common/Shared';
import { formatINR, formatINRCompact } from '@/utils/format';

const PRESETS: { label: string; input: BuyVsRentInput }[] = [
  {
    label: 'Car (₹12L vs ₹22k rent)',
    input: {
      durationYears: 4,
      buy: {
        purchasePrice: 1200000,
        downPayment: 250000,
        annualInterestRate: 9.2,
        loanDurationMonths: 60,
        monthlyMaintenance: 2000,
        annualInsurance: 24000,
        estimatedResaleValue: 620000,
        upfrontFees: 5000,
      },
      rent: {
        monthlyRent: 22000,
        securityDeposit: 50000,
        annualRentIncreasePercent: 5,
        maintenanceIncludedInRent: true,
        additionalMonthlyExpenses: 500,
        depositOpportunityRatePercent: 6,
      },
    },
  },
  {
    label: 'Laptop (₹90k vs ₹3.5k rent)',
    input: {
      durationYears: 3,
      buy: {
        purchasePrice: 90000,
        downPayment: 90000,
        annualInterestRate: 0,
        loanDurationMonths: 0,
        monthlyMaintenance: 150,
        annualInsurance: 3500,
        estimatedResaleValue: 36000,
        upfrontFees: 0,
      },
      rent: {
        monthlyRent: 3500,
        securityDeposit: 6000,
        annualRentIncreasePercent: 0,
        maintenanceIncludedInRent: true,
        additionalMonthlyExpenses: 0,
        depositOpportunityRatePercent: 6,
      },
    },
  },
  {
    label: 'Furniture Set (₹80k vs ₹2.4k rent)',
    input: {
      durationYears: 3,
      buy: {
        purchasePrice: 80000,
        downPayment: 80000,
        annualInterestRate: 0,
        loanDurationMonths: 0,
        monthlyMaintenance: 100,
        annualInsurance: 0,
        estimatedResaleValue: 30000,
        upfrontFees: 2000,
      },
      rent: {
        monthlyRent: 2400,
        securityDeposit: 5000,
        annualRentIncreasePercent: 4,
        maintenanceIncludedInRent: true,
        additionalMonthlyExpenses: 0,
        depositOpportunityRatePercent: 6,
      },
    },
  },
];

export function BuyVsRentPage() {
  const [input, setInput] = useState<BuyVsRentInput>(PRESETS[0].input);
  const result = useMemo(() => calculateBuyVsRent(input), [input]);

  const chartData = result.yearlyTimeline.map((pt) => ({
    label: `Yr ${pt.year}`,
    buyNet: pt.cumulativeBuyNetCost,
    buyGross: pt.cumulativeBuyCashOut,
    rentTotal: pt.cumulativeRentCost,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Buy vs Rent Calculator"
        description="Compare total ownership cashflow (adjusted for resale) against escalated monthly rent and security deposit opportunity cost."
      />

      {/* Preset Chips */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-ink-muted">Examples (editable):</span>
        {PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => setInput(JSON.parse(JSON.stringify(p.input)))}
            className="rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink-secondary hover:text-ink hover:border-line-strong cursor-pointer"
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Verdict Summary Banner */}
      <div className="ledger-card rounded-xl p-5 border-l-4 border-l-accent space-y-2">
        <p className="text-base font-semibold text-ink">{result.summaryText}</p>
        <p className="text-xs text-ink-secondary leading-relaxed">
          This estimate depends strictly on your assumptions below — it is not universal financial
          advice.{' '}
          {result.breakEvenMonth
            ? `Cumulative resale-adjusted buying cost breaks even with renting around month ${result.breakEvenMonth} (${result.breakEvenYear} yrs).`
            : `Buying does not break even with renting within your ${input.durationYears}-year horizon.`}
        </p>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Resale-adjusted buy cost"
          value={formatINR(result.resaleAdjustedBuyingCost)}
          subtext={`Gross cash out: ${formatINR(result.totalBuyingGrossCost)}`}
          tone={result.cheaperOption === 'buy' ? 'positive' : 'default'}
        />
        <StatCard
          label="Total renting cost"
          value={formatINR(result.totalRentingCost)}
          subtext={`Deposit opp. cost: ${formatINR(result.depositOpportunityCost)}`}
          tone={result.cheaperOption === 'rent' ? 'positive' : 'default'}
        />
        <StatCard
          label="Estimated difference"
          value={formatINR(result.savingsAmount)}
          subtext={
            result.cheaperOption === 'tie'
              ? 'Effectively cost-neutral'
              : `In favor of ${result.cheaperOption === 'buy' ? 'buying' : 'renting'}`
          }
          tone="accent"
        />
        <StatCard
          label="Monthly commitment"
          value={formatINR(result.averageMonthlyBuyCommitment)}
          subtext={`Buy vs ${formatINR(result.averageMonthlyRentCommitment)}/mo rent`}
        />
      </div>

      {/* Chart */}
      <div className="ledger-card rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h2 className="text-sm font-semibold text-ink">Cumulative net cost comparison</h2>
            <p className="text-xs text-ink-muted">
              Resale-adjusted buying cost vs total renting cost over {input.durationYears} years.
            </p>
          </div>
          {result.monthlyEmi > 0 && (
            <span className="text-xs text-ink-secondary tabular-nums bg-subtle px-2.5 py-1 rounded-md border border-line">
              Loan EMI: <strong className="text-ink">{formatINR(result.monthlyEmi)}/mo</strong> (Interest:{' '}
              {formatINR(result.totalLoanInterest)})
            </span>
          )}
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: 'var(--chart-axis)', fontSize: 11 }} />
              <YAxis
                tick={{ fill: 'var(--chart-axis)', fontSize: 11 }}
                tickFormatter={(v) => formatINRCompact(Number(v))}
              />
              <Tooltip
                formatter={(v: number) => formatINR(v)}
                contentStyle={{
                  backgroundColor: 'var(--bg-elevated)',
                  border: '1px solid var(--border-default)',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              {result.breakEvenYear !== null && (
                <ReferenceLine
                  x={`Yr ${Math.round(result.breakEvenYear)}`}
                  stroke="var(--chart-5)"
                  strokeDasharray="4 4"
                />
              )}
              <Line
                type="monotone"
                dataKey="buyNet"
                name="Net Buying Cost (after resale)"
                stroke="var(--chart-1)"
                strokeWidth={2.5}
                dot={{ r: 4 }}
              />
              <Line
                type="monotone"
                dataKey="rentTotal"
                name="Total Renting Cost"
                stroke="var(--chart-3)"
                strokeWidth={2.5}
                dot={{ r: 4 }}
              />
              <Line
                type="monotone"
                dataKey="buyGross"
                name="Gross Buy Cash Out"
                stroke="var(--chart-4)"
                strokeDasharray="5 5"
                strokeWidth={1.8}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Input Columns */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="ledger-card rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <h3 className="text-sm font-semibold text-ink">Buying assumptions</h3>
            <div className="flex items-center gap-2">
              <span className="text-xs text-ink-muted">Horizon</span>
              <Input
                type="number"
                min={1}
                max={20}
                className="w-16 h-8 text-xs"
                value={input.durationYears}
                onChange={(e) =>
                  setInput((p) => ({
                    ...p,
                    durationYears: Math.max(1, Math.min(20, Number(e.target.value) || 1)),
                  }))
                }
              />
              <span className="text-xs text-ink-muted">yrs</span>
            </div>
          </div>
          <div className="grid gap-3.5 sm:grid-cols-2">
            <Field label="Purchase price" prefix="₹">
              <Input
                type="number"
                min={0}
                value={input.buy.purchasePrice}
                onChange={(e) =>
                  setInput((p) => ({
                    ...p,
                    buy: { ...p.buy, purchasePrice: Number(e.target.value) || 0 },
                  }))
                }
              />
            </Field>
            <Field label="Down payment" prefix="₹">
              <Input
                type="number"
                min={0}
                value={input.buy.downPayment}
                onChange={(e) =>
                  setInput((p) => ({
                    ...p,
                    buy: { ...p.buy, downPayment: Number(e.target.value) || 0 },
                  }))
                }
              />
            </Field>
            <Field label="Loan interest rate" suffix="% p.a.">
              <Input
                type="number"
                min={0}
                step={0.1}
                value={input.buy.annualInterestRate}
                onChange={(e) =>
                  setInput((p) => ({
                    ...p,
                    buy: { ...p.buy, annualInterestRate: Number(e.target.value) || 0 },
                  }))
                }
              />
            </Field>
            <Field label="Loan duration" suffix="mo">
              <Input
                type="number"
                min={0}
                value={input.buy.loanDurationMonths}
                onChange={(e) =>
                  setInput((p) => ({
                    ...p,
                    buy: { ...p.buy, loanDurationMonths: Number(e.target.value) || 0 },
                  }))
                }
              />
            </Field>
            <Field label="Monthly maintenance" prefix="₹">
              <Input
                type="number"
                min={0}
                value={input.buy.monthlyMaintenance}
                onChange={(e) =>
                  setInput((p) => ({
                    ...p,
                    buy: { ...p.buy, monthlyMaintenance: Number(e.target.value) || 0 },
                  }))
                }
              />
            </Field>
            <Field label="Annual insurance" prefix="₹">
              <Input
                type="number"
                min={0}
                value={input.buy.annualInsurance}
                onChange={(e) =>
                  setInput((p) => ({
                    ...p,
                    buy: { ...p.buy, annualInsurance: Number(e.target.value) || 0 },
                  }))
                }
              />
            </Field>
            <Field label="Estimated resale value" prefix="₹">
              <Input
                type="number"
                min={0}
                value={input.buy.estimatedResaleValue}
                onChange={(e) =>
                  setInput((p) => ({
                    ...p,
                    buy: { ...p.buy, estimatedResaleValue: Number(e.target.value) || 0 },
                  }))
                }
              />
            </Field>
            <Field label="Upfront fees / reg." prefix="₹">
              <Input
                type="number"
                min={0}
                value={input.buy.upfrontFees ?? 0}
                onChange={(e) =>
                  setInput((p) => ({
                    ...p,
                    buy: { ...p.buy, upfrontFees: Number(e.target.value) || 0 },
                  }))
                }
              />
            </Field>
          </div>
        </div>

        <div className="ledger-card rounded-xl p-5 space-y-4">
          <div className="border-b border-line pb-3">
            <h3 className="text-sm font-semibold text-ink">Renting assumptions</h3>
          </div>
          <div className="grid gap-3.5 sm:grid-cols-2">
            <Field label="Monthly rent" prefix="₹">
              <Input
                type="number"
                min={0}
                value={input.rent.monthlyRent}
                onChange={(e) =>
                  setInput((p) => ({
                    ...p,
                    rent: { ...p.rent, monthlyRent: Number(e.target.value) || 0 },
                  }))
                }
              />
            </Field>
            <Field
              label="Security deposit (refundable)"
              prefix="₹"
              tooltip="Not treated as lost cash; only its opportunity cost is added to renting."
            >
              <Input
                type="number"
                min={0}
                value={input.rent.securityDeposit}
                onChange={(e) =>
                  setInput((p) => ({
                    ...p,
                    rent: { ...p.rent, securityDeposit: Number(e.target.value) || 0 },
                  }))
                }
              />
            </Field>
            <Field label="Annual rent increase" suffix="% p.a.">
              <Input
                type="number"
                min={0}
                max={30}
                step={0.5}
                value={input.rent.annualRentIncreasePercent}
                onChange={(e) =>
                  setInput((p) => ({
                    ...p,
                    rent: { ...p.rent, annualRentIncreasePercent: Number(e.target.value) || 0 },
                  }))
                }
              />
            </Field>
            <Field label="Additional rental cost" prefix="₹" suffix="/mo">
              <Input
                type="number"
                min={0}
                value={input.rent.additionalMonthlyExpenses}
                onChange={(e) =>
                  setInput((p) => ({
                    ...p,
                    rent: { ...p.rent, additionalMonthlyExpenses: Number(e.target.value) || 0 },
                  }))
                }
              />
            </Field>
            <Field label="Deposit opp. cost rate" suffix="% p.a." hint="e.g., 6% FD benchmark">
              <Input
                type="number"
                min={0}
                max={20}
                step={0.5}
                value={input.rent.depositOpportunityRatePercent ?? 6}
                onChange={(e) =>
                  setInput((p) => ({
                    ...p,
                    rent: {
                      ...p.rent,
                      depositOpportunityRatePercent: Number(e.target.value) || 0,
                    },
                  }))
                }
              />
            </Field>
            <div className="flex items-center justify-between rounded-xl border border-line px-3.5 py-2.5 self-start mt-5">
              <span className="text-xs font-medium text-ink">Maintenance included in rent</span>
              <Switch
                checked={input.rent.maintenanceIncludedInRent}
                onCheckedChange={(checked) =>
                  setInput((p) => ({
                    ...p,
                    rent: { ...p.rent, maintenanceIncludedInRent: checked },
                  }))
                }
              />
            </div>
          </div>

          <div className="pt-3 border-t border-line space-y-1.5">
            <p className="text-xs font-medium text-ink">Key factors driving this result</p>
            <ul className="list-disc pl-4 space-y-1 text-xs text-ink-secondary">
              {result.keyDrivers.map((d, i) => (
                <li key={i}>{d}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <NoticeBanner>
        Assumptions: {result.assumptions.join(' ')}
      </NoticeBanner>
    </div>
  );
}
