import mongoose from 'mongoose';
import { PurchaseModel } from '../models/Purchase.js';
import { ExpenseModel } from '../models/Expense.js';
import { MaintenanceRecordModel } from '../models/MaintenanceRecord.js';
import { SimulationModel } from '../models/Simulation.js';
import { Errors } from '../utils/AppError.js';
import { roundCurrency, roundTo } from '../modules/calculations/math.js';

export async function createPurchase(userId: string, data: Record<string, unknown>) {
  let estimatedTotalCostSnapshot = Number(data.estimatedTotalCostSnapshot ?? 0);
  let estimatedOperatingCostSnapshot = Number(data.estimatedOperatingCostSnapshot ?? 0);
  let ownershipDurationYears = Number(data.ownershipDurationYears ?? 3);

  if (data.simulationId) {
    const sim = await SimulationModel.findOne({ _id: data.simulationId, userId });
    if (!sim) throw Errors.notFound('Linked simulation not found.');
    estimatedTotalCostSnapshot =
      estimatedTotalCostSnapshot || sim.calculatedResults.breakdown.grossTotalSpend;
    estimatedOperatingCostSnapshot =
      estimatedOperatingCostSnapshot || sim.calculatedResults.runningCostTotal;
    ownershipDurationYears = sim.ownershipDurationYears;
    sim.status = 'purchased';
    await sim.save();
  }

  const purchase = await PurchaseModel.create({
    ...data,
    userId,
    purchaseDate: data.purchaseDate ? new Date(data.purchaseDate as string) : new Date(),
    estimatedTotalCostSnapshot:
      estimatedTotalCostSnapshot || Number(data.actualPurchasePrice ?? 0),
    estimatedOperatingCostSnapshot,
    ownershipDurationYears,
  });

  return purchase;
}

export async function listPurchases(userId: string) {
  const userObjId = new mongoose.Types.ObjectId(userId);
  const purchases = await PurchaseModel.find({ userId: userObjId })
    .sort({ purchaseDate: -1 })
    .lean();

  if (purchases.length === 0) return [];

  const purchaseIds = purchases.map((p) => p._id);
  const [expenseAgg, unexpectedAgg] = await Promise.all([
    ExpenseModel.aggregate<{ _id: mongoose.Types.ObjectId; total: number; count: number }>([
      { $match: { userId: userObjId, purchaseId: { $in: purchaseIds } } },
      { $group: { _id: '$purchaseId', total: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]),
    ExpenseModel.aggregate<{ _id: mongoose.Types.ObjectId; total: number }>([
      { $match: { userId: userObjId, purchaseId: { $in: purchaseIds }, isUnexpected: true } },
      { $group: { _id: '$purchaseId', total: { $sum: '$amount' } } },
    ]),
  ]);

  const expenseMap = new Map(expenseAgg.map((e) => [e._id.toString(), e]));
  const unexpectedMap = new Map(unexpectedAgg.map((e) => [e._id.toString(), e.total]));

  return purchases.map((p) => {
    const agg = expenseMap.get(p._id.toString());
    const trackedExpenses = roundCurrency(agg?.total ?? 0);
    const unexpectedExpenses = roundCurrency(unexpectedMap.get(p._id.toString()) ?? 0);
    const actualTotalSpend = roundCurrency(p.actualPurchasePrice + trackedExpenses);
    const netActualCost = roundCurrency(actualTotalSpend - (p.salePrice ?? 0));
    const estimated = roundCurrency(p.estimatedTotalCostSnapshot || p.actualPurchasePrice);
    const difference = roundCurrency(actualTotalSpend - estimated);
    const deviationPercent = estimated > 0 ? roundTo((difference / estimated) * 100, 1) : 0;

    return {
      ...p,
      expenseCount: agg?.count ?? 0,
      trackedExpenses,
      unexpectedExpenses,
      actualTotalSpend,
      netActualCost,
      differenceFromEstimate: difference,
      deviationPercent,
    };
  });
}

export async function getPurchaseDetail(userId: string, id: string) {
  const purchase = await PurchaseModel.findOne({ _id: id, userId }).lean();
  if (!purchase) throw Errors.notFound('Purchase record not found.');

  const [expenses, maintenance] = await Promise.all([
    ExpenseModel.find({ userId, purchaseId: purchase._id }).sort({ date: -1 }).lean(),
    MaintenanceRecordModel.find({ userId, purchaseId: purchase._id })
      .sort({ nextDueDate: 1 })
      .lean(),
  ]);

  const trackedExpenses = roundCurrency(expenses.reduce((s, e) => s + e.amount, 0));
  const unexpectedExpenses = roundCurrency(
    expenses.filter((e) => e.isUnexpected).reduce((s, e) => s + e.amount, 0)
  );
  const actualTotalSpend = roundCurrency(purchase.actualPurchasePrice + trackedExpenses);
  const estimated = roundCurrency(
    purchase.estimatedTotalCostSnapshot || purchase.actualPurchasePrice
  );
  const difference = roundCurrency(actualTotalSpend - estimated);
  const deviationPercent = estimated > 0 ? roundTo((difference / estimated) * 100, 1) : 0;

  // Group expenses by category
  const byCategoryMap = new Map<string, number>();
  for (const e of expenses) {
    byCategoryMap.set(e.category, (byCategoryMap.get(e.category) ?? 0) + e.amount);
  }
  const byCategory = Array.from(byCategoryMap.entries()).map(([category, amount]) => ({
    category,
    amount: roundCurrency(amount),
  }));

  return {
    purchase,
    expenses,
    maintenance,
    summary: {
      actualPurchasePrice: purchase.actualPurchasePrice,
      trackedExpenses,
      unexpectedExpenses,
      actualTotalSpend,
      netActualCost: roundCurrency(actualTotalSpend - (purchase.salePrice ?? 0)),
      estimatedTotalCost: estimated,
      estimatedOperatingCost: purchase.estimatedOperatingCostSnapshot,
      differenceFromEstimate: difference,
      deviationPercent,
      byCategory,
    },
  };
}

export async function updatePurchase(
  userId: string,
  id: string,
  updates: Record<string, unknown>
) {
  const purchase = await PurchaseModel.findOne({ _id: id, userId });
  if (!purchase) throw Errors.notFound('Purchase record not found.');

  const allowed = [
    'productName',
    'category',
    'brand',
    'actualPurchasePrice',
    'estimatedTotalCostSnapshot',
    'estimatedOperatingCostSnapshot',
    'ownershipDurationYears',
    'ownershipStatus',
    'salePrice',
    'notes',
  ] as const;

  for (const field of allowed) {
    if (updates[field] !== undefined) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (purchase as any)[field] = updates[field];
    }
  }
  if (updates.purchaseDate) {
    purchase.purchaseDate = new Date(updates.purchaseDate as string);
  }

  await purchase.save();
  return purchase;
}

export async function deletePurchase(userId: string, id: string) {
  const purchase = await PurchaseModel.findOneAndDelete({ _id: id, userId });
  if (!purchase) throw Errors.notFound('Purchase record not found.');

  await Promise.all([
    ExpenseModel.deleteMany({ userId, purchaseId: purchase._id }),
    MaintenanceRecordModel.deleteMany({ userId, purchaseId: purchase._id }),
  ]);

  return { deleted: true, id };
}

export async function createExpense(userId: string, data: Record<string, unknown>) {
  const purchase = await PurchaseModel.findOne({ _id: data.purchaseId, userId }).select('_id');
  if (!purchase) throw Errors.notFound('Purchase record not found.');

  return ExpenseModel.create({
    ...data,
    userId,
    purchaseId: purchase._id,
    date: data.date ? new Date(data.date as string) : new Date(),
    receiptUrl: data.receiptUrl || undefined,
  });
}

export async function listExpenses(userId: string, purchaseId?: string) {
  const filter: Record<string, unknown> = { userId };
  if (purchaseId) filter.purchaseId = purchaseId;
  return ExpenseModel.find(filter).sort({ date: -1 }).limit(200).lean();
}

export async function updateExpense(
  userId: string,
  id: string,
  updates: Record<string, unknown>
) {
  const expense = await ExpenseModel.findOne({ _id: id, userId });
  if (!expense) throw Errors.notFound('Expense not found.');

  const allowed = ['name', 'category', 'amount', 'notes', 'isUnexpected'] as const;
  for (const field of allowed) {
    if (updates[field] !== undefined) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (expense as any)[field] = updates[field];
    }
  }
  if (updates.receiptUrl !== undefined) {
    expense.receiptUrl = (updates.receiptUrl as string) || undefined;
  }
  if (updates.date) {
    expense.date = new Date(updates.date as string);
  }

  await expense.save();
  return expense;
}

