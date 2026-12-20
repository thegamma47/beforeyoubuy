import mongoose, { Schema, type Document, type Types } from 'mongoose';
import type {
  DepreciationInfoInput,
  OwnershipResult,
  ProductCategory,
  RegretAnalysisResult,
  RunningExpensesInput,
  UsageInfoInput,
} from '../modules/calculations/types.js';

export type SimulationStatus = 'draft' | 'saved' | 'considering' | 'purchased' | 'skipped';

export const PRODUCT_CATEGORIES: ProductCategory[] = [
  'smartphones',
  'laptops',
  'desktops',
  'tablets',
  'vehicles',
  'motorcycles',
  'home_appliances',
  'furniture',
  'electronics',
  'fitness_equipment',
  'gaming_equipment',
  'other',
];

export interface ISimulation extends Document {
  userId: Types.ObjectId;
  productName: string;
  category: ProductCategory;
  brand?: string;
  description?: string;
  imageUrl?: string;
  purchasePrice: number;
  plannedPurchaseDate?: Date;
  ownershipDurationYears: number;
  usefulLifespanYears: number;
  status: SimulationStatus;
  runningExpenses: RunningExpensesInput;
  depreciationInfo: DepreciationInfoInput;
  usageInfo: UsageInfoInput;
  calculatedResults: OwnershipResult;
  regretAnalysis: RegretAnalysisResult;
  buyVsRentSnapshot?: {
    cheaperOption: 'buy' | 'rent' | 'tie';
    savingsAmount: number;
    durationYears: number;
    monthlyRent: number;
  };
  share: {
    enabled: boolean;
    shareId?: string;
    createdAt?: Date;
  };
  createdAt: Date;
  updatedAt: Date;
}

const simulationSchema = new Schema<ISimulation>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    productName: { type: String, required: true, trim: true, maxlength: 140 },
    category: { type: String, enum: PRODUCT_CATEGORIES, required: true },
    brand: { type: String, trim: true, maxlength: 80 },
    description: { type: String, trim: true, maxlength: 800 },
    imageUrl: { type: String, trim: true, maxlength: 500 },
    purchasePrice: { type: Number, required: true, min: 0 },
    plannedPurchaseDate: { type: Date },
    ownershipDurationYears: { type: Number, required: true, min: 0.5, max: 20, default: 3 },
    usefulLifespanYears: { type: Number, required: true, min: 0.5, max: 30, default: 5 },
    status: {
      type: String,
      enum: ['draft', 'saved', 'considering', 'purchased', 'skipped'],
      default: 'saved',
    },
    runningExpenses: { type: Schema.Types.Mixed, required: true },
    depreciationInfo: { type: Schema.Types.Mixed, required: true },
    usageInfo: { type: Schema.Types.Mixed, required: true },
    calculatedResults: { type: Schema.Types.Mixed, required: true },
    regretAnalysis: { type: Schema.Types.Mixed, required: true },
    buyVsRentSnapshot: { type: Schema.Types.Mixed },
    share: {
      enabled: { type: Boolean, default: false },
      shareId: { type: String, sparse: true, unique: true },
      createdAt: { type: Date },
    },
  },
  { timestamps: true }
);

simulationSchema.index({ userId: 1, updatedAt: -1 });
simulationSchema.index({ userId: 1, category: 1 });
simulationSchema.index({ userId: 1, status: 1 });

export const SimulationModel = mongoose.model<ISimulation>('Simulation', simulationSchema);
