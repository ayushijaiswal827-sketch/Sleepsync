import { Router } from 'express';
import {
  getPreferencesHandler,
  updatePreferencesHandler,
} from '../controllers/preferencesController.ts';
import { requireAuth } from '../middleware/authMiddleware.ts';

export const preferencesRouter = Router();

preferencesRouter.use(requireAuth);

preferencesRouter.get('/', getPreferencesHandler);
preferencesRouter.put('/', updatePreferencesHandler);
