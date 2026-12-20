import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  Save,
  Download,
  FileSpreadsheet,
  Check,
  Sparkles,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  calculateOwnership,
  calculateRegretAnalysis,
  calculateSensitivity,
  type OwnershipInput,
  type ProductCategory,
  type DepreciationModel,
  type UsageFrequencyMode,
} from '@engine/index';
import { SIMULATION_TEMPLATES } from '@/constants/templates';
import { simulationsApi, ApiError } from '@/services/api';
import { useAppStore } from '@/store/useAppStore';
import {
  Button,
  Field,
  Input,
  NativeSelect,
  Switch,
  Textarea,
} from '@/components/ui/primitives';
import { NoticeBanner, PageHeader, RiskBadge } from '@/components/common/Shared';
import {
  OwnershipTimelinePanel,
  RegretAnalysisPanel,
  SensitivityPanel,
} from '@/components/simulator/OwnershipCharts';
import { CATEGORY_LABELS, formatINR } from '@/utils/format';
import { downloadSimulationCsv, downloadSimulationPdf } from '@/utils/export';
import { cn } from '@/lib/utils';

const STEPS = [
  { id: 1, label: 'Product' },
  { id: 2, label: 'Running costs' },
  { id: 3, label: 'Depreciation' },
  { id: 4, label: 'Usage' },
  { id: 5, label: 'Results' },
];

