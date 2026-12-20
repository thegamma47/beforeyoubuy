import type { Request, Response, NextFunction } from 'express';
import { AUTH_COOKIE_NAME, verifyAuthToken } from '../utils/auth.js';
import { Errors } from '../utils/AppError.js';
import { UserModel } from '../models/User.js';

export interface AuthenticatedRequest extends Request {
  userId?: string;
  userEmail?: string;
}

export async function requireAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const cookieToken = req.cookies?.[AUTH_COOKIE_NAME] as string | undefined;
    const authHeader = req.headers.authorization;
    const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;
    const token = cookieToken || bearerToken;

    if (!token) {
      next(Errors.unauthorized('Please sign in to continue'));
      return;
    }

    const payload = verifyAuthToken(token);
    const exists = await UserModel.exists({ _id: payload.sub });
    if (!exists) {
      next(Errors.unauthorized('Session expired — please sign in again'));
      return;
    }

    req.userId = payload.sub;
    req.userEmail = payload.email;
    next();
  } catch {
    next(Errors.unauthorized('Invalid or expired session token'));
  }
}