export async function deleteExpense(userId: string, id: string) {
  const deleted = await ExpenseModel.findOneAndDelete({ _id: id, userId });
  if (!deleted) throw Errors.notFound('Expense not found.');
  return { deleted: true, id };
}

export async function createMaintenanceRecord(userId: string, data: Record<string, unknown>) {
  const purchase = await PurchaseModel.findOne({ _id: data.purchaseId, userId }).select('_id');
  if (!purchase) throw Errors.notFound('Purchase record not found.');

  return MaintenanceRecordModel.create({
    ...data,
    userId,
    purchaseId: purchase._id,
    date: data.date ? new Date(data.date as string) : undefined,
    nextDueDate: new Date(data.nextDueDate as string),
  });
}

export async function listMaintenanceRecords(userId: string, purchaseId?: string) {
  const filter: Record<string, unknown> = { userId };
  if (purchaseId) filter.purchaseId = purchaseId;
  return MaintenanceRecordModel.find(filter)
    .populate('purchaseId', 'productName category')
    .sort({ nextDueDate: 1 })
    .lean();
}

export async function updateMaintenanceRecord(
  userId: string,
  id: string,
  updates: Record<string, unknown>
) {
  const rec = await MaintenanceRecordModel.findOne({ _id: id, userId });
  if (!rec) throw Errors.notFound('Maintenance record not found.');

  if (updates.maintenanceType !== undefined) rec.maintenanceType = updates.maintenanceType as string;
  if (updates.amount !== undefined) rec.amount = updates.amount as number;
  if (updates.completed !== undefined) rec.completed = updates.completed as boolean;
  if (updates.notes !== undefined) rec.notes = updates.notes as string;
  if (updates.date) rec.date = new Date(updates.date as string);
  if (updates.nextDueDate) rec.nextDueDate = new Date(updates.nextDueDate as string);

  await rec.save();
  return rec;
}

export async function deleteMaintenanceRecord(userId: string, id: string) {
  const deleted = await MaintenanceRecordModel.findOneAndDelete({ _id: id, userId });
  if (!deleted) throw Errors.notFound('Maintenance record not found.');
  return { deleted: true, id };
}
