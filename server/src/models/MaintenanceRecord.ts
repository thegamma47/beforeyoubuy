import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface IMaintenanceRecord extends Document {
  userId: Types.ObjectId;
  purchaseId: Types.ObjectId;
  maintenanceType: string;
  amount: number;
  date?: Date;
  nextDueDate: Date;
  completed: boolean;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const maintenanceRecordSchema = new Schema<IMaintenanceRecord>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    purchaseId: { type: Schema.Types.ObjectId, ref: 'Purchase', required: true, index: true },
    maintenanceType: { type: String, required: true, trim: true, maxlength: 120 },
    amount: { type: Number, default: 0, min: 0 },
    date: { type: Date },
    nextDueDate: { type: Date, required: true, index: true },
    completed: { type: Boolean, default: false },
    notes: { type: String, trim: true, maxlength: 500 },
  },
  { timestamps: true }
);

maintenanceRecordSchema.index({ userId: 1, completed: 1, nextDueDate: 1 });

export const MaintenanceRecordModel = mongoose.model<IMaintenanceRecord>(
  'MaintenanceRecord',
  maintenanceRecordSchema
);
