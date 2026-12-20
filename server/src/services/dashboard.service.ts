import mongoose from 'mongoose';
import { SimulationModel } from '../models/Simulation.js';
import { PurchaseModel } from '../models/Purchase.js';
import { ExpenseModel } from '../models/Expense.js';
import { MaintenanceRecordModel } from '../models/MaintenanceRecord.js';
import { roundCurrency } from '../modules/calculations/math.js';

export async function getDashboardOverview(userId: string) {
  const userObjId = new mongoose.Types.ObjectId(userId);

  const [simulations, purchases, expensesAgg, upcomingMaintenance] = await Promise.all([
    SimulationModel.find({ userId: userObjId })
      .sort({ updatedAt: -1 })
      .limit(50)
      .select(
        'productName category purchasePrice ownershipDurationYears status calculatedResults.breakdown.totalOwnershipCost calculatedResults.averageMonthlyCost calculatedResults.projections regretAnalysis.overallScore regretAnalysis.riskLevel updatedAt'
      )
      .lean(),
    PurchaseModel.find({ userId: userObjId }).sort({ updatedAt: -1 }).lean(),
    ExpenseModel.aggregate<{ _id: string; total: number }>([
      { $match: { userId: userObjId } },
      { $group: { _id: '$category', total: { $sum: '$amount' } } },
    ]),
    MaintenanceRecordModel.find({
      userId: userObjId,
      completed: false,
    })
      .populate('purchaseId', 'productName category')
      .sort({ nextDueDate: 1 })
      .limit(6)
      .lean(),
  ]);

  const totalSimulations = simulations.length;
  const totalEstimatedOwnershipCost = roundCurrency(
    simulations.reduce(
      (sum, s) => sum + (s.calculatedResults?.breakdown?.totalOwnershipCost ?? 0),
      0
    )
  );
  const totalActualExpensesTracked = roundCurrency(
    expensesAgg.reduce((sum, e) => sum + e.total, 0)
  );
  const activeOwnershipTrackers = purchases.filter((p) => p.ownershipStatus === 'active').length;

  // Monthly average ownership chart across top 6 simulations
  const overviewChart = simulations.slice(0, 6).map((s) => {
    const threeYear =
      s.calculatedResults?.projections?.find((p) => p.year === 3)?.cumulativeNetTco ??
      s.calculatedResults?.breakdown?.totalOwnershipCost ??
      0;
    return {
      id: s._id.toString(),
      name: s.productName.length > 18 ? `${s.productName.slice(0, 17)}…` : s.productName,
      purchasePrice: s.purchasePrice,
      estimatedTco: s.calculatedResults?.breakdown?.totalOwnershipCost ?? 0,
      threeYearTco: threeYear,
      monthlyCost: s.calculatedResults?.averageMonthlyCost ?? 0,
      riskScore: s.regretAnalysis?.overallScore ?? 0,
    };
  });

  const expensesByCategory = expensesAgg.map((e) => ({
    category: e._id,
    amount: roundCurrency(e.total),
  }));

  return {
    metrics: {
      totalSimulations,
      totalEstimatedOwnershipCost,
      totalActualExpensesTracked,
      activeOwnershipTrackers,
      savedPurchasesCount: purchases.length,
    },
    recentSimulations: simulations.slice(0, 8).map((s) => {
      const threeYear =
        s.calculatedResults?.projections?.find((p) => p.year === 3)?.cumulativeNetTco ??
        s.calculatedResults?.breakdown?.totalOwnershipCost ??
        0;
      return {
        _id: s._id,
        productName: s.productName,
        category: s.category,
        purchasePrice: s.purchasePrice,
        estimated3YearCost: roundCurrency(threeYear),
        estimatedTotalCost: s.calculatedResults?.breakdown?.totalOwnershipCost ?? 0,
        monthlyOwnershipCost: s.calculatedResults?.averageMonthlyCost ?? 0,
        riskScore: s.regretAnalysis?.overallScore ?? 0,
        riskLevel: s.regretAnalysis?.riskLevel ?? 'moderate',
        status: s.status,
        updatedAt: s.updatedAt,
      };
    }),
    recentPurchases: purchases.slice(0, 5),
    upcomingMaintenance,
    overviewChart,
    expensesByCategory,
  };
}

export async function getRecentDashboardActivity(userId: string) {
  const [simulations, expenses] = await Promise.all([
    SimulationModel.find({ userId })
      .sort({ updatedAt: -1 })
      .limit(5)
      .select('productName category purchasePrice status updatedAt')
      .lean(),
    ExpenseModel.find({ userId })
      .sort({ date: -1 })
      .limit(5)
      .populate('purchaseId', 'productName')
      .lean(),
  ]);
  return { simulations, expenses };
}

export async function getDashboardExpenseSummary(userId: string) {
  const userObjId = new mongoose.Types.ObjectId(userId);
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

  const [byCategory, byMonth] = await Promise.all([
    ExpenseModel.aggregate<{ _id: string; total: number; count: number }>([
      { $match: { userId: userObjId } },
      { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
      { $sort: { total: -1 } },
    ]),
    ExpenseModel.aggregate<{ _id: { y: number; m: number }; total: number }>([
      { $match: { userId: userObjId, date: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: { y: { $year: '$date' }, m: { $month: '$date' } },
          total: { $sum: '$amount' },
        },
      },
      { $sort: { '_id.y': 1, '_id.m': 1 } },
    ]),
  ]);

  return {
    byCategory: byCategory.map((c) => ({
      category: c._id,
      total: roundCurrency(c.total),
      count: c.count,
    })),
    byMonth: byMonth.map((m) => ({
      month: `${m._id.y}-${String(m._id.m).padStart(2, '0')}`,
      total: roundCurrency(m.total),
    })),
  };
}
