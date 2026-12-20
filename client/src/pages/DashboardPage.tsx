import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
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
  Calculator,
  Plus,
  ShoppingBag,
  Wallet,
  CalendarClock,
  Search,
  Trash2,
  Copy,
  ExternalLink,
  CheckCircle2,
} from 'lucide-react';
import { toast } from 'sonner';
import { dashboardApi, simulationsApi, purchasesApi } from '@/services/api';
import { useAppStore } from '@/store/useAppStore';
import {
  Badge,
  Button,
  Input,
  NativeSelect,
  Skeleton,
} from '@/components/ui/primitives';
import {
  ConfirmDialog,
  EmptyState,
  PageHeader,
  RiskBadge,
  StatCard,
} from '@/components/common/Shared';
import {
  CATEGORY_LABELS,
  STATUS_LABELS,
  formatDate,
  formatINR,
  formatINRCompact,
  formatRelativeDate,
} from '@/utils/format';

export function DashboardPage() {
  const { user } = useAppStore();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [status, setStatus] = useState('all');
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const overviewQuery = useQuery({
    queryKey: ['dashboard-overview'],
    queryFn: dashboardApi.overview,
    enabled: Boolean(user),
  });

  const simsQuery = useQuery({
    queryKey: ['simulations', { search, category, status }],
    queryFn: () => simulationsApi.list({ search, category, status, limit: 20 }),
    enabled: Boolean(user),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => simulationsApi.remove(id),
    onSuccess: () => {
      toast.success('Simulation deleted');
      setDeleteId(null);
      queryClient.invalidateQueries({ queryKey: ['simulations'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-overview'] });
    },
    onError: () => toast.error('Could not delete simulation'),
  });

  const duplicateMutation = useMutation({
    mutationFn: (id: string) => simulationsApi.duplicate(id),
    onSuccess: () => {
      toast.success('Simulation duplicated');
      queryClient.invalidateQueries({ queryKey: ['simulations'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-overview'] });
    },
    onError: () => toast.error('Could not duplicate simulation'),
  });

  const completeMaintMutation = useMutation({
    mutationFn: (id: string) => purchasesApi.updateMaintenance(id, { completed: true }),
    onSuccess: () => {
      toast.success('Reminder marked complete');
      queryClient.invalidateQueries({ queryKey: ['dashboard-overview'] });
    },
  });

  const overview = overviewQuery.data;
  const simItems = simsQuery.data?.items ?? [];

  if (overviewQuery.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-14 w-64" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-72 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <PageHeader
        title={`Welcome, ${user?.name.split(' ')[0] ?? 'there'}`}
        description="Track your simulated purchase decisions, projected ownership costs, and upcoming maintenance."
        actions={
          <>
            <Button asChild variant="outline">
              <Link to="/compare/buy-vs-rent">Buy vs Rent</Link>
            </Button>
            <Button asChild>
              <Link to="/simulator">
                <Plus className="h-4 w-4" />
                New simulation
              </Link>
            </Button>
          </>
        }
      />

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Purchase simulations"
          value={String(overview?.metrics.totalSimulations ?? 0)}
          subtext="Saved decision models"
          icon={<Calculator className="h-4 w-4" />}
        />
        <StatCard
          label="Estimated ownership cost"
          value={formatINRCompact(overview?.metrics.totalEstimatedOwnershipCost ?? 0)}
          subtext={formatINR(overview?.metrics.totalEstimatedOwnershipCost ?? 0)}
          tone="accent"
          icon={<Wallet className="h-4 w-4" />}
        />
        <StatCard
          label="Actual expenses tracked"
          value={formatINRCompact(overview?.metrics.totalActualExpensesTracked ?? 0)}
          subtext="Logged post-purchase bills"
          icon={<ShoppingBag className="h-4 w-4" />}
        />
        <StatCard
          label="Active trackers"
          value={String(overview?.metrics.activeOwnershipTrackers ?? 0)}
          subtext={`${overview?.upcomingMaintenance.length ?? 0} upcoming reminder(s)`}
          icon={<CalendarClock className="h-4 w-4" />}
        />
      </div>

      {/* Overview Chart + Reminders */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="lg:col-span-8 ledger-card rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-ink">
                Sticker price vs estimated net ownership cost
              </h2>
              <p className="text-xs text-ink-muted">
                Compares upfront price against projected TCO across your recent simulations.
              </p>
            </div>
          </div>
          {overview && overview.overviewChart.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={overview.overviewChart} barGap={6}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: 'var(--chart-axis)', fontSize: 11 }}
                    axisLine={{ stroke: 'var(--chart-grid)' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: 'var(--chart-axis)', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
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
                    dataKey="purchasePrice"
                    name="Purchase Price"
                    fill="var(--chart-4)"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="estimatedTco"
                    name="Estimated Net TCO"
                    fill="var(--chart-1)"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-56 flex items-center justify-center rounded-lg border border-dashed border-line text-center px-6">
              <p className="text-sm text-ink-muted">
                Save your first simulation to visualize sticker price vs real ownership cost.
              </p>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 ledger-card rounded-xl p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-ink">Upcoming maintenance</h2>
            <Link to="/my-purchases" className="text-xs font-medium text-accent hover:underline">
              Manage
            </Link>
          </div>
          {overview && overview.upcomingMaintenance.length > 0 ? (
            <div className="space-y-3 flex-1">
              {overview.upcomingMaintenance.map((m) => {
                const pName =
                  typeof m.purchaseId === 'object' && m.purchaseId
                    ? m.purchaseId.productName
                    : 'Tracked purchase';
                const overdue = new Date(m.nextDueDate).getTime() < Date.now();
                return (
                  <div
                    key={m._id}
                    className="rounded-lg border border-line bg-subtle/50 p-3 flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-ink truncate">{m.maintenanceType}</p>
                      <p className="text-[11px] text-ink-muted truncate">{pName}</p>
                      <div className="mt-1 flex items-center gap-2 text-[11px] tabular-nums">
                        <span className={overdue ? 'text-danger font-medium' : 'text-ink-secondary'}>
                          Due {formatDate(m.nextDueDate)}
                        </span>
                        {m.amount > 0 && (
                          <span className="text-ink-muted">· {formatINR(m.amount)}</span>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => completeMaintMutation.mutate(m._id)}
                      className="text-ink-muted hover:text-positive transition-colors cursor-pointer shrink-0"
                      title="Mark completed"
                      aria-label="Mark completed"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center rounded-lg border border-dashed border-line p-4 text-center">
              <p className="text-xs text-ink-muted leading-relaxed">
                No upcoming reminders. Add service dates inside{' '}
                <Link to="/my-purchases" className="text-accent hover:underline">
                  My Purchases
                </Link>
                .
              </p>
            </div>
          )}
        </div>
      </div>

      {/* YOUR PURCHASE DECISIONS */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-ink">Your Purchase Decisions</h2>
            <p className="text-xs text-ink-muted">
              Review, filter, duplicate, or compare saved simulations.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-56">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-ink-muted" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search products..."
                className="pl-8"
              />
            </div>
            <NativeSelect
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-auto min-w-[130px]"
            >
              <option value="all">All categories</option>
              {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </NativeSelect>
            <NativeSelect
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-auto min-w-[120px]"
            >
              <option value="all">All statuses</option>
              {Object.entries(STATUS_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </NativeSelect>
          </div>
        </div>

        {simItems.length === 0 ? (
          <EmptyState
            icon={<Calculator className="h-5 w-5" />}
            title={
              search || category !== 'all' || status !== 'all'
                ? 'No matching simulations'
                : 'No purchase simulations yet'
            }
            description={
              search || category !== 'all' || status !== 'all'
                ? 'Try clearing your filters or searching another product name.'
                : 'Simulate your next laptop, appliance, phone, or vehicle to uncover its real multi-year ownership cost.'
            }
            action={
              <Button asChild>
                <Link to="/simulator">
                  <Plus className="h-4 w-4" />
                  Create your first simulation
                </Link>
              </Button>
            }
          />
        ) : (
          <div className="ledger-card rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-subtle/70 border-b border-line text-left text-xs text-ink-muted">
                  <tr>
                    <th className="py-3 px-4 font-medium">Product</th>
                    <th className="py-3 px-4 font-medium text-right">Purchase price</th>
                    <th className="py-3 px-4 font-medium text-right">Est. 3-yr cost</th>
                    <th className="py-3 px-4 font-medium text-right">Monthly cost</th>
                    <th className="py-3 px-4 font-medium">Risk score</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium">Updated</th>
                    <th className="py-3 px-4 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {simItems.map((sim) => {
                    const threeYear =
                      sim.calculatedResults?.projections?.find((p) => p.year === 3)
                        ?.cumulativeNetTco ??
                      sim.calculatedResults?.breakdown?.totalOwnershipCost ??
                      0;
                    return (
                      <tr key={sim._id} className="hover:bg-subtle/40 transition-colors">
                        <td className="py-3.5 px-4">
                          <Link
                            to={`/simulations/${sim._id}`}
                            className="font-medium text-ink hover:text-accent transition-colors"
                          >
                            {sim.productName}
                          </Link>
                          <p className="text-xs text-ink-muted">
                            {CATEGORY_LABELS[sim.category] ?? sim.category}
                            {sim.brand ? ` · ${sim.brand}` : ''}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 text-right tabular-nums text-ink">
                          {formatINR(sim.purchasePrice)}
                        </td>
                        <td className="py-3.5 px-4 text-right tabular-nums font-medium text-ink">
                          {formatINR(threeYear)}
                        </td>
                        <td className="py-3.5 px-4 text-right tabular-nums text-ink-secondary">
                          {formatINR(sim.calculatedResults?.averageMonthlyCost)}
                        </td>
                        <td className="py-3.5 px-4">
                          <RiskBadge
                            score={sim.regretAnalysis?.overallScore ?? 0}
                            level={sim.regretAnalysis?.riskLevel ?? 'moderate'}
                          />
                        </td>
                        <td className="py-3.5 px-4">
                          <Badge
                            variant={
                              sim.status === 'purchased'
                                ? 'positive'
                                : sim.status === 'skipped'
                                  ? 'neutral'
                                  : 'accent'
                            }
                          >
                            {STATUS_LABELS[sim.status] ?? sim.status}
                          </Badge>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-ink-muted whitespace-nowrap">
                          {formatRelativeDate(sim.updatedAt)}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center justify-end gap-1">
                            <Button asChild variant="ghost" size="icon" title="Open simulation">
                              <Link to={`/simulations/${sim._id}`}>
                                <ExternalLink className="h-3.5 w-3.5" />
                              </Link>
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Duplicate simulation"
                              onClick={() => duplicateMutation.mutate(sim._id)}
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Delete simulation"
                              onClick={() => setDeleteId(sim._id)}
                              className="hover:text-danger"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(deleteId)}
        title="Delete simulation?"
        description="This permanently removes the simulation and its comparison scenarios. Tracked purchases linked to it will remain intact."
        confirmLabel="Delete simulation"
        destructive
        onCancel={() => setDeleteId(null)}
        onConfirm={() => deleteId && deleteMutation.mutate(deleteId)}
      />
    </div>
  );
}
