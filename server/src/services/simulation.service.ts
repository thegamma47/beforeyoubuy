import mongoose from 'mongoose';
import { SimulationModel, type ISimulation } from '../models/Simulation.js';
import { ScenarioModel } from '../models/Scenario.js';
import { UserModel } from '../models/User.js';
import {
  calculateOwnership,
  calculateRegretAnalysis,
  type OwnershipInput,
  type ProductCategory,
} from '../modules/calculations/index.js';
import { Errors } from '../utils/AppError.js';
import { generateOpaqueToken } from '../utils/auth.js';

export function buildOwnershipInput(doc: {
  productName?: string;
  category: ProductCategory;
  purchasePrice: number;
  ownershipDurationYears: number;
  usefulLifespanYears: number;
  runningExpenses: OwnershipInput['runningExpenses'];
  depreciationInfo: OwnershipInput['depreciationInfo'];
  usageInfo: OwnershipInput['usageInfo'];
}): OwnershipInput {
  return {
    productName: doc.productName,
    category: doc.category,
    purchasePrice: doc.purchasePrice,
    ownershipDurationYears: doc.ownershipDurationYears,
    usefulLifespanYears: doc.usefulLifespanYears,
    runningExpenses: doc.runningExpenses,
    depreciationInfo: doc.depreciationInfo,
    usageInfo: doc.usageInfo,
  };
}

export async function createSimulation(userId: string, data: Record<string, unknown>) {
  const user = await UserModel.findById(userId).select('profile.monthlyIncome').lean();
  const ownershipInput = buildOwnershipInput(data as unknown as OwnershipInput);
  const calculatedResults = calculateOwnership(ownershipInput);
  const bvr = data.buyVsRentSnapshot as ISimulation['buyVsRentSnapshot'] | undefined;
  const regretAnalysis = calculateRegretAnalysis({
    ownershipInput,
    ownershipResult: calculatedResults,
    buyVsRentComparison: bvr
      ? {
          cheaperOption: bvr.cheaperOption,
          savingsAmount: bvr.savingsAmount,
          durationYears: bvr.durationYears,
        }
      : undefined,
    monthlyIncome: user?.profile?.monthlyIncome,
  });

  const plannedPurchaseDate = data.plannedPurchaseDate
    ? new Date(data.plannedPurchaseDate as string)
    : undefined;

  const sim = await SimulationModel.create({
    ...data,
    userId,
    plannedPurchaseDate,
    imageUrl: data.imageUrl || undefined,
    calculatedResults,
    regretAnalysis,
    share: { enabled: false },
  });

  return sim;
}

export interface SimulationListQuery {
  search?: string;
  category?: string;
  status?: string;
  sortBy?: 'updatedAt' | 'purchasePrice' | 'tco' | 'riskScore' | 'productName';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export async function listSimulations(userId: string, query: SimulationListQuery) {
  const filter: Record<string, unknown> = { userId: new mongoose.Types.ObjectId(userId) };

  if (query.category && query.category !== 'all') {
    filter.category = query.category;
  }
  if (query.status && query.status !== 'all') {
    filter.status = query.status;
  }
  if (query.search?.trim()) {
    const escaped = query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { productName: { $regex: escaped, $options: 'i' } },
      { brand: { $regex: escaped, $options: 'i' } },
    ];
  }

  const sortFieldMap: Record<string, string> = {
    updatedAt: 'updatedAt',
    purchasePrice: 'purchasePrice',
    tco: 'calculatedResults.breakdown.totalOwnershipCost',
    riskScore: 'regretAnalysis.overallScore',
    productName: 'productName',
  };
  const sortField = sortFieldMap[query.sortBy ?? 'updatedAt'] ?? 'updatedAt';
  const sortDir = query.sortOrder === 'asc' ? 1 : -1;

  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(query.limit) || 12));
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    SimulationModel.find(filter)
      .sort({ [sortField]: sortDir })
      .skip(skip)
      .limit(limit)
      .lean(),
    SimulationModel.countDocuments(filter),
  ]);

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function getSimulationById(userId: string, id: string) {
  const sim = await SimulationModel.findOne({ _id: id, userId });
  if (!sim) throw Errors.notFound('Simulation not found.');
  return sim;
}