export function SimulatorPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAppStore();

  const initialTemplate = useMemo(() => {
    const id = searchParams.get('template');
    return SIMULATION_TEMPLATES.find((t) => t.id === id) ?? SIMULATION_TEMPLATES[0];
  }, [searchParams]);

  const [step, setStep] = useState(1);
  const [dirty, setDirty] = useState(false);
  const [brand, setBrand] = useState('');
  const [description, setDescription] = useState('');
  const [plannedDate, setPlannedDate] = useState('');
  const [form, setForm] = useState<OwnershipInput>(() =>
    JSON.parse(JSON.stringify(initialTemplate.input))
  );

  // Protect against accidental tab close with unsaved changes
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);

  // Apply user default electricity tariff if logged in and starting fresh
  useEffect(() => {
    if (user?.profile?.defaultElectricityTariff && !searchParams.get('template')) {
      setForm((prev) => ({
        ...prev,
        runningExpenses: {
          ...prev.runningExpenses,
          electricity: {
            ...prev.runningExpenses.electricity,
            pricePerKwh: user.profile.defaultElectricityTariff,
          },
        },
        depreciationInfo: {
          ...prev.depreciationInfo,
          annualInflationRate: user.preferences?.inflationRate ?? prev.depreciationInfo.annualInflationRate,
        },
      }));
    }
  }, [user, searchParams]);

  const updateForm = (updater: (prev: OwnershipInput) => OwnershipInput) => {
    setDirty(true);
    setForm(updater);
  };

  const applyTemplate = (templateId: string) => {
    const tpl = SIMULATION_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;
    setForm(JSON.parse(JSON.stringify(tpl.input)));
    setBrand('');
    setDescription('');
    setDirty(false);
    toast.success(`Loaded "${tpl.label}" example assumptions (editable)`);
  };

  const result = useMemo(() => calculateOwnership(form), [form]);
  const regret = useMemo(
    () =>
      calculateRegretAnalysis({
        ownershipInput: form,
        ownershipResult: result,
        monthlyIncome: user?.profile?.monthlyIncome,
      }),
    [form, result, user?.profile?.monthlyIncome]
  );
  const sensitivity = useMemo(() => calculateSensitivity(form), [form]);

  const saveMutation = useMutation({
    mutationFn: () =>
      simulationsApi.create({
        ...form,
        productName: form.productName?.trim() || 'Untitled purchase',
        brand: brand.trim() || undefined,
        description: description.trim() || undefined,
        plannedPurchaseDate: plannedDate || undefined,
        status: 'saved',
      }),
    onSuccess: (created) => {
      setDirty(false);
      queryClient.invalidateQueries({ queryKey: ['simulations'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-overview'] });
      toast.success('Simulation saved');
      navigate(`/simulations/${created._id}`);
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : 'Could not save simulation');
    },
  });

  const handleSave = () => {
    if (!form.productName?.trim()) {
      setStep(1);
      toast.error('Enter a product name before saving');
      return;
    }
    if (!user) {
      toast.info('Sign in to save your simulation');
      navigate('/login', { state: { from: '/simulator' } });
      return;
    }
    saveMutation.mutate();
  };

  const b = result.breakdown;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Purchase Simulator"
        description="Estimate the true cost of owning a product across electricity, maintenance, repairs, financing, and depreciation."
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => downloadSimulationCsv(form.productName || 'purchase', form, result, regret)}
            >
              <FileSpreadsheet className="h-4 w-4" />
              CSV
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => downloadSimulationPdf(form.productName || 'purchase', form, result, regret)}
            >
              <Download className="h-4 w-4" />
              PDF
            </Button>
            <Button size="sm" onClick={handleSave} disabled={saveMutation.isPending}>
              <Save className="h-4 w-4" />
              {saveMutation.isPending ? 'Saving...' : 'Save simulation'}
            </Button>
          </>
        }
      />

      {/* Quick Templates */}
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 text-xs text-ink-muted">
          <Sparkles className="h-3.5 w-3.5 text-accent" />
          <span>Load an editable example template:</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {SIMULATION_TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => applyTemplate(tpl.id)}
              className="rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink-secondary hover:text-ink hover:border-line-strong transition-colors cursor-pointer"
            >
              {tpl.label}
            </button>
          ))}
        </div>
      </div>

      {/* Stepper */}
      <div className="ledger-card rounded-xl p-2 flex flex-wrap gap-1">
        {STEPS.map((s) => {
          const active = step === s.id;
          const completed = step > s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setStep(s.id)}
              className={cn(
                'flex-1 min-w-[100px] flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition-colors cursor-pointer',
                active
                  ? 'bg-accent text-accent-ink'
                  : completed
                    ? 'bg-accent-soft/60 text-accent hover:bg-accent-soft'
                    : 'text-ink-secondary hover:bg-subtle hover:text-ink'
              )}
            >
              <span className="inline-flex h-4.5 w-4.5 items-center justify-center rounded-full border border-current/30 text-[10px] tabular-nums">
                {completed ? <Check className="h-3 w-3" /> : s.id}
              </span>
              {s.label}
            </button>
          );
        })}
      </div>

      {/* Main Split Grid */}
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        <div className={cn(step === 5 ? 'lg:col-span-12 space-y-6' : 'lg:col-span-8 space-y-5')}>
          {step === 1 && (
            <div className="ledger-card rounded-xl p-6 space-y-5">
              <div>
                <h2 className="text-base font-semibold text-ink">Step 1: Product information</h2>
                <p className="text-xs text-ink-muted">
                  Describe the purchase and your expected ownership duration.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Product name">
                  <Input
                    value={form.productName ?? ''}
                    onChange={(e) => updateForm((p) => ({ ...p, productName: e.target.value }))}
                    placeholder="e.g., Dell XPS 13 or 1.5T Split AC"
                  />
                </Field>
                <Field label="Category">
                  <NativeSelect
                    value={form.category}
                    onChange={(e) =>
                      updateForm((p) => ({ ...p, category: e.target.value as ProductCategory }))
                    }
                  >
                    {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </NativeSelect>
                </Field>
                <Field label="Purchase price" prefix="₹">
                  <Input
                    type="number"
                    min={0}
                    value={form.purchasePrice}
                    onChange={(e) =>
                      updateForm((p) => ({ ...p, purchasePrice: Number(e.target.value) || 0 }))
                    }
                  />
                </Field>
                <Field label="Planned purchase date (optional)">
                  <Input
                    type="date"
                    value={plannedDate}
                    onChange={(e) => setPlannedDate(e.target.value)}
                  />
                </Field>
                <Field
                  label="Expected ownership duration"
                  suffix="yrs"
                  tooltip="How long you plan to keep this product before selling or replacing it."
                >
                  <Input
                    type="number"
                    step={0.5}
                    min={0.5}
                    max={20}
                    value={form.ownershipDurationYears}
                    onChange={(e) =>
                      updateForm((p) => ({
                        ...p,
                        ownershipDurationYears: Math.max(0.5, Number(e.target.value) || 1),
                      }))
                    }
                  />
                </Field>
                <Field label="Brand (optional)">
                  <Input
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    placeholder="e.g., LG, Honda, Apple"
                  />
                </Field>
              </div>
              <Field label="Notes or description (optional)">
                <Textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Why are you considering this model? Any warranty or discount terms?"
                />
              </Field>
            </div>
          )}

          {step === 2 && (
            <div className="ledger-card rounded-xl p-6 space-y-5">
              <div>
                <h2 className="text-base font-semibold text-ink">Step 2: Running & financing expenses</h2>
                <p className="text-xs text-ink-muted">
                  Enable only the expense categories that actually apply to this product.
                </p>
              </div>

              {/* Electricity */}
              <div className="rounded-xl border border-line p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-ink">Electricity consumption</p>
                    <p className="text-xs text-ink-muted">Calculated using actual kWh = (W × h) / 1000</p>
                  </div>
                  <Switch
                    checked={form.runningExpenses.electricity.enabled}
                    onCheckedChange={(checked) =>
                      updateForm((p) => ({
                        ...p,
                        runningExpenses: {
                          ...p.runningExpenses,
                          electricity: { ...p.runningExpenses.electricity, enabled: checked },
                        },
                      }))
                    }
                  />
                </div>
                {form.runningExpenses.electricity.enabled && (
                  <div className="grid gap-3 sm:grid-cols-4 pt-2 border-t border-line">
                    <Field label="Wattage" suffix="W">
                      <Input
                        type="number"
                        min={0}
                        value={form.runningExpenses.electricity.wattageWatts}
                        onChange={(e) =>
                          updateForm((p) => ({
                            ...p,
                            runningExpenses: {
                              ...p.runningExpenses,
                              electricity: {
                                ...p.runningExpenses.electricity,
                                wattageWatts: Number(e.target.value) || 0,
                              },
                            },
                          }))
                        }
                      />
                    </Field>
                    <Field label="Hours / day" suffix="h">
                      <Input
                        type="number"
                        min={0}
                        max={24}
                        step={0.5}
                        value={form.runningExpenses.electricity.dailyUsageHours}
                        onChange={(e) =>
                          updateForm((p) => ({
                            ...p,
                            runningExpenses: {
                              ...p.runningExpenses,
                              electricity: {
                                ...p.runningExpenses.electricity,
                                dailyUsageHours: Number(e.target.value) || 0,
                              },
                            },
                          }))
                        }
                      />
                    </Field>
                    <Field label="Days / week">
                      <Input
                        type="number"
                        min={0}
                        max={7}
                        value={form.runningExpenses.electricity.daysPerWeek ?? form.usageInfo.daysPerWeek}
                        onChange={(e) =>
                          updateForm((p) => ({
                            ...p,
                            runningExpenses: {
                              ...p.runningExpenses,
                              electricity: {
                                ...p.runningExpenses.electricity,
                                daysPerWeek: Number(e.target.value) || 0,
                              },
                            },
                          }))
                        }
                      />
                    </Field>
                    <Field label="Tariff" prefix="₹" suffix="/kWh">
                      <Input
                        type="number"
                        min={0}
                        step={0.5}
                        value={form.runningExpenses.electricity.pricePerKwh}
                        onChange={(e) =>
                          updateForm((p) => ({
                            ...p,
                            runningExpenses: {
                              ...p.runningExpenses,
                              electricity: {
                                ...p.runningExpenses.electricity,
                                pricePerKwh: Number(e.target.value) || 0,
                              },
                            },
                          }))
                        }
                      />
                    </Field>
                  </div>
                )}
              </div>

              {/* Recurring Expense Toggles */}
              <div className="grid gap-3 sm:grid-cols-2">
                {(
                  [
                    { key: 'monthlyMaintenance', label: 'Monthly maintenance', suffix: '/mo' },
                    { key: 'annualMaintenance', label: 'Annual maintenance', suffix: '/yr' },
                    { key: 'repairs', label: 'Expected repairs', suffix: '/yr' },
                    { key: 'accessories', label: 'Accessories & setup', suffix: 'once' },
                    { key: 'consumables', label: 'Consumables / fuel', suffix: '/mo' },
                    { key: 'insurance', label: 'Insurance', suffix: '/yr' },
                    { key: 'otherRecurring', label: 'Other recurring', suffix: '/mo' },
                  ] as const
                ).map((item) => {
                  const cfg = form.runningExpenses[item.key];
                  return (
                    <div key={item.key} className="rounded-xl border border-line p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-ink">{item.label}</span>
                        <Switch
                          checked={cfg.enabled}
                          onCheckedChange={(checked) =>
                            updateForm((p) => ({
                              ...p,
                              runningExpenses: {
                                ...p.runningExpenses,
                                [item.key]: { ...p.runningExpenses[item.key], enabled: checked },
                              },
                            }))
                          }
                        />
                      </div>
                      {cfg.enabled && (
                        <div className="relative flex items-center">
                          <span className="pointer-events-none absolute left-3 text-xs text-ink-muted">₹</span>
                          <Input
                            type="number"
                            min={0}
                            className="pl-7 pr-14"
                            value={cfg.amount}
                            onChange={(e) =>
                              updateForm((p) => ({
                                ...p,
                                runningExpenses: {
                                  ...p.runningExpenses,
                                  [item.key]: {
                                    ...p.runningExpenses[item.key],
                                    amount: Number(e.target.value) || 0,
                                  },
                                },
                              }))
                            }
                          />
                          <span className="pointer-events-none absolute right-3 text-xs text-ink-muted">
                            {item.suffix}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Financing / EMI */}
              <div className="rounded-xl border border-line p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-ink">EMI / Financing</p>
                    <p className="text-xs text-ink-muted">
                      Only loan interest and processing fees are added to TCO (principal is never double-counted).
                    </p>
                  </div>
                  <Switch
                    checked={Boolean(form.runningExpenses.financing?.enabled)}
                    onCheckedChange={(checked) =>
                      updateForm((p) => ({
                        ...p,
                        runningExpenses: {
                          ...p.runningExpenses,
                          financing: {
                            downPayment: p.runningExpenses.financing?.downPayment ?? Math.round(p.purchasePrice * 0.25),
                            annualInterestRate: p.runningExpenses.financing?.annualInterestRate ?? 12,
                            loanDurationMonths: p.runningExpenses.financing?.loanDurationMonths ?? 24,
                            processingFee: p.runningExpenses.financing?.processingFee ?? 0,
                            enabled: checked,
                          },
                        },
                      }))
                    }
                  />
                </div>
                {form.runningExpenses.financing?.enabled && (
                  <div className="grid gap-3 sm:grid-cols-4 pt-2 border-t border-line">
                    <Field label="Down payment" prefix="₹">
                      <Input
                        type="number"
                        min={0}
                        value={form.runningExpenses.financing.downPayment}
                        onChange={(e) =>
                          updateForm((p) => ({
                            ...p,
                            runningExpenses: {
                              ...p.runningExpenses,
                              financing: {
                                ...p.runningExpenses.financing!,
                                downPayment: Number(e.target.value) || 0,
                              },
                            },
                          }))
                        }
                      />
                    </Field>
                    <Field label="Interest rate" suffix="% p.a.">
                      <Input
                        type="number"
                        min={0}
                        step={0.1}
                        value={form.runningExpenses.financing.annualInterestRate}
                        onChange={(e) =>
                          updateForm((p) => ({
                            ...p,
                            runningExpenses: {
                              ...p.runningExpenses,
                              financing: {
                                ...p.runningExpenses.financing!,
                                annualInterestRate: Number(e.target.value) || 0,
                              },
                            },
                          }))
                        }
                      />
                    </Field>
                    <Field label="Tenure" suffix="mo">
                      <Input
                        type="number"
                        min={1}
                        max={360}
                        value={form.runningExpenses.financing.loanDurationMonths}
                        onChange={(e) =>
                          updateForm((p) => ({
                            ...p,
                            runningExpenses: {
                              ...p.runningExpenses,
                              financing: {
                                ...p.runningExpenses.financing!,
                                loanDurationMonths: Number(e.target.value) || 0,
                              },
                            },
                          }))
                        }
                      />
                    </Field>
                    <Field label="Processing fee" prefix="₹">
                      <Input
                        type="number"
                        min={0}
                        value={form.runningExpenses.financing.processingFee ?? 0}
                        onChange={(e) =>
                          updateForm((p) => ({
                            ...p,
                            runningExpenses: {
                              ...p.runningExpenses,
                              financing: {
                                ...p.runningExpenses.financing!,
                                processingFee: Number(e.target.value) || 0,
                              },
                            },
                          }))
                        }
                      />
                    </Field>
                    <div className="sm:col-span-4 text-xs text-ink-secondary tabular-nums bg-subtle rounded-lg px-3 py-2">
                      Estimated EMI: <strong className="text-ink">{formatINR(result.monthlyEmi)}/month</strong> · Loan principal:{' '}
                      <strong className="text-ink">{formatINR(result.loanPrincipal)}</strong>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="ledger-card rounded-xl p-6 space-y-5">
              <div>
                <h2 className="text-base font-semibold text-ink">Step 3: Ownership & depreciation assumptions</h2>
                <p className="text-xs text-ink-muted">
                  Resale value is deducted once from gross spend. Depreciation is reported separately.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Useful lifespan" suffix="yrs">
                  <Input
                    type="number"
                    min={0.5}
                    step={0.5}
                    value={form.usefulLifespanYears}
                    onChange={(e) =>
                      updateForm((p) => ({
                        ...p,
                        usefulLifespanYears: Math.max(0.5, Number(e.target.value) || 1),
                      }))
                    }
                  />
                </Field>
                <Field label="Depreciation model">
                  <NativeSelect
                    value={form.depreciationInfo.model}
                    onChange={(e) =>
                      updateForm((p) => ({
                        ...p,
                        depreciationInfo: {
                          ...p.depreciationInfo,
                          model: e.target.value as DepreciationModel,
                        },
                      }))
                    }
                  >
                    <option value="straight_line">Straight-line (hits target resale %)</option>
                    <option value="declining_balance">Declining-balance (annual % drop)</option>
                  </NativeSelect>
                </Field>
                <Field
                  label="Expected resale % at exit"
                  suffix="%"
                  tooltip="Used directly for straight-line depreciation at the end of your ownership window."
                >
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    value={form.depreciationInfo.resalePercent}
                    onChange={(e) =>
                      updateForm((p) => ({
                        ...p,
                        depreciationInfo: {
                          ...p.depreciationInfo,
                          resalePercent: Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                        },
                      }))
                    }
                  />
                </Field>
                <Field
                  label="Annual depreciation rate"
                  suffix="% p.a."
                  tooltip="Used for declining-balance projections year over year."
                >
                  <Input
                    type="number"
                    min={0}
                    max={95}
                    value={form.depreciationInfo.annualDepreciationRate}
                    onChange={(e) =>
                      updateForm((p) => ({
                        ...p,
                        depreciationInfo: {
                          ...p.depreciationInfo,
                          annualDepreciationRate: Math.min(95, Math.max(0, Number(e.target.value) || 0)),
                        },
                      }))
                    }
                  />
                </Field>
                <Field label="Annual inflation assumption" suffix="% p.a.">
                  <Input
                    type="number"
                    min={0}
                    max={30}
                    step={0.5}
                    value={form.depreciationInfo.annualInflationRate}
                    onChange={(e) =>
                      updateForm((p) => ({
                        ...p,
                        depreciationInfo: {
                          ...p.depreciationInfo,
                          annualInflationRate: Math.min(30, Math.max(0, Number(e.target.value) || 0)),
                        },
                      }))
                    }
                  />
                </Field>
                <div className="flex items-center justify-between rounded-xl border border-line p-3.5">
                  <div>
                    <p className="text-sm font-medium text-ink">Adjust for inflation</p>
                    <p className="text-xs text-ink-muted">Escalate future running costs yearly</p>
                  </div>
                  <Switch
                    checked={Boolean(form.depreciationInfo.adjustForInflation)}
                    onCheckedChange={(checked) =>
                      updateForm((p) => ({
                        ...p,
                        depreciationInfo: { ...p.depreciationInfo, adjustForInflation: checked },
                      }))
                    }
                  />
                </div>
              </div>
              <NoticeBanner>
                Resale value estimates ({formatINR(b.estimatedResaleValue)} at {form.ownershipDurationYears} yrs) are mathematical projections from your chosen model, not guaranteed secondary-market prices.
              </NoticeBanner>
            </div>
          )}

          {step === 4 && (
            <div className="ledger-card rounded-xl p-6 space-y-5">
              <div>
                <h2 className="text-base font-semibold text-ink">Step 4: Expected usage</h2>
                <p className="text-xs text-ink-muted">
                  Accurate usage turns a sticker price into an honest cost per use.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Usage frequency basis">
                  <NativeSelect
                    value={form.usageInfo.frequencyMode}
                    onChange={(e) =>
                      updateForm((p) => ({
                        ...p,
                        usageInfo: {
                          ...p.usageInfo,
                          frequencyMode: e.target.value as UsageFrequencyMode,
                        },
                      }))
                    }
                  >
                    <option value="daily">Daily (from days/week)</option>
                    <option value="weekly">Custom uses per year</option>
                    <option value="monthly">Monthly sessions (× 12/yr)</option>
                    <option value="annual">Annual uses</option>
                    <option value="total_lifetime">Total expected uses over duration</option>
                  </NativeSelect>
                </Field>
                <Field label="Days used per week" suffix="days">
                  <Input
                    type="number"
                    min={0}
                    max={7}
                    value={form.usageInfo.daysPerWeek}
                    onChange={(e) =>
                      updateForm((p) => ({
                        ...p,
                        usageInfo: {
                          ...p.usageInfo,
                          daysPerWeek: Math.min(7, Math.max(0, Number(e.target.value) || 0)),
                        },
                      }))
                    }
                  />
                </Field>
                <Field label="Average hours used per day" suffix="hrs">
                  <Input
                    type="number"
                    min={0}
                    max={24}
                    step={0.5}
                    value={form.usageInfo.hoursPerDay}
                    onChange={(e) =>
                      updateForm((p) => ({
                        ...p,
                        usageInfo: {
                          ...p.usageInfo,
                          hoursPerDay: Math.min(24, Math.max(0, Number(e.target.value) || 0)),
                        },
                      }))
                    }
                  />
                </Field>
                {form.usageInfo.frequencyMode !== 'daily' &&
                  form.usageInfo.frequencyMode !== 'total_lifetime' && (
                    <Field label="Expected uses per year" suffix="uses/yr">
                      <Input
                        type="number"
                        min={0}
                        value={form.usageInfo.expectedUsesPerYear ?? 0}
                        onChange={(e) =>
                          updateForm((p) => ({
                            ...p,
                            usageInfo: {
                              ...p.usageInfo,
                              expectedUsesPerYear: Number(e.target.value) || 0,
                            },
                          }))
                        }
                      />
                    </Field>
                  )}
                {form.usageInfo.frequencyMode === 'total_lifetime' && (
                  <Field label="Total expected uses">
                    <Input
                      type="number"
                      min={0}
                      value={form.usageInfo.expectedTotalUses ?? 0}
                      onChange={(e) =>
                        updateForm((p) => ({
                          ...p,
                          usageInfo: {
                            ...p.usageInfo,
                            expectedTotalUses: Number(e.target.value) || 0,
                          },
                        }))
                      }
                    />
                  </Field>
                )}
              </div>
              <div className="rounded-xl bg-subtle p-4 flex flex-wrap items-center justify-between gap-4 border border-line">
                <div>
                  <p className="text-xs text-ink-muted">Total expected uses ({form.ownershipDurationYears} yrs)</p>
                  <p className="text-xl font-semibold tabular-nums text-ink">
                    {result.totalExpectedUses.toLocaleString('en-IN')} uses
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-ink-muted">Estimated cost per use</p>
                  <p className="text-xl font-semibold tabular-nums text-accent">
                    {formatINR(result.costPerUse, true)}
                  </p>
                </div>
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-6">
              {result.warnings.length > 0 && (
                <NoticeBanner tone="warning">
                  {result.warnings.map((w, i) => (
                    <div key={i}>{w}</div>
                  ))}
                </NoticeBanner>
              )}

              {/* Summary KPIs */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="ledger-card rounded-xl p-4">
                  <p className="text-xs text-ink-muted">Initial purchase price</p>
                  <p className="mt-1 text-2xl font-semibold tabular-nums text-ink">
                    {formatINR(b.purchasePrice)}
                  </p>
                </div>
                <div className="ledger-card rounded-xl p-4 border-accent/40 bg-accent-soft/30">
                  <p className="text-xs text-accent font-medium">
                    Total ownership cost ({result.ownershipDurationYears} yrs)
                  </p>
                  <p className="mt-1 text-2xl font-semibold tabular-nums text-ink">
                    {formatINR(b.totalOwnershipCost)}
                  </p>
                </div>
                <div className="ledger-card rounded-xl p-4">
                  <p className="text-xs text-ink-muted">Monthly average cost</p>
                  <p className="mt-1 text-2xl font-semibold tabular-nums text-ink">
                    {formatINR(result.averageMonthlyCost)}
                  </p>
                </div>
                <div className="ledger-card rounded-xl p-4">
                  <p className="text-xs text-ink-muted">Cost per day / use</p>
                  <p className="mt-1 text-lg font-semibold tabular-nums text-ink">
                    {formatINR(result.costPerDay)}/day
                  </p>
                  <p className="text-xs tabular-nums text-ink-secondary">
                    {formatINR(result.costPerUse, true)}/use
                  </p>
                </div>
              </div>

              {/* Complete 12-item Breakdown */}
              <div className="ledger-card rounded-xl p-5">
                <h3 className="text-sm font-semibold text-ink mb-4">Complete cost ledger</h3>
                <div className="grid gap-x-8 gap-y-2 sm:grid-cols-2 text-sm tabular-nums">
                  {[
                    ['Initial purchase price', b.purchasePrice],
                    ['Total electricity cost', b.electricity],
                    ['Total maintenance cost', b.maintenance],
                    ['Total repair cost', b.repairs],
                    ['Total accessories', b.accessories],
                    ['Consumables / fuel', b.consumables],
                    ['Total insurance cost', b.insurance],
                    ['Financing interest & fees', b.financingInterest + b.financingProcessingFee],
                    ['Other recurring expenses', b.otherRecurring],
                    ['Gross total spend', b.grossTotalSpend],
                    ['Less: Estimated resale value', -b.estimatedResaleValue],
                    ['Net Total Ownership Cost (TCO)', b.totalOwnershipCost],
                  ].map(([label, val], idx) => (
                    <div
                      key={String(label)}
                      className={cn(
                        'flex justify-between py-2 border-b border-line',
                        idx === 11 && 'font-semibold text-ink border-b-0 text-base'
                      )}
                    >
                      <span className={idx === 10 ? 'text-positive' : 'text-ink-secondary'}>
                        {label}
                      </span>
                      <span className={idx === 10 ? 'text-positive font-medium' : 'text-ink'}>
                        {Number(val) < 0 ? `−${formatINR(Math.abs(Number(val)))}` : formatINR(Number(val))}
                      </span>
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-xs text-ink-muted">
                  Depreciation loss (reported separately, never double-counted):{' '}
                  <strong className="text-ink tabular-nums">{formatINR(b.depreciationLoss)}</strong> ·
                  Running & financing costs add{' '}
                  <strong className="text-ink tabular-nums">{result.hiddenCostRatio}%</strong> above sticker price.
                </p>
              </div>

              <OwnershipTimelinePanel result={result} />
              <RegretAnalysisPanel regret={regret} />
              <SensitivityPanel sensitivity={sensitivity} />

              {/* Explicit Assumptions */}
              <div className="ledger-card rounded-xl p-5">
                <h3 className="text-sm font-semibold text-ink mb-2">Calculation assumptions</h3>
                <ul className="list-disc pl-5 space-y-1 text-xs text-ink-secondary">
                  {result.assumptions.map((a, idx) => (
                    <li key={idx}>{a}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* Step Navigation */}
          <div className="flex items-center justify-between pt-2">
            <Button
              variant="outline"
              disabled={step === 1}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
            {step < 5 ? (
              <Button onClick={() => setStep((s) => Math.min(5, s + 1))}>
                {step === 4 ? 'View full results' : 'Next step'}
                <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button onClick={handleSave} disabled={saveMutation.isPending}>
                <Save className="h-4 w-4" />
                {saveMutation.isPending ? 'Saving...' : 'Save simulation'}
              </Button>
            )}
          </div>
        </div>

        {/* Sticky Live Summary Sidebar on Steps 1-4 */}
        {step < 5 && (
          <aside className="lg:col-span-4 lg:sticky lg:top-20 ledger-card rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-line">
              <span className="text-xs font-medium text-ink-muted">Live estimate</span>
              <RiskBadge score={regret.overallScore} level={regret.riskLevel} />
            </div>

            <div>
              <p className="text-xs text-ink-muted">
                Net TCO ({result.ownershipDurationYears} yrs)
              </p>
              <p className="text-3xl font-semibold tracking-tight tabular-nums text-ink mt-0.5">
                {formatINR(b.totalOwnershipCost)}
              </p>
              <p className="text-xs text-ink-secondary tabular-nums mt-1">
                {formatINR(result.averageMonthlyCost)}/mo · {formatINR(result.costPerDay)}/day
              </p>
            </div>

            <div className="space-y-2 pt-3 border-t border-line text-xs tabular-nums">
              <div className="flex justify-between">
                <span className="text-ink-secondary">Purchase price</span>
                <span className="text-ink font-medium">{formatINR(b.purchasePrice)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-secondary">Electricity</span>
                <span className="text-ink">{formatINR(b.electricity)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-secondary">Maintenance & repairs</span>
                <span className="text-ink">{formatINR(b.maintenance + b.repairs)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-secondary">Other & financing</span>
                <span className="text-ink">
                  {formatINR(
                    b.accessories +
                      b.consumables +
                      b.insurance +
                      b.financingInterest +
                      b.financingProcessingFee +
                      b.otherRecurring
                  )}
                </span>
              </div>
              <div className="flex justify-between pt-1.5 border-t border-line text-positive">
                <span>Est. resale value</span>
                <span className="font-medium">−{formatINR(b.estimatedResaleValue)}</span>
              </div>
            </div>

            <div className="pt-3 border-t border-line text-xs text-ink-secondary flex justify-between">
              <span>Cost per use</span>
              <span className="font-semibold text-accent tabular-nums">
                {formatINR(result.costPerUse, true)}
              </span>
            </div>

            <Button className="w-full" variant="outline" size="sm" onClick={() => setStep(5)}>
              Inspect full report & charts
            </Button>
          </aside>
        )}
      </div>
    </div>
  );
}
