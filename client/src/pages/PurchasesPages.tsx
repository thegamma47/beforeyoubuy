import React, { useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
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
  Plus,
  ShoppingBag,
  Trash2,
  ArrowLeft,
  CheckCircle2,
  CalendarClock,
  ReceiptText,
} from 'lucide-react';
import { toast } from 'sonner';
import { expensesApi, purchasesApi, ApiError } from '@/services/api';
import {
  Badge,
  Button,
  Field,
  Input,
  NativeSelect,
  Skeleton,
  Switch,
} from '@/components/ui/primitives';
import { ConfirmDialog, EmptyState, PageHeader, StatCard } from '@/components/common/Shared';
import {
  CATEGORY_LABELS,
  EXPENSE_CATEGORY_LABELS,
  formatDate,
  formatINR,
  formatINRCompact,
} from '@/utils/format';
import type { ProductCategory } from '@engine/types';

export function MyPurchasesPage() {
  const queryClient = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ProductCategory>('laptops');
  const [actualPrice, setActualPrice] = useState(50000);
  const [estTotal, setEstTotal] = useState(65000);
  const [purchaseDate, setPurchaseDate] = useState(() => new Date().toISOString().slice(0, 10));

  const purchasesQuery = useQuery({
    queryKey: ['purchases'],
    queryFn: purchasesApi.list,
  });

  const createMutation = useMutation({
    mutationFn: () =>
      purchasesApi.create({
        productName: name.trim(),
        category,
        actualPurchasePrice: actualPrice,
        estimatedTotalCostSnapshot: estTotal,
        purchaseDate,
      }),
    onSuccess: () => {
      toast.success('Ownership tracker created');
      setShowCreate(false);
      setName('');
      queryClient.invalidateQueries({ queryKey: ['purchases'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-overview'] });
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Could not create tracker'),
  });

  const items = purchasesQuery.data ?? [];

  if (purchasesQuery.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-14 w-64" />
        <Skeleton className="h-44 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Purchases"
        description="Track real maintenance, repair, electricity, and accessory expenses after buying and compare them against initial estimates."
        actions={
          <Button onClick={() => setShowCreate((v) => !v)}>
            <Plus className="h-4 w-4" />
            Add purchase
          </Button>
        }
      />

      {showCreate && (
        <div className="ledger-card rounded-xl p-5 space-y-4 border-accent/30">
          <h2 className="text-sm font-semibold text-ink">Create ownership record</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <Field label="Product name">
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., ThinkPad E14"
              />
            </Field>
            <Field label="Category">
              <NativeSelect
                value={category}
                onChange={(e) => setCategory(e.target.value as ProductCategory)}
              >
                {Object.entries(CATEGORY_LABELS).map(([k, l]) => (
                  <option key={k} value={k}>
                    {l}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Actual price paid" prefix="₹">
              <Input
                type="number"
                min={0}
                value={actualPrice}
                onChange={(e) => setActualPrice(Number(e.target.value) || 0)}
              />
            </Field>
            <Field label="Estimated total spend" prefix="₹">
              <Input
                type="number"
                min={0}
                value={estTotal}
                onChange={(e) => setEstTotal(Number(e.target.value) || 0)}
              />
            </Field>
            <Field label="Purchase date">
              <Input
                type="date"
                value={purchaseDate}
                onChange={(e) => setPurchaseDate(e.target.value)}
              />
            </Field>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setShowCreate(false)}>
              Cancel
            </Button>
            <Button
              disabled={!name.trim() || createMutation.isPending}
              onClick={() => createMutation.mutate()}
            >
              {createMutation.isPending ? 'Creating...' : 'Save tracker'}
            </Button>
          </div>
        </div>
      )}

      {items.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag className="h-5 w-5" />}
          title="No tracked purchases yet"
          description="Convert a saved simulation into a purchase or add an existing item you own to compare predicted vs actual costs."
          action={
            <Button onClick={() => setShowCreate(true)}>
              <Plus className="h-4 w-4" />
              Add your first purchase
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((p) => {
            const overBudget = p.differenceFromEstimate > 0;
            return (
              <Link
                key={p._id}
                to={`/my-purchases/${p._id}`}
                className="ledger-card rounded-xl p-5 hover:border-line-strong transition-colors space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-semibold text-ink">{p.productName}</h3>
                    <p className="text-xs text-ink-muted">
                      {CATEGORY_LABELS[p.category]} · Bought {formatDate(p.purchaseDate)}
                    </p>
                  </div>
                  <Badge variant={p.ownershipStatus === 'active' ? 'positive' : 'neutral'}>
                    {p.ownershipStatus}
                  </Badge>
                </div>

                <div className="grid grid-cols-3 gap-3 text-xs tabular-nums pt-3 border-t border-line">
                  <div>
                    <p className="text-ink-muted">Estimated</p>
                    <p className="font-semibold text-ink mt-0.5">
                      {formatINR(p.estimatedTotalCostSnapshot)}
                    </p>
                  </div>
                  <div>
                    <p className="text-ink-muted">Actual spend</p>
                    <p className="font-semibold text-ink mt-0.5">{formatINR(p.actualTotalSpend)}</p>
                  </div>
                  <div>
                    <p className="text-ink-muted">Variance</p>
                    <p
                      className={`font-semibold mt-0.5 ${
                        overBudget ? 'text-danger' : 'text-positive'
                      }`}
                    >
                      {overBudget ? '+' : '−'}
                      {formatINR(Math.abs(p.differenceFromEstimate))}
                    </p>
                  </div>
                </div>

                <p className="text-xs text-ink-secondary tabular-nums">
                  {p.expenseCount} expense{p.expenseCount === 1 ? '' : 's'} logged ({formatINR(p.trackedExpenses)})
                  {p.unexpectedExpenses > 0 && (
                    <span className="text-warning">
                      {' '}
                      · {formatINR(p.unexpectedExpenses)} unexpected
                    </span>
                  )}
                </p>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function PurchaseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [expName, setExpName] = useState('');
  const [expAmount, setExpAmount] = useState<number>(0);
  const [expCategory, setExpCategory] = useState('maintenance');
  const [expDate, setExpDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [expUnexpected, setExpUnexpected] = useState(false);
  const [expNotes, setExpNotes] = useState('');

  const [maintType, setMaintType] = useState('');
  const [maintAmount, setMaintAmount] = useState<number>(0);
  const [maintDue, setMaintDue] = useState('');

  const [confirmDelete, setConfirmDelete] = useState(false);

  const detailQuery = useQuery({
    queryKey: ['purchase', id],
    queryFn: () => purchasesApi.get(id!),
    enabled: Boolean(id),
  });

  const addExpenseMutation = useMutation({
    mutationFn: () =>
      expensesApi.create({
        purchaseId: id!,
        name: expName.trim(),
        category: expCategory,
        amount: expAmount,
        date: expDate,
        isUnexpected: expUnexpected,
        notes: expNotes.trim() || undefined,
      }),
    onSuccess: () => {
      toast.success('Expense added');
      setExpName('');
      setExpAmount(0);
      setExpUnexpected(false);
      setExpNotes('');
      queryClient.invalidateQueries({ queryKey: ['purchase', id] });
      queryClient.invalidateQueries({ queryKey: ['purchases'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-overview'] });
    },
    onError: (err) => toast.error(err instanceof ApiError ? err.message : 'Failed to log expense'),
  });

  const deleteExpenseMutation = useMutation({
    mutationFn: (expenseId: string) => expensesApi.remove(expenseId),
    onSuccess: () => {
      toast.success('Expense deleted');
      queryClient.invalidateQueries({ queryKey: ['purchase', id] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-overview'] });
    },
  });

  const addMaintMutation = useMutation({
    mutationFn: () =>
      purchasesApi.createMaintenance({
        purchaseId: id!,
        maintenanceType: maintType.trim(),
        amount: maintAmount,
        nextDueDate: maintDue,
      }),
    onSuccess: () => {
      toast.success('Maintenance reminder added');
      setMaintType('');
      setMaintAmount(0);
      setMaintDue('');
      queryClient.invalidateQueries({ queryKey: ['purchase', id] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-overview'] });
    },
  });

  const toggleMaintMutation = useMutation({
    mutationFn: ({ recordId, completed }: { recordId: string; completed: boolean }) =>
      purchasesApi.updateMaintenance(recordId, { completed }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['purchase', id] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-overview'] });
    },
  });

  const deletePurchaseMutation = useMutation({
    mutationFn: () => purchasesApi.remove(id!),
    onSuccess: () => {
      toast.success('Purchase record deleted');
      queryClient.invalidateQueries({ queryKey: ['purchases'] });
      navigate('/my-purchases');
    },
  });

  if (detailQuery.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-64" />
        <Skeleton className="h-32 rounded-xl" />
      </div>
    );
  }

  const data = detailQuery.data;
  if (!data) {
    return (
      <div className="ledger-card rounded-xl p-8 text-center">
        <p className="text-sm text-ink-secondary">Purchase record not found.</p>
      </div>
    );
  }

  const { purchase, expenses, maintenance, summary } = data;
  const chartData = [
    {
      name: 'Total Ownership Cost',
      Estimated: summary.estimatedTotalCost,
      Actual: summary.actualTotalSpend,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/my-purchases"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink mb-3"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to My Purchases
        </Link>
        <PageHeader
          title={purchase.productName}
          description={`${CATEGORY_LABELS[purchase.category]} · Purchased ${formatDate(purchase.purchaseDate)}`}
          actions={
            <Button
              variant="danger-outline"
              size="sm"
              onClick={() => setConfirmDelete(true)}
            >
              <Trash2 className="h-4 w-4" />
              Delete record
            </Button>
          }
        />
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Estimated spend"
          value={formatINR(summary.estimatedTotalCost)}
          subtext="Original prediction"
        />
        <StatCard
          label="Actual spend so far"
          value={formatINR(summary.actualTotalSpend)}
          subtext={`Price ${formatINR(summary.actualPurchasePrice)} + ${formatINR(summary.trackedExpenses)} logged`}
          tone="accent"
        />
        <StatCard
          label="Difference"
          value={`${summary.differenceFromEstimate > 0 ? '+' : '−'}${formatINR(Math.abs(summary.differenceFromEstimate))}`}
          subtext={`${summary.deviationPercent > 0 ? '+' : ''}${summary.deviationPercent}% deviation`}
          tone={summary.differenceFromEstimate > 0 ? 'danger' : 'positive'}
        />
        <StatCard
          label="Unexpected expenses"
          value={formatINR(summary.unexpectedExpenses)}
          subtext="Unplanned repairs or bills"
          tone={summary.unexpectedExpenses > 0 ? 'warning' : 'default'}
        />
      </div>

      {/* Comparison Chart */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="lg:col-span-6 ledger-card rounded-xl p-5">
          <h2 className="text-sm font-semibold text-ink mb-4">Predicted vs Actual expenditure</h2>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} barGap={12}>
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
                <Bar dataKey="Estimated" fill="var(--chart-4)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Actual" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Add Maintenance Reminder */}
        <div className="lg:col-span-6 ledger-card rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <CalendarClock className="h-4 w-4 text-accent" />
            <h2 className="text-sm font-semibold text-ink">Maintenance reminders</h2>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-3 items-end">
            <Field label="Service type">
              <Input
                value={maintType}
                onChange={(e) => setMaintType(e.target.value)}
                placeholder="AC filter wash"
              />
            </Field>
            <Field label="Due date">
              <Input type="date" value={maintDue} onChange={(e) => setMaintDue(e.target.value)} />
            </Field>
            <Field label="Est. cost" prefix="₹">
              <Input
                type="number"
                min={0}
                value={maintAmount}
                onChange={(e) => setMaintAmount(Number(e.target.value) || 0)}
              />
            </Field>
          </div>
          <Button
            size="sm"
            variant="outline"
            disabled={!maintType.trim() || !maintDue || addMaintMutation.isPending}
            onClick={() => addMaintMutation.mutate()}
          >
            Add reminder
          </Button>

          <div className="space-y-2 pt-2 border-t border-line max-h-40 overflow-y-auto">
            {maintenance.length === 0 ? (
              <p className="text-xs text-ink-muted">No reminders set for this product.</p>
            ) : (
              maintenance.map((m) => (
                <div
                  key={m._id}
                  className="flex items-center justify-between gap-2 rounded-lg bg-subtle/60 border border-line px-3 py-2 text-xs"
                >
                  <div className={m.completed ? 'line-through opacity-60' : ''}>
                    <span className="font-medium text-ink">{m.maintenanceType}</span>
                    <span className="text-ink-muted">
                      {' '}
                      · Due {formatDate(m.nextDueDate)}
                      {m.amount > 0 ? ` · ${formatINR(m.amount)}` : ''}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      toggleMaintMutation.mutate({ recordId: m._id, completed: !m.completed })
                    }
                    className={`cursor-pointer ${m.completed ? 'text-positive' : 'text-ink-muted hover:text-positive'}`}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Log Actual Expense Form */}
      <div className="ledger-card rounded-xl p-5 space-y-4">
        <div className="flex items-center gap-2">
          <ReceiptText className="h-4 w-4 text-accent" />
          <h2 className="text-sm font-semibold text-ink">Log an actual expense</h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5 items-end">
          <Field label="Expense name">
            <Input
              value={expName}
              onChange={(e) => setExpName(e.target.value)}
              placeholder="Screen guard / Service"
            />
          </Field>
          <Field label="Category">
            <NativeSelect value={expCategory} onChange={(e) => setExpCategory(e.target.value)}>
              {Object.entries(EXPENSE_CATEGORY_LABELS).map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field label="Amount" prefix="₹">
            <Input
              type="number"
              min={0}
              value={expAmount}
              onChange={(e) => setExpAmount(Number(e.target.value) || 0)}
            />
          </Field>
          <Field label="Date">
            <Input type="date" value={expDate} onChange={(e) => setExpDate(e.target.value)} />
          </Field>
          <div className="flex items-center justify-between gap-2 rounded-lg border border-line px-3 h-9.5">
            <span className="text-xs text-ink-secondary">Unexpected</span>
            <Switch checked={expUnexpected} onCheckedChange={setExpUnexpected} />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Input
            value={expNotes}
            onChange={(e) => setExpNotes(e.target.value)}
            placeholder="Optional notes (vendor, warranty claim, bill ref)"
            className="flex-1 min-w-[220px]"
          />
          <Button
            disabled={!expName.trim() || expAmount <= 0 || addExpenseMutation.isPending}
            onClick={() => addExpenseMutation.mutate()}
          >
            <Plus className="h-4 w-4" />
            Add expense
          </Button>
        </div>

        {/* Expense History Table */}
        <div className="border-t border-line pt-4 overflow-x-auto">
          {expenses.length === 0 ? (
            <p className="text-xs text-ink-muted py-4 text-center">
              No actual expenses logged yet. Add maintenance, repairs, or bills above.
            </p>
          ) : (
            <table className="w-full text-sm">
              <thead className="text-xs text-ink-muted border-b border-line text-left">
                <tr>
                  <th className="py-2 font-medium">Expense</th>
                  <th className="py-2 font-medium">Category</th>
                  <th className="py-2 font-medium">Date</th>
                  <th className="py-2 font-medium text-right">Amount</th>
                  <th className="py-2 w-10" />
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {expenses.map((e) => (
                  <tr key={e._id}>
                    <td className="py-2.5">
                      <span className="font-medium text-ink">{e.name}</span>
                      {e.isUnexpected && (
                        <Badge variant="warning" className="ml-2">
                          Unexpected
                        </Badge>
                      )}
                      {e.notes && <p className="text-xs text-ink-muted">{e.notes}</p>}
                    </td>
                    <td className="py-2.5 text-xs text-ink-secondary">
                      {EXPENSE_CATEGORY_LABELS[e.category] ?? e.category}
                    </td>
                    <td className="py-2.5 text-xs text-ink-muted">{formatDate(e.date)}</td>
                    <td className="py-2.5 text-right font-medium tabular-nums text-ink">
                      {formatINR(e.amount)}
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => deleteExpenseMutation.mutate(e._id)}
                        className="text-ink-muted hover:text-danger cursor-pointer"
                        aria-label="Delete expense"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete purchase record?"
        description="This deletes the purchase record along with all logged expenses and maintenance reminders attached to it."
        confirmLabel="Delete"
        destructive
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => deletePurchaseMutation.mutate()}
      />
    </div>
  );
}
