import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Calculator,
  Scale,
  TrendingDown,
  Zap,
  ShieldCheck,
  ReceiptText,
  ChevronDown,
  GitCompare,
  BarChart3,
} from 'lucide-react';
import { calculateOwnership, calculateRegretAnalysis } from '@engine/index';
import { Button } from '@/components/ui/primitives';
import { RiskBadge } from '@/components/common/Shared';
import { formatINR } from '@/utils/format';
import { SIMULATION_TEMPLATES } from '@/constants/templates';

const FAQS = [
  {
    q: 'Are the calculated numbers guaranteed real-world prices?',
    a: 'No. Every projection is computed deterministically from your own inputs and clearly stated assumptions (electricity tariff, expected usage, depreciation model, and repair estimates). You can edit every number and inspect every formula.',
  },
  {
    q: 'Do I need an account to run calculations?',
    a: 'No. The Purchase Simulator, Buy vs Rent Comparator, Depreciation, Electricity, and Cost-per-Use calculators all work instantly without signing up. Create an account when you want to save simulations, compare scenarios, share links, or track real post-purchase expenses.',
  },
  {
    q: 'How is Total Cost of Ownership (TCO) calculated?',
    a: 'TCO = Purchase Price + Financing Interest + Electricity + Maintenance + Repairs + Accessories + Consumables + Insurance + Other Expenses − Estimated Resale Value. Depreciation loss is reported separately so it is never double-counted.',
  },
  {
    q: 'Does BeforeYouBuy use AI or paid shopping APIs?',
    a: 'No. All financial modelling runs through pure, unit-tested TypeScript formulas with zero paid API dependencies or scraping. Your risk score is a transparent weighted sum of measurable cost ratios.',
  },
  {
    q: 'How is Indian currency formatted and what defaults are used?',
    a: 'Amounts use INR (₹) with Indian numbering (lakhs and crores). Editable example templates include typical Indian electricity rates (₹8–₹8.5/kWh) and realistic ownership horizons across electronics, appliances, and vehicles.',
  },
];

