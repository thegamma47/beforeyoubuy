import mongoose, { Schema, type Document, type Types } from 'mongoose';
import type { ProductCategory } from '../modules/calculations/types.js';
import { PRODUCT_CATEGORIES } from './Simulation.js';

export type OwnershipStatus = 'active' | 'sold' | 'retired' | 'returned';

export interface IPurchase extends Document {
  userId: Types.ObjectId;
  simulationId?: Types.ObjectId;
  productName: string;
  category: ProductCategory;
  brand?: string;
  purchaseDate: Date;
  actualPurchasePrice: number;
  estimatedTotalCostSnapshot: number;
  estimatedOperatingCostSnapshot: number;
  ownershipDurationYears: number;
  ownershipStatus: OwnershipStatus;
  salePrice?: number;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const purchaseSchema = new Schema<IPurchase>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    simulationId: { type: Schema.Types.ObjectId, ref: 'Simulation' },
    productName: { type: String, required: true, trim: true, maxlength: 140 },
    category: { type: String, enum: PRODUCT_CATEGORIES, required: true },
    brand: { type: String, trim: true, maxlength: 80 },
    purchaseDate: { type: Date, required: true, default: Date.now },
    actualPurchasePrice: { type: Number, required: true, min: 0 },
    estimatedTotalCostSnapshot: { type: Number, default: 0, min: 0 },
    estimatedOperatingCostSnapshot: { type: Number, default: 0, min: 0 },
    ownershipDurationYears: { type: Number, default: 3, min: 0.5, max: 20 },
    ownershipStatus: {
      type: String,
      enum: ['active', 'sold', 'retired', 'returned'],
      default: 'active',
    },
    salePrice: { type: Number, min: 0 },
    notes: { type: String, trim: true, maxlength: 800 },
  },
  { timestamps: true }
);

purchaseSchema.index({ userId: 1, purchaseDate: -1 });
purchaseSchema.index({ userId: 1, ownershipStatus: 1 });

export const PurchaseModel = mongoose.model<IPurchase>('Purchase', purchaseSchema);
