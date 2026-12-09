import type { NextFunction, Request, Response } from 'express';
import {
  clearSessionCookie,
  extractSessionTokenFromRequest,
  setSessionCookie,
  type AuthenticatedRequest,
} from '../middleware/authMiddleware.ts';
import {
  getAuthBootstrapStatus,
  loginUser,
  revokeSessionToken,
  signupUser,
} from '../services/authService.ts';
import {
  validateLoginBody,
  validateSignupBody,
} from '../validation/sleepValidation.ts';

export function authStatusHandler(
  _req: Request,
  res: Response,
  next: NextFunction
): void {
  try {
    const status = getAuthBootstrapStatus();
    res.status(200).json(status);
  } catch (err) {
    next(err);
  }
}

export function signupHandler(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  try {
    const input = validateSignupBody(req.body);
    const { user, rawSessionToken, migratedRecordsCount } = signupUser(input);
    setSessionCookie(req, res, rawSessionToken);
    res.status(201).json({
      user,
      migratedRecordsCount,
    });
  } catch (err) {
    next(err);
  }
}

export function loginHandler(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  try {
    const input = validateLoginBody(req.body);
    const { user, rawSessionToken } = loginUser(input);
    setSessionCookie(req, res, rawSessionToken);
    res.status(200).json({ user });
  } catch (err) {
    next(err);
  }
}

export function currentUserHandler(
  req: AuthenticatedRequest,
  res: Response
): void {
  res.status(200).json({ user: req.authUser });
}

export function logoutHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    const { token } = extractSessionTokenFromRequest(req);
    if (token) {
      revokeSessionToken(token);
    }
    clearSessionCookie(req, res);
    res.status(200).json({ signedOut: true });
  } catch (err) {
    next(err);
  }
}
