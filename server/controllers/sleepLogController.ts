import type { NextFunction, Response } from 'express';
import { getDatabaseFileStats } from '../db/database.ts';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.ts';
import { getPreferences } from '../services/preferencesService.ts';
import {
  computeWeeklySummary,
  generateRuleBasedInsights,
} from '../services/sleepCalculationService.ts';
import {
  createSleepLog,
  deleteAllSleepLogs,
  deleteSleepLog,
  getAllSleepLogs,
  getSleepLogById,
  seedSampleSleepLogs,
  updateSleepLog,
} from '../services/sleepLogService.ts';
import {
  validateCreateSleepLogBody,
  validateRecordId,
  validateUpdateSleepLogBody,
  validateWindowDaysQuery,
} from '../validation/sleepValidation.ts';

export function createSleepLogHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    const userId = req.authUser!.id;
    const validated = validateCreateSleepLogBody(req.body);
    const created = createSleepLog({
      ...validated,
      user_id: userId,
    });
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
}

export function listSleepLogsHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    const userId = req.authUser!.id;
    const records = getAllSleepLogs(userId);
    const dbStats = getDatabaseFileStats();
    const usingSampleData =
      records.length > 0 &&
      records.every((record) => record.id.startsWith('sample_sleep_'));

    res.status(200).json({
      records,
      count: records.length,
      storage: {
        engine: 'sqlite',
        sizeBytes: dbStats.sizeBytes,
        usingSampleData,
      },
    });
  } catch (err) {
    next(err);
  }
}

export function getSleepLogByIdHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    const id = validateRecordId(req.params.id);
    const userId = req.authUser!.id;
    const record = getSleepLogById(id, userId);

    if (!record) {
      res.status(404).json({ error: `Sleep log "${id}" not found.` });
      return;
    }

    res.status(200).json(record);
  } catch (err) {
    next(err);
  }
}

export function updateSleepLogHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    const id = validateRecordId(req.params.id);
    const userId = req.authUser!.id;
    const existing = getSleepLogById(id, userId);

    if (!existing) {
      res.status(404).json({ error: `Sleep log "${id}" not found.` });
      return;
    }

    const validatedUpdate = validateUpdateSleepLogBody(req.body, existing);
    const updated = updateSleepLog(id, validatedUpdate, userId);

    if (!updated) {
      res.status(404).json({ error: `Sleep log "${id}" not found.` });
      return;
    }

    res.status(200).json(updated);
  } catch (err) {
    next(err);
  }
}

export function deleteSleepLogHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    const id = validateRecordId(req.params.id);
    const userId = req.authUser!.id;
    const removed = deleteSleepLog(id, userId);

    if (!removed) {
      res.status(404).json({ error: `Sleep log "${id}" not found.` });
      return;
    }

    res.status(200).json({ deleted: true, id });
  } catch (err) {
    next(err);
  }
}

export function clearSleepLogsHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    const userId = req.authUser!.id;
    const deletedCount = deleteAllSleepLogs(userId);
    res.status(200).json({ cleared: true, deletedCount });
  } catch (err) {
    next(err);
  }
}

export function loadSampleSleepLogsHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    const userId = req.authUser!.id;
    const records = seedSampleSleepLogs(userId);
    res.status(201).json({
      records,
      count: records.length,
      sampleData: true,
    });
  } catch (err) {
    next(err);
  }
}

export function getWeeklyAnalyticsHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    const userId = req.authUser!.id;
    const windowDays = validateWindowDaysQuery(req.query.days);
    const logs = getAllSleepLogs(userId);
    const prefs = getPreferences(userId);
    const summary = computeWeeklySummary(logs, prefs.target_minutes, windowDays);

    res.status(200).json({
      windowDays,
      target_minutes: prefs.target_minutes,
      summary,
    });
  } catch (err) {
    next(err);
  }
}

export function getRuleBasedInsightsHandler(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    const userId = req.authUser!.id;
    const logs = getAllSleepLogs(userId);
    const prefs = getPreferences(userId);
    const summary = computeWeeklySummary(logs, prefs.target_minutes, 7);
    const payload = generateRuleBasedInsights(logs, summary, prefs);

    res.status(200).json(payload);
  } catch (err) {
    next(err);
  }
}