export function LandingPage() {
  const [selectedPresetId, setSelectedPresetId] = useState<'laptop' | 'ac' | 'motorcycle'>('ac');
  const [years, setYears] = useState(3);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const previewTemplate =
    SIMULATION_TEMPLATES.find((t) => t.id === selectedPresetId) ?? SIMULATION_TEMPLATES[0];

  const previewData = useMemo(() => {
    const input = { ...previewTemplate.input, ownershipDurationYears: years };
    const result = calculateOwnership(input);
    const regret = calculateRegretAnalysis({ ownershipInput: input, ownershipResult: result });
    return { input, result, regret };
  }, [previewTemplate, years]);

  const b = previewData.result.breakdown;
  const maxBar = Math.max(b.grossTotalSpend, 1);

  return (
    <div className="bg-canvas text-ink">
      {/* HERO */}
      <section className="relative overflow-hidden border-b border-line bg-surface">
        <div
          className="pointer-events-none absolute inset-0 ledger-grid-bg opacity-[0.32]"
          aria-hidden="true"
        />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 py-16 lg:py-24 grid gap-12 lg:grid-cols-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <motion.h1
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="text-4xl sm:text-5xl lg:text-[54px] font-semibold tracking-[-0.03em] leading-[1.08] text-ink"
            >
              Before you buy it, know what it will really cost.
            </motion.h1>
            <p className="text-base sm:text-lg text-ink-secondary leading-relaxed max-w-xl">
              Calculate the real cost of owning anything — from laptops and smartphones to cars and
              household appliances.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button asChild size="lg">
                <Link to="/simulator">
                  Simulate a purchase
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link to="/simulator?template=ac">Explore an example</Link>
              </Button>
            </div>
            <div className="pt-4 border-t border-line flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-ink-muted">
              <span>Indian Rupee (₹) defaults</span>
              <span>Zero double-counting math</span>
              <span>No account required to simulate</span>
            </div>
          </div>

          {/* Live interactive preview card */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6"
          >
            <div className="ledger-card-elevated rounded-2xl p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-line">
                <div>
                  <p className="text-xs font-medium text-ink-muted">Live ownership preview</p>
                  <p className="text-sm font-semibold text-ink">{previewData.input.productName}</p>
                </div>
                <RiskBadge
                  score={previewData.regret.overallScore}
                  level={previewData.regret.riskLevel}
                />
              </div>

              {/* Preset & Horizon Switcher */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex rounded-lg border border-line bg-subtle p-0.5">
                  {(
                    [
                      { id: 'laptop', label: 'Laptop' },
                      { id: 'ac', label: 'Split AC' },
                      { id: 'motorcycle', label: 'Bike' },
                    ] as const
                  ).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedPresetId(p.id)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                        selectedPresetId === p.id
                          ? 'bg-surface text-ink shadow-[var(--shadow-xs)]'
                          : 'text-ink-secondary hover:text-ink'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 5].map((y) => (
                    <button
                      key={y}
                      type="button"
                      onClick={() => setYears(y)}
                      className={`h-7 px-2.5 rounded-md text-xs font-medium tabular-nums transition-colors cursor-pointer border ${
                        years === y
                          ? 'border-accent bg-accent-soft text-accent'
                          : 'border-line text-ink-secondary hover:text-ink'
                      }`}
                    >
                      {y}Y
                    </button>
                  ))}
                </div>
              </div>

              {/* Sticker vs Real Cost */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="rounded-xl bg-subtle p-3.5">
                  <p className="text-[11px] text-ink-muted">Sticker price</p>
                  <p className="mt-1 text-lg font-semibold tabular-nums text-ink">
                    {formatINR(b.purchasePrice)}
                  </p>
                </div>
                <div className="rounded-xl bg-accent-soft p-3.5 border border-accent/20">
                  <p className="text-[11px] text-accent font-medium">Net {years}-yr cost</p>
                  <p className="mt-1 text-lg font-semibold tabular-nums text-ink">
                    {formatINR(b.totalOwnershipCost)}
                  </p>
                </div>
                <div className="rounded-xl bg-subtle p-3.5 col-span-2 sm:col-span-1">
                  <p className="text-[11px] text-ink-muted">Monthly average</p>
                  <p className="mt-1 text-lg font-semibold tabular-nums text-ink">
                    {formatINR(previewData.result.averageMonthlyCost)}
                  </p>
                </div>
              </div>

              {/* Stacked ledger breakdown bar */}
              <div className="space-y-2.5">
                <div className="h-3 w-full overflow-hidden rounded-full bg-subtle flex">
                  <div
                    className="bg-ink transition-all duration-300"
                    style={{ width: `${(b.purchasePrice / maxBar) * 100}%` }}
                    title={`Purchase price: ${formatINR(b.purchasePrice)}`}
                  />
                  <div
                    className="bg-accent transition-all duration-300"
                    style={{ width: `${(b.electricity / maxBar) * 100}%` }}
                    title={`Electricity: ${formatINR(b.electricity)}`}
                  />
                  <div
                    className="bg-[#2f7d99] transition-all duration-300"
                    style={{
                      width: `${((b.maintenance + b.repairs + b.consumables) / maxBar) * 100}%`,
                    }}
                    title="Maintenance, repairs & consumables"
                  />
                  <div
                    className="bg-[#d97706] transition-all duration-300"
                    style={{
                      width: `${((b.insurance + b.accessories + b.financingInterest + b.otherRecurring) / maxBar) * 100}%`,
                    }}
                    title="Insurance, accessories & financing"
                  />
                </div>

                <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-ink-secondary">Electricity</span>
                    <span className="font-medium tabular-nums text-ink">
                      {formatINR(b.electricity)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-ink-secondary">Maint. & repairs</span>
                    <span className="font-medium tabular-nums text-ink">
                      {formatINR(b.maintenance + b.repairs)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-ink-secondary">Consumables & fees</span>
                    <span className="font-medium tabular-nums text-ink">
                      {formatINR(b.consumables + b.accessories + b.insurance + b.financingInterest + b.otherRecurring)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-positive">Est. resale credit</span>
                    <span className="font-medium tabular-nums text-positive">
                      −{formatINR(b.estimatedResaleValue)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-line flex items-center justify-between text-xs">
                <span className="text-ink-muted">
                  Editable example assumptions · Cost/use:{' '}
                  <strong className="text-ink tabular-nums">
                    {formatINR(previewData.result.costPerUse)}
                  </strong>
                </span>
                <Link
                  to={`/simulator?template=${selectedPresetId}`}
                  className="font-medium text-accent hover:underline"
                >
                  Open full model
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* WHY PURCHASE PRICE IS MISLEADING */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-20">
        <div className="max-w-2xl space-y-3 mb-10">
          <h2 className="text-3xl font-semibold tracking-tight text-ink">
            Why sticker price tells half the story
          </h2>
          <p className="text-ink-secondary leading-relaxed">
            A ₹42,000 air conditioner and a ₹65,000 air conditioner look ₹23,000 apart in the store.
            Five summers of electricity, servicing, and resale change the real ledger.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {[
            {
              title: 'Hidden operating bills',
              body: 'A 1.5-ton AC running 6 hours daily at ₹8.5/kWh consumes roughly ₹8,000–₹15,000 every year in electricity alone — easily exceeding the price gap between star ratings.',
              metric: 'Running cost share',
              example: 'Up to 60–110% of price over 5 yrs',
            },
            {
              title: 'Silent depreciation',
              body: 'Resale value drops fastest in the first 24 months for smartphones, laptops, and cars. Your real cost is the value lost plus what you spend keeping it running.',
              metric: 'Typical 3-yr value loss',
              example: '35%–65% depending on category',
            },
            {
              title: 'Low-usage penalty',
              body: 'An ₹18,000 purchase used 300 times costs ₹60 per use. Used 12 times, that same purchase quietly costs ₹1,500 every time you touch it.',
              metric: 'Efficiency lens',
              example: 'Measured as exact ₹ per use',
            },
          ].map((item) => (
            <div key={item.title} className="ledger-card rounded-xl p-6 flex flex-col justify-between gap-5">
              <div className="space-y-2">
                <h3 className="text-base font-semibold text-ink">{item.title}</h3>
                <p className="text-sm text-ink-secondary leading-relaxed">{item.body}</p>
              </div>
              <div className="pt-4 border-t border-line">
                <p className="text-[11px] text-ink-muted">{item.metric}</p>
                <p className="text-sm font-medium text-ink tabular-nums mt-0.5">{item.example}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="border-y border-line bg-surface">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-20">
          <div className="max-w-xl mb-12 space-y-2">
            <h2 className="text-3xl font-semibold tracking-tight text-ink">How BeforeYouBuy works</h2>
            <p className="text-ink-secondary">
              Move from sticker shock to an auditable financial model in three clear steps.
            </p>
          </div>
          <div className="grid gap-8 md:grid-cols-3">
            {[
              {
                step: '01',
                title: 'Enter product & running assumptions',
                desc: 'Start from scratch or load an editable Indian consumer template for laptops, ACs, bikes, cars, or appliances. Toggle only the expenses that apply.',
              },
              {
                step: '02',
                title: 'Inspect timeline & financial risks',
                desc: 'View 1, 2, 3, and 5-year projections, depreciation curves, sensitivity shocks, and a transparent 0–100 purchase risk breakdown.',
              },
              {
                step: '03',
                title: 'Compare alternatives & track reality',
                desc: 'Test Buy vs Rent or side-by-side scenarios. After buying, log real maintenance and repair bills to see how accurate your estimate was.',
              },
            ].map((s) => (
              <div key={s.step} className="space-y-3">
                <span className="inline-flex h-7 w-9 items-center justify-center rounded-md bg-accent-soft text-accent text-xs font-semibold tabular-nums">
                  {s.step}
                </span>
                <h3 className="text-base font-semibold text-ink">{s.title}</h3>
                <p className="text-sm text-ink-secondary leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURES GRID */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div className="space-y-2">
            <h2 className="text-3xl font-semibold tracking-tight text-ink">
              Every decision tool in one calm workspace
            </h2>
            <p className="text-ink-secondary">All powered by one deterministic calculation engine.</p>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { icon: Calculator, title: 'Purchase Simulator', desc: '5-step TCO engine with toggleable expense groups, EMI interest separation, and optional inflation adjustment.', to: '/simulator' },
            { icon: BarChart3, title: 'Ownership Timeline', desc: 'Instant Recharts projections across 1, 2, 3, and 5 years — switch between cumulative, annual, monthly, and resale views.', to: '/simulator' },
            { icon: Scale, title: 'Buy vs Rent Comparator', desc: 'Model down payment, loan interest, annual rent escalation, deposit opportunity cost, and exact break-even month.', to: '/compare/buy-vs-rent' },
            { icon: TrendingDown, title: 'Depreciation Models', desc: 'Compare straight-line, declining-balance, and custom depreciation curves with condition multipliers.', to: '/tools/depreciation' },
            { icon: Zap, title: 'Electricity Bill Builder', desc: 'Add multiple appliances with wattage, daily hours, and state ₹/kWh tariff to estimate monthly and 5-year bills.', to: '/tools/electricity' },
            { icon: GitCompare, title: 'Scenarios & What-If', desc: 'Compare optimistic, realistic, and pessimistic assumptions plus custom side-by-side product alternatives.', to: '/dashboard' },
            { icon: ShieldCheck, title: 'Transparent Risk Score', desc: 'Weighted 0–100 financial risk score across 8 measurable ratios — inspect every formula behind the number.', to: '/simulator' },
            { icon: ReceiptText, title: 'Real Expense Tracker', desc: 'Log actual repairs, maintenance, and bills post-purchase to compare predicted vs actual ownership cost.', to: '/my-purchases' },
          ].map((f) => (
            <Link
              key={f.title}
              to={f.to}
              className="ledger-card rounded-xl p-5 hover:border-line-strong transition-colors group flex flex-col gap-3"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-subtle text-accent border border-line">
                <f.icon className="h-4.5 w-4.5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-ink group-hover:text-accent transition-colors">
                  {f.title}
                </h3>
                <p className="mt-1 text-sm text-ink-secondary leading-relaxed">{f.desc}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* BUY VS RENT CALLOUT */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 pb-20">
        <div className="ledger-card rounded-2xl p-6 sm:p-10 grid gap-8 lg:grid-cols-12 items-center">
          <div className="lg:col-span-7 space-y-4">
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink">
              Not sure whether buying beats renting?
            </h2>
            <p className="text-sm sm:text-base text-ink-secondary leading-relaxed max-w-xl">
              Compare EMI interest, maintenance, insurance, and resale recovery against escalated
              monthly rent and locked security deposit opportunity cost. See the exact month buying
              breaks even — or whether renting leaves more cash in your bank.
            </p>
            <Button asChild variant="outline">
              <Link to="/compare/buy-vs-rent">
                Open Buy vs Rent calculator
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
          <div className="lg:col-span-5 space-y-3 rounded-xl bg-subtle p-5 border border-line text-sm">
            <div className="flex justify-between pb-2.5 border-b border-line">
              <span className="text-ink-secondary">Example: ₹12L car (3 yrs, 9.5% loan)</span>
              <span className="font-medium tabular-nums text-ink">Illustrative</span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-secondary">Resale-adjusted buy cost</span>
              <span className="font-semibold tabular-nums text-ink">₹8,72,000+</span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-secondary">Renting at ₹22k/mo (+5%/yr)</span>
              <span className="font-semibold tabular-nums text-ink">₹8,61,000</span>
            </div>
            <p className="pt-2 border-t border-line text-xs text-ink-muted">
              Every assumption — down payment, resale %, deposit rate — is editable inside the tool.
            </p>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="border-t border-line bg-surface">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 py-20">
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink mb-8">
            Frequently asked questions
          </h2>
          <div className="divide-y divide-line border-y border-line">
            {FAQS.map((item, idx) => {
              const open = openFaq === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(open ? null : idx)}
                    className="w-full py-4.5 flex items-center justify-between gap-4 text-left cursor-pointer"
                  >
                    <span className="text-sm sm:text-base font-medium text-ink">{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-ink-muted transition-transform ${
                        open ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {open && (
                    <p className="pb-5 text-sm text-ink-secondary leading-relaxed">{item.a}</p>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-14 text-center space-y-4">
            <h3 className="text-xl font-semibold text-ink">Ready to test your next purchase?</h3>
            <p className="text-sm text-ink-secondary">
              Run an instant simulation in under two minutes — no credit card, no sign-up wall.
            </p>
            <Button asChild size="lg">
              <Link to="/simulator">
                Simulate a purchase
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
