import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import {
  ArrowLeft,
  Download,
  FileSpreadsheet,
  Share2,
  Copy,
  Trash2,
  Plus,
  ShoppingBag,
  GitCompare,
  Link2Off,
} from 'lucide-react';
import { toast } from 'sonner';
import { calculateSensitivity } from '@engine/index';
import { purchasesApi, scenariosApi, simulationsApi, ApiError } from '@/services/api';
import {
  Badge,
  Button,
  Field,
  Input,
  NativeSelect,
  Skeleton,
} from '@/components/ui/primitives';
import { ConfirmDialog, PageHeader, RiskBadge, StatCard } from '@/components/common/Shared';
import {
  OwnershipTimelinePanel,
  RegretAnalysisPanel,
  SensitivityPanel,
} from '@/components/simulator/OwnershipCharts';
import { CATEGORY_LABELS, STATUS_LABELS, formatINR, formatINRCompact } from '@/utils/format';
import { downloadSimulationCsv, downloadSimulationPdf } from '@/utils/export';
import type { SimulationStatus } from '@/types/api';

export function SimulationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [showScenarioModal, setShowScenarioModal] = useState(false);
  const [scenarioName, setScenarioName] = useState('Budget Alternative');
  const [scenarioPrice, setScenarioPrice] = useState<number>(0);
  const [scenarioYears, setScenarioYears] = useState<number>(3);
  const [scenarioResalePct, setScenarioResalePct] = useState<number>(35);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const simQuery = useQuery({
    queryKey: ['simulation', id],
    queryFn: () => simulationsApi.get(id!),
    enabled: Boolean(id),
  });

  const scenariosQuery = useQuery({
    queryKey: ['scenarios', id],
    queryFn: () => scenariosApi.list(id!),
    enabled: Boolean(id),
  });

  const sim = simQuery.data;
  const scenarios = scenariosQuery.data ?? [];

  const ownershipInput = useMemo(() => {
    if (!sim) return null;
    return {
      productName: sim.productName,
      category: sim.category,
      purchasePrice: sim.purchasePrice,
      ownershipDurationYears: sim.ownershipDurationYears,
      usefulLifespanYears: sim.usefulLifespanYears,
      runningExpenses: sim.runningExpenses,
      depreciationInfo: sim.depreciationInfo,
      usageInfo: sim.usageInfo,
    };
  }, [sim]);

  const sensitivity = useMemo(
    () => (ownershipInput ? calculateSensitivity(ownershipInput) : null),
    [ownershipInput]
  );

  const statusMutation = useMutation({
    mutationFn: (status: SimulationStatus) => simulationsApi.update(id!, { status }),
    onSuccess: () => {
      toast.success('Status updated');
      queryClient.invalidateQueries({ queryKey: ['simulation', id] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-overview'] });
    },
  });

  const shareEnableMutation = useMutation({
    mutationFn: () => simulationsApi.enableShare(id!),
    onSuccess: (data) => {
      const shareUrl = `${window.location.origin}/share/${data.shareId}`;
      navigator.clipboard?.writeText(shareUrl).catch(() => {});
      toast.success('Shareable report link enabled & copied to clipboard');
      queryClient.invalidateQueries({ queryKey: ['simulation', id] });
    },
  });

  const shareRevokeMutation = useMutation({
    mutationFn: () => simulationsApi.revokeShare(id!),
    onSuccess: () => {
      toast.success('Public link revoked');
      queryClient.invalidateQueries({ queryKey: ['simulation', id] });
    },
  });

  const addScenarioMutation = useMutation({
    mutationFn: () =>
      scenariosApi.create({
        simulationId: id!,
        scenarioName: scenarioName.trim() || 'Alternative',
        assumptions: {
          ...ownershipInput!,
          productName: scenarioName.trim() || ownershipInput!.productName,
          purchasePrice: scenarioPrice || ownershipInput!.purchasePrice,
          ownershipDurationYears: scenarioYears || ownershipInput!.ownershipDurationYears,
          depreciationInfo: {
            ...ownershipInput!.depreciationInfo,
            resalePercent: scenarioResalePct,
          },
        },
      }),
    onSuccess: () => {
      toast.success('Scenario created');
      setShowScenarioModal(false);
      queryClient.invalidateQueries({ queryKey: ['scenarios', id] });
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Failed to create scenario'),
  });

  const deleteScenarioMutation = useMutation({
    mutationFn: (scenarioId: string) => scenariosApi.remove(scenarioId),
    onSuccess: () => {
      toast.success('Scenario deleted');
      queryClient.invalidateQueries({ queryKey: ['scenarios', id] });
    },
  });

  const markPurchasedMutation = useMutation({
    mutationFn: () =>
      purchasesApi.create({
        simulationId: sim!._id,
        productName: sim!.productName,
        category: sim!.category,
        brand: sim!.brand,
        actualPurchasePrice: sim!.purchasePrice,
        estimatedTotalCostSnapshot: sim!.calculatedResults.breakdown.grossTotalSpend,
        estimatedOperatingCostSnapshot: sim!.calculatedResults.runningCostTotal,
        ownershipDurationYears: sim!.ownershipDurationYears,
      }),
    onSuccess: (purchase) => {
      toast.success('Added to My Purchases tracker');
      queryClient.invalidateQueries({ queryKey: ['purchases'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-overview'] });
      navigate(`/my-purchases/${purchase._id}`);
    },
  });

  const deleteSimMutation = useMutation({
    mutationFn: () => simulationsApi.remove(id!),
    onSuccess: () => {
      toast.success('Simulation deleted');
      queryClient.invalidateQueries({ queryKey: ['simulations'] });
      navigate('/dashboard');
    },
  });

  if (simQuery.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-72" />
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-72 w-full rounded-xl" />
      </div>
    );
  }

  if (!sim || !ownershipInput || !sensitivity) {
    return (
      <div className="ledger-card rounded-xl p-8 text-center space-y-3">
        <p className="text-base font-semibold text-ink">Simulation not found</p>
        <Button asChild variant="outline">
          <Link to="/dashboard">Back to Dashboard</Link>
        </Button>
      </div>
    );
  }

  const res = sim.calculatedResults;
  const b = res.breakdown;
  const shareUrl = sim.share?.enabled && sim.share?.shareId ? `${window.location.origin}/share/${sim.share.shareId}` : null;

  const comparisonData = [
    {
      name: sim.productName.slice(0, 18),
      tco: b.totalOwnershipCost,
      resale: b.estimatedResaleValue,
      monthly: res.averageMonthlyCost,
    },
    ...scenarios.map((s) => ({
      name: s.scenarioName.slice(0, 18),
      tco: s.results.breakdown.totalOwnershipCost,
      resale: s.results.breakdown.estimatedResaleValue,
      monthly: s.results.averageMonthlyCost,
    })),
  ];

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink mb-3"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Dashboard
        </Link>
        <PageHeader
          title={sim.productName}
          description={`${CATEGORY_LABELS[sim.category]}${sim.brand ? ` · ${sim.brand}` : ''} · ${sim.ownershipDurationYears}-year projection`}
          actions={
            <>
              <NativeSelect
                value={sim.status}
                onChange={(e) => statusMutation.mutate(e.target.value as SimulationStatus)}
                className="h-8.5 w-32 text-xs"
              >
                {Object.entries(STATUS_LABELS).map(([k, l]) => (
                  <option key={k} value={k}>
                    {l}
                  </option>
                ))}
              </NativeSelect>
              <Button
                variant="outline"
                size="sm"
                onClick={() => downloadSimulationCsv(sim.productName, ownershipInput, res, sim.regretAnalysis)}
              >
                <FileSpreadsheet className="h-4 w-4" />
                CSV
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => downloadSimulationPdf(sim.productName, ownershipInput, res, sim.regretAnalysis)}
              >
                <Download className="h-4 w-4" />
                PDF
              </Button>
              <Button size="sm" onClick={() => markPurchasedMutation.mutate()} disabled={markPurchasedMutation.isPending}>
                <ShoppingBag className="h-4 w-4" />
                Track as purchased
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="hover:text-danger"
                onClick={() => setConfirmDelete(true)}
                title="Delete simulation"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </>
          }
        />
      </div>

      {/* Share Bar */}
      <div className="ledger-card rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs">
          <Share2 className="h-4 w-4 text-accent" />
          {shareUrl ? (
            <span className="text-ink-secondary">
              Public read-only report active:{' '}
              <a href={shareUrl} target="_blank" rel="noreferrer" className="text-accent font-medium hover:underline">
                {shareUrl}
              </a>
            </span>
          ) : (
            <span className="text-ink-secondary">
              Share this simulation via a read-only link (private account details are never exposed).
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {shareUrl ? (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  navigator.clipboard?.writeText(shareUrl);
                  toast.success('Copied link');
                }}
              >
                <Copy className="h-3.5 w-3.5" />
                Copy link
              </Button>
              <Button
                variant="danger-outline"
                size="sm"
                onClick={() => shareRevokeMutation.mutate()}
              >
                <Link2Off className="h-3.5 w-3.5" />
                Revoke
              </Button>
            </>
          ) : (
            <Button variant="outline" size="sm" onClick={() => shareEnableMutation.mutate()}>
              Create share link
            </Button>
          )}
        </div>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Purchase price" value={formatINR(b.purchasePrice)} />
        <StatCard
          label={`Net TCO (${sim.ownershipDurationYears} yrs)`}
          value={formatINR(b.totalOwnershipCost)}
          subtext={`Resale credit: −${formatINR(b.estimatedResaleValue)}`}
          tone="accent"
        />
        <StatCard
          label="Monthly average"
          value={formatINR(res.averageMonthlyCost)}
          subtext={`${formatINR(res.costPerDay)}/day · ${formatINR(res.costPerUse, true)}/use`}
        />
        <div className="ledger-card rounded-xl p-4.5 flex flex-col justify-between">
          <span className="text-xs font-medium text-ink-muted">Purchase risk</span>
          <div className="mt-2">
            <RiskBadge score={sim.regretAnalysis.overallScore} level={sim.regretAnalysis.riskLevel} />
          </div>
          <p className="mt-2 text-xs text-ink-secondary">{sim.regretAnalysis.headline}</p>
        </div>
      </div>

      {/* SCENARIO COMPARISON STUDIO */}
      <section className="ledger-card rounded-xl p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <GitCompare className="h-4.5 w-4.5 text-accent" />
            <div>
              <h2 className="text-sm font-semibold text-ink">Purchase Scenario Simulator</h2>
              <p className="text-xs text-ink-muted">
                Compare alternative prices, upgrade cycles, or resale outcomes without altering the original simulation.
              </p>
            </div>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setScenarioPrice(Math.round(sim.purchasePrice * 0.72));
              setScenarioYears(sim.ownershipDurationYears);
              setScenarioResalePct(sim.depreciationInfo.resalePercent);
              setShowScenarioModal((v) => !v);
            }}
          >
            <Plus className="h-4 w-4" />
            Add scenario
          </Button>
        </div>

        {showScenarioModal && (
          <div className="rounded-xl border border-accent/30 bg-accent-soft/25 p-4 grid gap-3 sm:grid-cols-4 items-end">
            <Field label="Scenario name">
              <Input value={scenarioName} onChange={(e) => setScenarioName(e.target.value)} />
            </Field>
            <Field label="Price" prefix="₹">
              <Input
                type="number"
                min={0}
                value={scenarioPrice}
                onChange={(e) => setScenarioPrice(Number(e.target.value) || 0)}
              />
            </Field>
            <Field label="Duration (yrs) / Resale %">
              <div className="flex gap-2">
                <Input
                  type="number"
                  min={0.5}
                  step={0.5}
                  value={scenarioYears}
                  onChange={(e) => setScenarioYears(Number(e.target.value) || 1)}
                  placeholder="Yrs"
                />
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={scenarioResalePct}
                  onChange={(e) => setScenarioResalePct(Number(e.target.value) || 0)}
                  placeholder="%"
                />
              </div>
            </Field>
            <div className="flex gap-2">
              <Button onClick={() => addScenarioMutation.mutate()} disabled={addScenarioMutation.isPending}>
                Save scenario
              </Button>
              <Button variant="ghost" onClick={() => setShowScenarioModal(false)}>
                Cancel
              </Button>
            </div>
          </div>
        )}

        <div className="grid gap-3 md:grid-cols-3">
          <div className="rounded-xl border border-accent/40 bg-accent-soft/30 p-4 space-y-1.5">
            <div className="flex items-center justify-between">
              <Badge variant="accent">Original</Badge>
              <span className="text-[11px] tabular-nums text-ink-muted">
                Risk {sim.regretAnalysis.overallScore}/100
              </span>
            </div>
            <p className="text-sm font-semibold text-ink">{sim.productName}</p>
            <p className="text-xl font-semibold tabular-nums text-ink">{formatINR(b.totalOwnershipCost)}</p>
            <p className="text-xs tabular-nums text-ink-secondary">
              Sticker {formatINR(sim.purchasePrice)} · {formatINR(res.averageMonthlyCost)}/mo
            </p>
          </div>
          {scenarios.map((s) => (
            <div key={s._id} className="rounded-xl border border-line bg-subtle/40 p-4 space-y-1.5">
              <div className="flex items-center justify-between">
                <Badge>{s.kind}</Badge>
                <button
                  type="button"
                  onClick={() => deleteScenarioMutation.mutate(s._id)}
                  className="text-ink-muted hover:text-danger cursor-pointer"
                  aria-label="Delete scenario"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <p className="text-sm font-semibold text-ink">{s.scenarioName}</p>
              <p className="text-xl font-semibold tabular-nums text-ink">
                {formatINR(s.results.breakdown.totalOwnershipCost)}
              </p>
              <p className="text-xs tabular-nums text-ink-secondary">
                Sticker {formatINR(s.assumptions.purchasePrice)} · {formatINR(s.results.averageMonthlyCost)}/mo
              </p>
            </div>
          ))}
        </div>

        {scenarios.length > 0 && (
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonData}>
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
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="tco" name="Net TCO" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="resale" name="Resale Value" fill="var(--chart-5)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      <OwnershipTimelinePanel result={res} />
      <RegretAnalysisPanel regret={sim.regretAnalysis} />
      <SensitivityPanel sensitivity={sensitivity} />

      <ConfirmDialog
        open={confirmDelete}
        title="Delete this simulation?"
        description="This action permanently deletes this simulation and all its comparison scenarios."
        confirmLabel="Delete"
        destructive
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => deleteSimMutation.mutate()}
      />
    </div>
  );
}
