import { Router } from 'express';
import {
  clearSleepLogsHandler,
  createSleepLogHandler,
  deleteSleepLogHandler,
  getRuleBasedInsightsHandler,
  getSleepLogByIdHandler,
  getWeeklyAnalyticsHandler,
  listSleepLogsHandler,
  loadSampleSleepLogsHandler,
  updateSleepLogHandler,
} from '../controllers/sleepLogController.ts';
import { requireAuth } from '../middleware/authMiddleware.ts';

export const sleepLogRouter = Router();

sleepLogRouter.use(requireAuth);

// Named endpoints must be registered before "/:id"
sleepLogRouter.get('/analytics', getWeeklyAnalyticsHandler);
sleepLogRouter.get('/insights', getRuleBasedInsightsHandler);
sleepLogRouter.post('/sample', loadSampleSleepLogsHandler);

// Core REST CRUD endpoints
sleepLogRouter.post('/', createSleepLogHandler);
sleepLogRouter.get('/', listSleepLogsHandler);
sleepLogRouter.delete('/', clearSleepLogsHandler);
sleepLogRouter.get('/:id', getSleepLogByIdHandler);
sleepLogRouter.put('/:id', updateSleepLogHandler);
sleepLogRouter.delete('/:id', deleteSleepLogHandler);
