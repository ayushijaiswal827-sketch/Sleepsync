import type { NextFunction, Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.ts';
import {
  getPreferences,
  upsertPreferences,
} from '../services/preferencesService.ts';
import { validatePreferencesBody } from '../validation/sleepValidation.ts';

export function getPreferencesHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    const userId = req.authUser!.id;
    const preferences = getPreferences(userId);
    res.status(200).json(preferences);
  } catch (err) {
    next(err);
  }
}

export function updatePreferencesHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    const userId = req.authUser!.id;
    const validated = validatePreferencesBody(req.body);
    const updated = upsertPreferences({
      ...validated,
      user_id: userId,
    });
    res.status(200).json(updated);
  } catch (err) {
    next(err);
  }
}
