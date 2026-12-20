import mongoose, { Schema, type Document } from 'mongoose';

export interface IUser extends Document {
  name: string;
  email: string;
  passwordHash: string;
  emailVerified: boolean;
  emailVerificationTokenHash?: string;
  passwordResetTokenHash?: string;
  passwordResetExpiresAt?: Date;
  profile: {
    city?: string;
    currency: string;
    defaultElectricityTariff: number;
    monthlyIncome?: number;
  };
  preferences: {
    theme: 'light' | 'dark' | 'system';
    inflationRate: number;
    includeInflationByDefault: boolean;
  };
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 160,
    },
    passwordHash: { type: String, required: true, select: false },
    emailVerified: { type: Boolean, default: false },
    emailVerificationTokenHash: { type: String, select: false },
    passwordResetTokenHash: { type: String, select: false },
    passwordResetExpiresAt: { type: Date, select: false },
    profile: {
      city: { type: String, trim: true, maxlength: 80 },
      currency: { type: String, default: 'INR' },
      defaultElectricityTariff: { type: Number, default: 8, min: 0, max: 100 },
      monthlyIncome: { type: Number, min: 0 },
    },
    preferences: {
      theme: { type: String, enum: ['light', 'dark', 'system'], default: 'light' },
      inflationRate: { type: Number, default: 6, min: 0, max: 30 },
      includeInflationByDefault: { type: Boolean, default: false },
    },
  },
  { timestamps: true }
);

export const UserModel = mongoose.model<IUser>('User', userSchema);
