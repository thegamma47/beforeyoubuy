import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { Plus, Trash2 } from 'lucide-react';
import {
  calculateCostPerUse,
  calculateDepreciation,
  calculateElectricity,
  type AssetCondition,
  type DepreciationModel,
  type ElectricityApplianceInput,
  type ProductCategory,
  type UsageFrequencyMode,
} from '@engine/index';
import { Button, Field, Input, NativeSelect } from '@/components/ui/primitives';
import { NoticeBanner, PageHeader, StatCard } from '@/components/common/Shared';
import { CATEGORY_LABELS, formatINR, formatINRCompact, formatNumber } from '@/utils/format';
import { COST_PER_USE_PRESETS } from '@/constants/templates';

/* ============================================================================
 * 1. DEPRECIATION & RESALE CALCULATOR
 * ============================================================================ */
export function DepreciationToolPage() {
  const [price, setPrice] = useState(120000);
  const [category, setCategory] = useState<ProductCategory>('laptops');
  const [currentAge, setCurrentAge] = useState(1);
  const [annualRate, setAnnualRate] = useState(20);
  const [lifespan, setLifespan] = useState(5);
  const [salvagePct, setSalvagePct] = useState(15);
  const [model, setModel] = useState<DepreciationModel>('declining_balance');
  const [condition, setCondition] = useState<AssetCondition>('good');
  const [customCurveText, setCustomCurveText] = useState('75, 55, 42, 32, 24');

  const customCurve = useMemo(() => {
    return customCurveText
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n) && n >= 0 && n <= 100);
  }, [customCurveText]);

  const result = useMemo(
    () =>
      calculateDepreciation({
        purchasePrice: price,
        category,
        currentAgeYears: currentAge,
        annualDepreciationRate: annualRate,
        usefulLifespanYears: lifespan,
        salvageValuePercent: salvagePct,
        model,
        condition,
        customValueCurvePercent: customCurve,
        projectionYears: lifespan,
      }),
    [price, category, currentAge, annualRate, lifespan, salvagePct, model, condition, customCurve]
  );

  const chartData = result.schedule.map((row) => ({
    label: `Yr ${row.year}`,
    straightLine: row.straightLineValue,
    declining: row.decliningBalanceValue,
    custom: row.customValue,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Depreciation & Resale Calculator"
        description="Compare straight-line, declining-balance, and custom depreciation curves to project realistic resale value."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Current est. value"
          value={formatINR(result.currentEstimatedValue)}
          subtext={`At ${currentAge} yr(s) old · ${condition}`}
          tone="accent"
        />
        <StatCard
          label={`Future value (Yr ${lifespan})`}
          value={formatINR(result.futureEstimatedValue)}
          subtext="Projected end-of-horizon resale"
        />
        <StatCard
          label="Avg. annual depreciation"
          value={formatINR(result.projectedAnnualDepreciation)}
          subtext="Per year value loss"
        />
        <StatCard
          label="Total value lost"
          value={formatINR(result.totalValueLost)}
          subtext={`${result.totalValueLostPercent}% of original price`}
          tone="warning"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-4 ledger-card rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-semibold text-ink border-b border-line pb-2.5">Asset inputs</h2>
          <Field label="Original purchase price" prefix="₹">
            <Input type="number" min={0} value={price} onChange={(e) => setPrice(Number(e.target.value) || 0)} />
          </Field>
          <Field label="Asset category">
            <NativeSelect value={category} onChange={(e) => setCategory(e.target.value as ProductCategory)}>
              {Object.entries(CATEGORY_LABELS).map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Current age" suffix="yrs">
              <Input
                type="number"
                min={0}
                step={0.5}
                value={currentAge}
                onChange={(e) => setCurrentAge(Number(e.target.value) || 0)}
              />
            </Field>
            <Field label="Horizon" suffix="yrs">
              <Input
                type="number"
                min={1}
                max={20}
                value={lifespan}
                onChange={(e) => setLifespan(Math.max(1, Number(e.target.value) || 1))}
              />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Annual rate" suffix="%">
              <Input
                type="number"
                min={0}
                max={95}
                value={annualRate}
                onChange={(e) => setAnnualRate(Number(e.target.value) || 0)}
              />
            </Field>
            <Field label="Salvage floor" suffix="%">
              <Input
                type="number"
                min={0}
                max={100}
                value={salvagePct}
                onChange={(e) => setSalvagePct(Number(e.target.value) || 0)}
              />
            </Field>
          </div>
          <Field label="Primary model">
            <NativeSelect value={model} onChange={(e) => setModel(e.target.value as DepreciationModel)}>
              <option value="straight_line">Straight-line</option>
              <option value="declining_balance">Declining-balance</option>
              <option value="custom">Custom curve (% remaining)</option>
            </NativeSelect>
          </Field>
          <Field label="Condition">
            <NativeSelect value={condition} onChange={(e) => setCondition(e.target.value as AssetCondition)}>
              <option value="excellent">Excellent (+5% resale)</option>
              <option value="good">Good (1.0× baseline)</option>
              <option value="fair">Fair (−12% resale)</option>
              <option value="poor">Poor (−28% resale)</option>
            </NativeSelect>
          </Field>
          {model === 'custom' && (
            <Field label="Custom remaining % per year" hint="Comma-separated: Yr 1, Yr 2, Yr 3...">
              <Input value={customCurveText} onChange={(e) => setCustomCurveText(e.target.value)} />
            </Field>
          )}
        </div>

        <div className="lg:col-span-8 space-y-5">
          <div className="ledger-card rounded-xl p-5">
            <h2 className="text-sm font-semibold text-ink mb-4">Model comparison curve</h2>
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
                  <Line
                    type="monotone"
                    dataKey="straightLine"
                    name="Straight-Line"
                    stroke="var(--chart-2)"
                    strokeWidth={2}
                  />
                  <Line
                    type="monotone"
                    dataKey="declining"
                    name="Declining-Balance"
                    stroke="var(--chart-1)"
                    strokeWidth={2.5}
                  />
                  <Line
                    type="monotone"
                    dataKey="custom"
                    name="Custom Curve"
                    stroke="var(--chart-3)"
                    strokeDasharray="4 4"
                    strokeWidth={2}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="ledger-card rounded-xl overflow-x-auto">
            <table className="w-full text-xs tabular-nums">
              <thead className="bg-subtle border-b border-line text-ink-muted">
                <tr>
                  <th className="py-2.5 px-4 text-left font-medium">Year</th>
                  <th className="py-2.5 px-4 text-right font-medium">Straight-line</th>
                  <th className="py-2.5 px-4 text-right font-medium">Declining-bal.</th>
                  <th className="py-2.5 px-4 text-right font-medium">Selected value</th>
                  <th className="py-2.5 px-4 text-right font-medium">Annual drop</th>
                  <th className="py-2.5 px-4 text-right font-medium">Loss %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {result.schedule.map((r) => (
                  <tr key={r.year}>
                    <td className="py-2.5 px-4 font-medium text-ink">Year {r.year}</td>
                    <td className="py-2.5 px-4 text-right text-ink-secondary">{formatINR(r.straightLineValue)}</td>
                    <td className="py-2.5 px-4 text-right text-ink-secondary">{formatINR(r.decliningBalanceValue)}</td>
                    <td className="py-2.5 px-4 text-right font-semibold text-ink">{formatINR(r.selectedValue)}</td>
                    <td className="py-2.5 px-4 text-right text-danger">−{formatINR(r.annualDepreciation)}</td>
                    <td className="py-2.5 px-4 text-right text-ink-secondary">{r.lossPercent}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <NoticeBanner>{result.disclaimer}</NoticeBanner>
    </div>
  );
}

/* ============================================================================
 * 2. ELECTRICITY COST CALCULATOR (Multi-Appliance)
 * ============================================================================ */
export function ElectricityToolPage() {
  const [tariff, setTariff] = useState(8);
  const [appliances, setAppliances] = useState<ElectricityApplianceInput[]>([
    { id: '1', name: '1.5T Inverter Split AC', wattageWatts: 1100, dailyUsageHours: 6, daysPerMonth: 25, pricePerKwh: 8, quantity: 1 },
    { id: '2', name: 'Double-Door Refrigerator', wattageWatts: 130, dailyUsageHours: 10, daysPerMonth: 30, pricePerKwh: 8, quantity: 1 },
    { id: '3', name: 'Work Laptop + Monitor', wattageWatts: 85, dailyUsageHours: 8, daysPerMonth: 24, pricePerKwh: 8, quantity: 1 },
  ]);

  const syncedList = useMemo(
    () => appliances.map((a) => ({ ...a, pricePerKwh: tariff })),
    [appliances, tariff]
  );
  const summary = useMemo(() => calculateElectricity(syncedList), [syncedList]);

  const updateItem = (id: string, patch: Partial<ElectricityApplianceInput>) => {
    setAppliances((prev) => prev.map((a) => (a.id === id ? { ...a, ...patch } : a)));
  };

  const addAppliance = () => {
    setAppliances((prev) => [
      ...prev,
      {
        id: String(Date.now()),
        name: 'New Appliance',
        wattageWatts: 100,
        dailyUsageHours: 4,
        daysPerMonth: 30,
        pricePerKwh: tariff,
        quantity: 1,
      },
    ]);
  };

  const removeAppliance = (id: string) => {
    setAppliances((prev) => (prev.length > 1 ? prev.filter((a) => a.id !== id) : prev));
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Electricity Cost Calculator"
        description="Build a list of household or office appliances to calculate exact kWh consumption and INR bills over 5 years."
        actions={
          <div className="flex items-center gap-2">
            <span className="text-xs text-ink-muted">Tariff (₹/kWh)</span>
            <Input
              type="number"
              min={0}
              step={0.5}
              className="w-24"
              value={tariff}
              onChange={(e) => setTariff(Number(e.target.value) || 0)}
            />
            <Button onClick={addAppliance}>
              <Plus className="h-4 w-4" />
              Add appliance
            </Button>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Monthly consumption"
          value={`${formatNumber(summary.totalMonthlyKwh, 1)} kWh`}
          subtext={`${formatNumber(summary.totalDailyKwh, 2)} kWh / day`}
        />
        <StatCard
          label="Monthly cost"
          value={formatINR(summary.totalMonthlyCost)}
          subtext={`At ₹${tariff}/unit`}
          tone="accent"
        />
        <StatCard
          label="Annual cost"
          value={formatINR(summary.totalAnnualCost)}
          subtext={`${formatNumber(summary.totalAnnualKwh, 0)} kWh / year`}
        />
        <StatCard
          label="5-year electricity cost"
          value={formatINR(summary.fiveYearCost)}
          subtext="Assuming constant tariff & usage"
          tone="warning"
        />
      </div>

      {/* Appliance Builder Table */}
      <div className="ledger-card rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-subtle border-b border-line text-xs text-ink-muted text-left">
              <tr>
                <th className="py-3 px-4 font-medium min-w-[200px]">Appliance</th>
                <th className="py-3 px-3 font-medium w-24">Qty</th>
                <th className="py-3 px-3 font-medium w-28">Watts (W)</th>
                <th className="py-3 px-3 font-medium w-28">Hrs / day</th>
                <th className="py-3 px-3 font-medium w-28">Days / mo</th>
                <th className="py-3 px-3 font-medium text-right">kWh / mo</th>
                <th className="py-3 px-3 font-medium text-right">Cost / mo</th>
                <th className="py-3 px-3 font-medium text-right">Cost / yr</th>
                <th className="py-3 px-3 font-medium text-right">Share</th>
                <th className="py-3 px-3 w-12" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line tabular-nums">
              {appliances.map((item, idx) => {
                const res = summary.appliances[idx];
                return (
                  <tr key={item.id}>
                    <td className="py-2.5 px-4">
                      <Input
                        value={item.name}
                        onChange={(e) => updateItem(item.id!, { name: e.target.value })}
                        className="h-8.5"
                      />
                    </td>
                    <td className="py-2.5 px-3">
                      <Input
                        type="number"
                        min={1}
                        value={item.quantity ?? 1}
                        onChange={(e) =>
                          updateItem(item.id!, { quantity: Math.max(1, Number(e.target.value) || 1) })
                        }
                        className="h-8.5"
                      />
                    </td>
                    <td className="py-2.5 px-3">
                      <Input
                        type="number"
                        min={0}
                        value={item.wattageWatts}
                        onChange={(e) =>
                          updateItem(item.id!, { wattageWatts: Number(e.target.value) || 0 })
                        }
                        className="h-8.5"
                      />
                    </td>
                    <td className="py-2.5 px-3">
                      <Input
                        type="number"
                        min={0}
                        max={24}
                        step={0.5}
                        value={item.dailyUsageHours}
                        onChange={(e) =>
                          updateItem(item.id!, { dailyUsageHours: Number(e.target.value) || 0 })
                        }
                        className="h-8.5"
                      />
                    </td>
                    <td className="py-2.5 px-3">
                      <Input
                        type="number"
                        min={0}
                        max={31}
                        value={item.daysPerMonth}
                        onChange={(e) =>
                          updateItem(item.id!, { daysPerMonth: Number(e.target.value) || 0 })
                        }
                        className="h-8.5"
                      />
                    </td>
                    <td className="py-2.5 px-3 text-right text-ink-secondary">
                      {formatNumber(res?.monthlyKwh ?? 0, 1)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-medium text-ink">
                      {formatINR(res?.monthlyCost ?? 0)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-ink-secondary">
                      {formatINR(res?.annualCost ?? 0)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-xs text-ink-muted">
                      {res?.sharePercent ?? 0}%
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => removeAppliance(item.id!)}
                        className="h-8 w-8 hover:text-danger"
                        aria-label="Remove appliance"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bar Chart */}
      <div className="ledger-card rounded-xl p-5">
        <h2 className="text-sm font-semibold text-ink mb-4">Annual electricity cost by appliance</h2>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={summary.appliances}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
              <XAxis dataKey="name" tick={{ fill: 'var(--chart-axis)', fontSize: 11 }} />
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
              <Bar dataKey="annualCost" name="Annual Cost (₹)" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <NoticeBanner>
        Formula: Daily kWh = (Wattage × Daily Hours) / 1000 × Qty · Monthly Cost = Daily kWh × Days
        × Tariff. {summary.assumptions[0]}
      </NoticeBanner>
    </div>
  );
}

/* ============================================================================
 * 3. COST PER USE CALCULATOR
 * ============================================================================ */
export function CostPerUseToolPage() {
  const [name, setName] = useState('ANC Headphones');
  const [price, setPrice] = useState(24990);
  const [lifetimeYears, setLifetimeYears] = useState(3);
  const [mode, setMode] = useState<UsageFrequencyMode>('daily');
  const [usageCount, setUsageCount] = useState(1);
  const [extras, setExtras] = useState(1200);
  const [resale, setResale] = useState(4000);

  const result = useMemo(
    () =>
      calculateCostPerUse({
        productName: name,
        purchasePrice: price,
        lifetimeYears,
        usageFrequencyMode: mode,
        usageCount,
        additionalExpenses: extras,
        resaleValue: resale,
      }),
    [name, price, lifetimeYears, mode, usageCount, extras, resale]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Cost per Use Calculator"
        description="Turn any sticker price into what you actually pay each time you use the item."
      />

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-ink-muted">Common examples:</span>
        {COST_PER_USE_PRESETS.map((p) => (
          <button
            key={p.name}
            type="button"
            onClick={() => {
              setName(p.name);
              setPrice(p.price);
              setLifetimeYears(p.years);
              setMode(p.mode);
              setUsageCount(p.count);
              setExtras(p.extras);
              setResale(p.resale);
            }}
            className="rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink-secondary hover:text-ink hover:border-line-strong cursor-pointer"
          >
            {p.name}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5 ledger-card rounded-xl p-5 space-y-4">
          <Field label="Product name">
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Purchase price" prefix="₹">
              <Input type="number" min={0} value={price} onChange={(e) => setPrice(Number(e.target.value) || 0)} />
            </Field>
            <Field label="Lifetime" suffix="yrs">
              <Input
                type="number"
                min={0.5}
                step={0.5}
                value={lifetimeYears}
                onChange={(e) => setLifetimeYears(Math.max(0.5, Number(e.target.value) || 1))}
              />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Usage frequency">
              <NativeSelect value={mode} onChange={(e) => setMode(e.target.value as UsageFrequencyMode)}>
                <option value="daily">Per day</option>
                <option value="weekly">Per week</option>
                <option value="monthly">Per month</option>
                <option value="annual">Per year</option>
                <option value="total_lifetime">Total lifetime uses</option>
              </NativeSelect>
            </Field>
            <Field label="Usage count">
              <Input
                type="number"
                min={0}
                value={usageCount}
                onChange={(e) => setUsageCount(Number(e.target.value) || 0)}
              />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Additional expenses" prefix="₹">
              <Input type="number" min={0} value={extras} onChange={(e) => setExtras(Number(e.target.value) || 0)} />
            </Field>
            <Field label="Estimated resale" prefix="₹">
              <Input type="number" min={0} value={resale} onChange={(e) => setResale(Number(e.target.value) || 0)} />
            </Field>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-5">
          {result.warnings.length > 0 && (
            <NoticeBanner tone="warning">{result.warnings.join(' ')}</NoticeBanner>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <StatCard
              label="Cost per use"
              value={formatINR(result.costPerUse, true)}
              subtext={`Across ${result.totalExpectedUses.toLocaleString('en-IN')} total uses`}
              tone="accent"
            />
            <StatCard
              label="Net ownership cost"
              value={formatINR(result.totalOwnershipCost)}
              subtext={`${formatINR(result.costPerMonth)}/mo · ${formatINR(result.costPerYear)}/yr`}
            />
          </div>

          {result.breakEvenUsesAtTarget.length > 0 && (
            <div className="ledger-card rounded-xl p-5">
              <h3 className="text-sm font-semibold text-ink mb-3">Uses needed to reach target cost per use</h3>
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {result.breakEvenUsesAtTarget.map((t) => (
                  <div key={t.targetCostPerUse} className="rounded-lg bg-subtle border border-line p-3">
                    <p className="text-xs text-ink-muted">At ₹{t.targetCostPerUse} per use</p>
                    <p className="text-base font-semibold tabular-nums text-ink mt-0.5">
                      {t.usesNeeded.toLocaleString('en-IN')} uses
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <NoticeBanner>
            Formula: (Purchase Price + Additional Expenses − Resale Value) ÷ Total Expected Uses.
          </NoticeBanner>
        </div>
      </div>
    </div>
  );
}
