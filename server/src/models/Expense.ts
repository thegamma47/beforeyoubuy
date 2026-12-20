import mongoose, { Schema, type Document, type Types } from 'mongoose';

export type ExpenseCategory =
  | 'maintenance'
  | 'repair'
  | 'electricity'
  | 'accessories'
  | 'consumables'
  | 'insurance'
  | 'other';

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'maintenance',
  'repair',
  'electricity',
  'accessories',
  'consumables',
  'insurance',
  'other',
];

export interface IExpense extends Document {
  userId: Types.ObjectId;
  purchaseId: Types.ObjectId;
  name: string;
  category: ExpenseCategory;
  amount: number;
  date: Date;
  notes?: string;
  receiptUrl?: string;
  isUnexpected: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const expenseSchema = new Schema<IExpense>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    purchaseId: { type: Schema.Types.ObjectId, ref: 'Purchase', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 140 },
    category: { type: String, enum: EXPENSE_CATEGORIES, required: true },
    amount: { type: Number, required: true, min: 0 },
    date: { type: Date, required: true, default: Date.now },
    notes: { type: String, trim: true, maxlength: 500 },
    receiptUrl: { type: String, trim: true, maxlength: 500 },
    isUnexpected: { type: Boolean, default: false },
  },
  { timestamps: true }
);

expenseSchema.index({ userId: 1, purchaseId: 1, date: -1 });
expenseSchema.index({ userId: 1, date: -1 });

export const ExpenseModel = mongoose.model<IExpense>('Expense', expenseSchema);
