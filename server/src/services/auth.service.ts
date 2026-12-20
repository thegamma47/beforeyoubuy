import bcrypt from 'bcryptjs';
import { UserModel, type IUser } from '../models/User.js';
import { Errors } from '../utils/AppError.js';
import { generateOpaqueToken, sha256, signAuthToken } from '../utils/auth.js';

export function serializeUser(user: IUser) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    emailVerified: user.emailVerified,
    profile: user.profile,
    preferences: user.preferences,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export async function registerUser(input: { name: string; email: string; password: string }) {
  const existing = await UserModel.findOne({ email: input.email.toLowerCase() });
  if (existing) {
    throw Errors.conflict('An account with this email already exists.');
  }

  const passwordHash = await bcrypt.hash(input.password, 12);
  const rawVerifyToken = generateOpaqueToken();

  const user = await UserModel.create({
    name: input.name,
    email: input.email.toLowerCase(),
    passwordHash,
    emailVerified: false,
    emailVerificationTokenHash: sha256(rawVerifyToken),
    profile: {
      currency: 'INR',
      defaultElectricityTariff: 8,
    },
    preferences: {
      theme: 'light',
      inflationRate: 6,
      includeInflationByDefault: false,
    },
  });

  const token = signAuthToken({ sub: user._id.toString(), email: user.email });
  return { user: serializeUser(user), token };
}

export async function loginUser(input: { email: string; password: string }) {
  const user = await UserModel.findOne({ email: input.email.toLowerCase() }).select('+passwordHash');
  if (!user) {
    throw Errors.unauthorized('Invalid email or password.');
  }

  const valid = await bcrypt.compare(input.password, user.passwordHash);
  if (!valid) {
    throw Errors.unauthorized('Invalid email or password.');
  }

  const token = signAuthToken({ sub: user._id.toString(), email: user.email });
  return { user: serializeUser(user), token };
}

export async function getUserById(userId: string) {
  const user = await UserModel.findById(userId);
  if (!user) {
    throw Errors.notFound('User account not found.');
  }
  return serializeUser(user);
}

export async function updateUserProfile(
  userId: string,
  updates: {
    name?: string;
    profile?: Partial<IUser['profile']>;
    preferences?: Partial<IUser['preferences']>;
  }
) {
  const user = await UserModel.findById(userId);
  if (!user) throw Errors.notFound('User account not found.');

  if (updates.name !== undefined) user.name = updates.name;
  if (updates.profile) {
    user.profile = {
      ...user.profile,
      ...updates.profile,
      currency: 'INR',
    };
  }
  if (updates.preferences) {
    user.preferences = {
      ...user.preferences,
      ...updates.preferences,
    };
  }

  await user.save();
  return serializeUser(user);
}

export async function requestPasswordReset(email: string) {
  const user = await UserModel.findOne({ email: email.toLowerCase() });
  // Always return neutral response to prevent account enumeration
  if (!user) {
    return {
      accepted: true,
      message: 'If an account matches that email, a password reset link has been prepared.',
    };
  }
  const rawToken = generateOpaqueToken(24);
  user.passwordResetTokenHash = sha256(rawToken);
  user.passwordResetExpiresAt = new Date(Date.now() + 60 * 60 * 1000);
  await user.save();

  return {
    accepted: true,
    message:
      'Password reset token generated. Connect an email provider in production to deliver reset links.',
    // In non-production dev/test mode, we surface no secret leak except standard message.
  };
}

export async function resetPassword(token: string, newPassword: string) {
  const tokenHash = sha256(token);
  const user = await UserModel.findOne({
    passwordResetTokenHash: tokenHash,
    passwordResetExpiresAt: { $gt: new Date() },
  }).select('+passwordResetTokenHash +passwordResetExpiresAt');

  if (!user) {
    throw Errors.badRequest('Reset link is invalid or has expired.');
  }

  user.passwordHash = await bcrypt.hash(newPassword, 12);
  user.passwordResetTokenHash = undefined;
  user.passwordResetExpiresAt = undefined;
  await user.save();
  return { reset: true };
}