export async function updateSimulation(
  userId: string,
  id: string,
  updates: Record<string, unknown>
) {
  const sim = await SimulationModel.findOne({ _id: id, userId });
  if (!sim) throw Errors.notFound('Simulation not found.');

  const fields = [
    'productName',
    'category',
    'brand',
    'description',
    'purchasePrice',
    'ownershipDurationYears',
    'usefulLifespanYears',
    'status',
    'runningExpenses',
    'depreciationInfo',
    'usageInfo',
    'buyVsRentSnapshot',
  ] as const;

  for (const field of fields) {
    if (updates[field] !== undefined) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (sim as any)[field] = updates[field];
    }
  }
  if (updates.imageUrl !== undefined) {
    sim.imageUrl = (updates.imageUrl as string) || undefined;
  }
  if (updates.plannedPurchaseDate !== undefined) {
    sim.plannedPurchaseDate = updates.plannedPurchaseDate
      ? new Date(updates.plannedPurchaseDate as string)
      : undefined;
  }

  // Always recompute deterministically server-side
  const user = await UserModel.findById(userId).select('profile.monthlyIncome').lean();
  const ownershipInput = buildOwnershipInput(sim);
  sim.calculatedResults = calculateOwnership(ownershipInput);
  sim.regretAnalysis = calculateRegretAnalysis({
    ownershipInput,
    ownershipResult: sim.calculatedResults,
    buyVsRentComparison: sim.buyVsRentSnapshot
      ? {
          cheaperOption: sim.buyVsRentSnapshot.cheaperOption,
          savingsAmount: sim.buyVsRentSnapshot.savingsAmount,
          durationYears: sim.buyVsRentSnapshot.durationYears,
        }
      : undefined,
    monthlyIncome: user?.profile?.monthlyIncome,
  });

  await sim.save();
  return sim;
}

export async function deleteSimulation(userId: string, id: string) {
  const sim = await SimulationModel.findOneAndDelete({ _id: id, userId });
  if (!sim) throw Errors.notFound('Simulation not found.');
  await ScenarioModel.deleteMany({ userId, simulationId: sim._id });
  return { deleted: true, id };
}

export async function duplicateSimulation(userId: string, id: string) {
  const sim = await SimulationModel.findOne({ _id: id, userId }).lean();
  if (!sim) throw Errors.notFound('Simulation not found.');

  return createSimulation(userId, {
    productName: `${sim.productName} (Copy)`,
    category: sim.category,
    brand: sim.brand,
    description: sim.description,
    imageUrl: sim.imageUrl,
    purchasePrice: sim.purchasePrice,
    ownershipDurationYears: sim.ownershipDurationYears,
    usefulLifespanYears: sim.usefulLifespanYears,
    status: 'draft',
    runningExpenses: sim.runningExpenses,
    depreciationInfo: sim.depreciationInfo,
    usageInfo: sim.usageInfo,
    buyVsRentSnapshot: sim.buyVsRentSnapshot,
  });
}

export async function enableShareLink(userId: string, id: string) {
  const sim = await SimulationModel.findOne({ _id: id, userId });
  if (!sim) throw Errors.notFound('Simulation not found.');

  if (!sim.share?.shareId) {
    sim.share = {
      enabled: true,
      shareId: generateOpaqueToken(12),
      createdAt: new Date(),
    };
  } else {
    sim.share.enabled = true;
    sim.share.createdAt = sim.share.createdAt ?? new Date();
  }

  await sim.save();
  return { enabled: true, shareId: sim.share.shareId, createdAt: sim.share.createdAt };
}

export async function revokeShareLink(userId: string, id: string) {
  const sim = await SimulationModel.findOne({ _id: id, userId });
  if (!sim) throw Errors.notFound('Simulation not found.');

  sim.share = { enabled: false, shareId: undefined, createdAt: undefined };
  await sim.save();
  return { enabled: false, shareId: null };
}

export async function getSharedSimulationPublic(shareId: string) {
  const sim = await SimulationModel.findOne({
    'share.enabled': true,
    'share.shareId': shareId,
  })
    .select(
      'productName category brand description purchasePrice ownershipDurationYears usefulLifespanYears runningExpenses depreciationInfo usageInfo calculatedResults regretAnalysis buyVsRentSnapshot updatedAt share.createdAt'
    )
    .lean();

  if (!sim) {
    throw Errors.notFound('Shared report not found or public access has been revoked.');
  }

  // Strictly omit userId and private fields
  return sim;
}
