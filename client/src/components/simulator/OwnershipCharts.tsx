import React, { useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
} from 'recharts';
import { Info, AlertCircle } from 'lucide-react';
import type {
  OwnershipResult,
  RegretAnalysisResult,
  SensitivityResult,
} from '@engine/types';
import { formatINR, formatINRCompact, riskBadgeClass, riskLabel } from '@/utils/format';
import { cn } from '@/lib/utils';

type ChartMode = 'cumulative' | 'annual' | 'monthly' | 'breakdown' | 'resale';

const PIE_COLORS = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
  'var(--chart-6)',
  '#6366f1',
  '#8b5cf6',
];

export function OwnershipTimelinePanel({ result }: { result: OwnershipResult }) {
  const [mode, setMode] = useState<ChartMode>('cumulative');

  const b = result.breakdown;
  const breakdownData = [
    { name: 'Purchase Price', value: b.purchasePrice },
    { name: 'Electricity', value: b.electricity },
    { name: 'Maintenance', value: b.maintenance },
    { name: 'Repairs', value: b.repairs },
    { name: 'Accessories', value: b.accessories },
    { name: 'Consumables', value: b.consumables },
    { name: 'Insurance', value: b.insurance },
    { name: 'Financing Interest', value: b.financingInterest + b.financingProcessingFee },
    { name: 'Other', value: b.otherRecurring },
  ].filter((d) => d.value > 0);

  const seriesData = result.yearlySeries.map((y) => ({
    label: `Year ${y.year}`,
    year: y.year,
    cumulativeGross: y.cumulativeGrossCost,
    cumulativeNet: y.cumulativeNetTco,
    annualOperating: y.annualOperatingCost,
    annualTotal: y.annualTotalCostWithDepreciation,
    monthlyAvg: y.monthlyAverageCost,
    resale: y.estimatedResaleValue,
    depreciation: y.depreciationCumulative,
  }));

  const modes: { id: ChartMode; label: string }[] = [
    { id: 'cumulative', label: 'Cumulative' },
    { id: 'annual', label: 'Annual' },
    { id: 'monthly', label: 'Monthly avg' },
    { id: 'breakdown', label: 'Breakdown' },
    { id: 'resale', label: 'Resale curve' },
  ];

  return (
    <div className="ledger-card rounded-xl p-5 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-ink">Ownership cost timeline</h3>
          <p className="text-xs text-ink-muted">
            Updates live as you edit running expenses, resale assumptions, or inflation.
          </p>
        </div>
        <div className="inline-flex flex-wrap rounded-lg border border-line bg-subtle p-0.5 gap-0.5">
          {modes.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              className={cn(
                'px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer',
                mode === m.id
                  ? 'bg-surface text-ink shadow-[var(--shadow-xs)]'
                  : 'text-ink-secondary hover:text-ink'
              )}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          {mode === 'cumulative' ? (
            <AreaChart data={seriesData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: 'var(--chart-axis)', fontSize: 11 }} />
              <YAxis
                tick={{ fill: 'var(--chart-axis)', fontSize: 11 }}
                tickFormatter={(v) => formatINRCompact(Number(v))}
              />
              <Tooltip
                formatter={(val: number) => formatINR(val)}
                contentStyle={{
                  backgroundColor: 'var(--bg-elevated)',
                  border: '1px solid var(--border-default)',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Area
                type="monotone"
                dataKey="cumulativeGross"
                name="Gross Spend"
                stroke="var(--chart-4)"
                fill="var(--chart-4)"
                fillOpacity={0.12}
                strokeWidth={2}
              />
              <Area
                type="monotone"
                dataKey="cumulativeNet"
                name="Net TCO (after resale)"
                stroke="var(--chart-1)"
                fill="var(--chart-1)"
                fillOpacity={0.2}
                strokeWidth={2.5}
              />
            </AreaChart>
          ) : mode === 'annual' ? (
            <BarChart data={seriesData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: 'var(--chart-axis)', fontSize: 11 }} />
              <YAxis
                tick={{ fill: 'var(--chart-axis)', fontSize: 11 }}
                tickFormatter={(v) => formatINRCompact(Number(v))}
              />
              <Tooltip
                formatter={(val: number) => formatINR(val)}
                contentStyle={{
                  backgroundColor: 'var(--bg-elevated)',
                  border: '1px solid var(--border-default)',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Bar
                dataKey="annualOperating"
                name="Operating Expenses"
                fill="var(--chart-2)"
                radius={[4, 4, 0, 0]}
              />
              <Bar
                dataKey="annualTotal"
                name="Total incl. Depreciation"
                fill="var(--chart-1)"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          ) : mode === 'monthly' ? (
            <LineChart data={seriesData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: 'var(--chart-axis)', fontSize: 11 }} />
              <YAxis
                tick={{ fill: 'var(--chart-axis)', fontSize: 11 }}
                tickFormatter={(v) => formatINRCompact(Number(v))}
              />
              <Tooltip
                formatter={(val: number) => formatINR(val)}
                contentStyle={{
                  backgroundColor: 'var(--bg-elevated)',
                  border: '1px solid var(--border-default)',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
              />
              <Line
                type="monotone"
                dataKey="monthlyAvg"
                name="Average Monthly Cost"
                stroke="var(--chart-1)"
                strokeWidth={2.5}
                dot={{ r: 4 }}
              />
            </LineChart>
          ) : mode === 'breakdown' ? (
            <PieChart>
              <Pie
                data={breakdownData}
                dataKey="value"
                nameKey="name"
                innerRadius={62}
                outerRadius={104}
                paddingAngle={2}
              >
                {breakdownData.map((entry, idx) => (
                  <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                formatter={(val: number) => formatINR(val)}
                contentStyle={{
                  backgroundColor: 'var(--bg-elevated)',
                  border: '1px solid var(--border-default)',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
            </PieChart>
          ) : (
            <AreaChart data={seriesData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: 'var(--chart-axis)', fontSize: 11 }} />
              <YAxis
                tick={{ fill: 'var(--chart-axis)', fontSize: 11 }}
                tickFormatter={(v) => formatINRCompact(Number(v))}
              />
              <Tooltip
                formatter={(val: number) => formatINR(val)}
                contentStyle={{
                  backgroundColor: 'var(--bg-elevated)',
                  border: '1px solid var(--border-default)',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Area
                type="monotone"
                dataKey="resale"
                name="Estimated Resale Value"
                stroke="var(--chart-5)"
                fill="var(--chart-5)"
                fillOpacity={0.18}
                strokeWidth={2.5}
              />
              <Area
                type="monotone"
                dataKey="depreciation"
                name="Cumulative Value Lost"
                stroke="var(--chart-6)"
                fill="var(--chart-6)"
                fillOpacity={0.12}
                strokeWidth={2}
              />
            </AreaChart>
          )}
        </ResponsiveContainer>
      </div>

      {/* 1 / 2 / 3 / 5 Year Snapshot Table */}
      <div className="overflow-x-auto border-t border-line pt-4">
        <table className="w-full text-xs">
          <thead className="text-ink-muted border-b border-line">
            <tr>
              <th className="py-2 text-left font-medium">Horizon</th>
              <th className="py-2 text-right font-medium">Net TCO</th>
              <th className="py-2 text-right font-medium">Electricity</th>
              <th className="py-2 text-right font-medium">Maint. & Repair</th>
              <th className="py-2 text-right font-medium">Resale Value</th>
              <th className="py-2 text-right font-medium">Avg / Month</th>
              <th className="py-2 text-right font-medium">Cost / Use</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line tabular-nums">
            {result.projections.map((p) => (
              <tr key={p.year} className={p.year === Math.round(result.ownershipDurationYears) ? 'bg-accent-soft/45' : ''}>
                <td className="py-2.5 font-medium text-ink">{p.year} year{p.year === 1 ? '' : 's'}</td>
                <td className="py-2.5 text-right font-semibold text-ink">{formatINR(p.cumulativeNetTco)}</td>
                <td className="py-2.5 text-right text-ink-secondary">{formatINR(p.electricityCumulative)}</td>
                <td className="py-2.5 text-right text-ink-secondary">
                  {formatINR(p.maintenanceCumulative + p.repairCumulative)}
                </td>
                <td className="py-2.5 text-right text-positive">{formatINR(p.estimatedResaleValue)}</td>
                <td className="py-2.5 text-right text-ink-secondary">{formatINR(p.monthlyAverageCost)}</td>
                <td className="py-2.5 text-right text-ink-secondary">{formatINR(p.costPerUse)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function RegretAnalysisPanel({ regret }: { regret: RegretAnalysisResult }) {
  const [showFormulas, setShowFormulas] = useState(false);

  return (
    <div className="ledger-card rounded-xl p-5 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-line">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <h3 className="text-sm font-semibold text-ink">Purchase Risk Analysis</h3>
            <span
              className={cn(
                'inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium',
                riskBadgeClass(regret.riskLevel)
              )}
            >
              {riskLabel(regret.riskLevel)}
            </span>
          </div>
          <p className="text-xs text-ink-secondary">{regret.headline}</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <p className="text-[11px] text-ink-muted">Risk score</p>
            <p className="text-2xl font-semibold tabular-nums text-ink leading-none">
              {regret.overallScore}
              <span className="text-sm font-normal text-ink-muted">/100</span>
            </p>
          </div>
        </div>
      </div>

      {/* Key Findings */}
      <div className="space-y-2">
        <p className="text-xs font-medium text-ink">Key findings from your inputs</p>
        <ul className="space-y-1.5">
          {regret.findings.map((finding, idx) => (
            <li key={idx} className="flex items-start gap-2 text-xs text-ink-secondary leading-relaxed">
              <AlertCircle className="h-3.5 w-3.5 shrink-0 text-accent mt-0.5" />
              <span>{finding}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Indicator Breakdown Bars */}
      <div className="space-y-3 pt-2 border-t border-line">
        <div className="flex items-center justify-between">
          <p className="text-xs font-medium text-ink">
            Contributing factors ({regret.dataCompletenessPercent}% data completeness)
          </p>
          <button
            type="button"
            onClick={() => setShowFormulas((v) => !v)}
            className="text-xs font-medium text-accent hover:underline cursor-pointer"
          >
            {showFormulas ? 'Hide formulas' : 'Inspect formulas'}
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {regret.indicators.map((ind) => (
            <div
              key={ind.key}
              className={cn(
                'rounded-lg border p-3 space-y-1.5',
                ind.active ? 'border-line bg-subtle/40' : 'border-dashed border-line opacity-60'
              )}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-ink">{ind.label}</span>
                <span className="tabular-nums font-semibold text-ink">
                  {ind.active ? `${ind.score}/100` : 'Off'}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-line overflow-hidden">
                <div
                  className={cn(
                    'h-full rounded-full transition-all',
                    !ind.active
                      ? 'bg-ink-muted/30'
                      : ind.score < 30
                        ? 'bg-positive'
                        : ind.score < 55
                          ? 'bg-warning'
                          : 'bg-danger'
                  )}
                  style={{ width: `${ind.active ? ind.score : 0}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-ink-muted tabular-nums">
                <span>{ind.metricValue}</span>
                {ind.active && <span>Weight {Math.round(ind.weight * 100)}%</span>}
              </div>
              <p className="text-[11px] text-ink-secondary leading-relaxed">{ind.explanation}</p>
              {showFormulas && (
                <p className="font-mono text-[10px] text-accent bg-accent-soft/60 rounded px-2 py-1">
                  {ind.formula}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-start gap-2 rounded-lg bg-subtle p-3 text-[11px] text-ink-muted leading-relaxed">
        <Info className="h-3.5 w-3.5 shrink-0 mt-0.5" />
        <span>{regret.methodologyNote}</span>
      </div>
    </div>
  );
}

export function SensitivityPanel({ sensitivity }: { sensitivity: SensitivityResult }) {
  const chartData = sensitivity.factors.map((f) => ({
    name: `${f.label} (${f.changeLabel})`,
    delta: f.deltaAmount,
    deltaPct: f.deltaPercent,
  }));

  return (
    <div className="ledger-card rounded-xl p-5 space-y-6">
      <div>
        <h3 className="text-sm font-semibold text-ink">Sensitivity & What-If Analysis</h3>
        <p className="text-xs text-ink-muted">
          See how individual assumption changes shift your total ownership cost from{' '}
          <strong className="text-ink tabular-nums">{formatINR(sensitivity.baseTco)}</strong>.
        </p>
      </div>

      {/* What-If Cards */}
      <div className="grid gap-3 md:grid-cols-3">
        {sensitivity.whatIfScenarios.map((s) => (
          <div
            key={s.kind}
            className={cn(
              'rounded-xl border p-4 space-y-2',
              s.kind === 'realistic' ? 'border-accent/40 bg-accent-soft/35' : 'border-line bg-subtle/40'
            )}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-ink">{s.label}</span>
              <span className="text-[11px] tabular-nums text-ink-muted">Risk {s.regretScore}/100</span>
            </div>
            <p className="text-xl font-semibold tabular-nums text-ink">
              {formatINR(s.totalOwnershipCost)}
            </p>
            <p className="text-xs tabular-nums text-ink-secondary">
              {formatINR(s.averageMonthlyCost)}/mo · Resale {formatINR(s.estimatedResaleValue)}
            </p>
            {s.deltaFromRealistic !== 0 && (
              <p
                className={cn(
                  'text-xs font-medium tabular-nums',
                  s.deltaFromRealistic < 0 ? 'text-positive' : 'text-danger'
                )}
              >
                {s.deltaFromRealistic < 0 ? '−' : '+'}
                {formatINR(Math.abs(s.deltaFromRealistic))} vs current
              </p>
            )}
            <p className="text-[11px] text-ink-muted leading-snug">{s.description}</p>
          </div>
        ))}
      </div>

      {/* Impact Bar Chart */}
      {chartData.length > 0 && (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} layout="vertical" margin={{ left: 30, right: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" horizontal={false} />
              <XAxis
                type="number"
                tick={{ fill: 'var(--chart-axis)', fontSize: 11 }}
                tickFormatter={(v) => formatINRCompact(Number(v))}
              />
              <YAxis
                type="category"
                dataKey="name"
                width={150}
                tick={{ fill: 'var(--chart-axis)', fontSize: 11 }}
              />
              <ReferenceLine x={0} stroke="var(--border-strong)" />
              <Tooltip
                formatter={(val: number) => [formatINR(val), 'TCO impact']}
                contentStyle={{
                  backgroundColor: 'var(--bg-elevated)',
                  border: '1px solid var(--border-default)',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="delta" name="TCO Impact" radius={[0, 4, 4, 0]}>
                {chartData.map((d) => (
                  <Cell
                    key={d.name}
                    fill={d.delta <= 0 ? 'var(--chart-5)' : 'var(--chart-6)'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
