import crypto from 'node:crypto';
import { ENV } from '../config/env.ts';
import { getDatabase } from '../db/database.ts';
import type {
  CreateSleepLogInput,
  SleepLogDTO,
  SleepLogRow,
  SleepQuality,
  UpdateSleepLogInput,
} from '../types/sleep.ts';
import {
  addDaysToDateString,
  getLocalDateString,
  parseTimeToMinutes,
  toSleepLogDTO,
} from './sleepCalculationService.ts';

function generateRecordId(): string {
  return crypto.randomUUID();
}

function buildBedAndWakeIso(
  wakeupDate: string,
  bedtime: string,
  wakeupTime: string
): { bed_at: string; wake_at: string } {
  const bedMins = parseTimeToMinutes(bedtime) ?? 0;
  const wakeMins = parseTimeToMinutes(wakeupTime) ?? 0;
  const crossesMidnight = wakeMins < bedMins;
  const bedDate = crossesMidnight
    ? addDaysToDateString(wakeupDate, -1)
    : wakeupDate;
  return {
    bed_at: `${bedDate}T${bedtime}:00`,
    wake_at: `${wakeupDate}T${wakeupTime}:00`,
  };
}

export function createSleepLog(input: CreateSleepLogInput): SleepLogDTO {
  const db = getDatabase();
  const id = generateRecordId();

  const stmt = db.prepare(`
    INSERT INTO sleep_logs (id, user_id, bed_at, wake_at, quality, note)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  stmt.run(
    id,
    input.user_id,
    input.bed_at,
    input.wake_at,
    input.quality,
    input.note
  );

  return toSleepLogDTO({
    id,
    user_id: input.user_id,
    bed_at: input.bed_at,
    wake_at: input.wake_at,
    quality: input.quality,
    note: input.note,
  });
}

export function getAllSleepLogs(
  userId: string = ENV.DEFAULT_USER_ID
): SleepLogDTO[] {
  const db = getDatabase();
  const stmt = db.prepare(`
    SELECT id, user_id, bed_at, wake_at, quality, note
    FROM sleep_logs
    WHERE user_id = ?
    ORDER BY wake_at DESC
  `);

  const rows = stmt.all(userId) as SleepLogRow[];
  return rows.map(toSleepLogDTO);
}

export function getSleepLogById(
  id: string,
  userId: string = ENV.DEFAULT_USER_ID
): SleepLogDTO | null {
  const db = getDatabase();
  const stmt = db.prepare(`
    SELECT id, user_id, bed_at, wake_at, quality, note
    FROM sleep_logs
    WHERE id = ? AND user_id = ?
  `);

  const row = stmt.get(id, userId) as SleepLogRow | undefined;
  return row ? toSleepLogDTO(row) : null;
}

export function updateSleepLog(
  id: string,
  input: Required<UpdateSleepLogInput>,
  userId: string = ENV.DEFAULT_USER_ID
): SleepLogDTO | null {
  const db = getDatabase();
  const stmt = db.prepare(`
    UPDATE sleep_logs
    SET bed_at = ?, wake_at = ?, quality = ?, note = ?
    WHERE id = ? AND user_id = ?
  `);

  const result = stmt.run(
    input.bed_at,
    input.wake_at,
    input.quality,
    input.note,
    id,
    userId
  );

  if (result.changes === 0) {
    return null;
  }

  return getSleepLogById(id, userId);
}

export function deleteSleepLog(
  id: string,
  userId: string = ENV.DEFAULT_USER_ID
): boolean {
  const db = getDatabase();
  const stmt = db.prepare(`
    DELETE FROM sleep_logs
    WHERE id = ? AND user_id = ?
  `);
  const result = stmt.run(id, userId);
  return result.changes > 0;
}

export function deleteAllSleepLogs(userId: string = ENV.DEFAULT_USER_ID): number {
  const db = getDatabase();
  const stmt = db.prepare(`DELETE FROM sleep_logs WHERE user_id = ?`);
  const result = stmt.run(userId);
  return result.changes;
}

/**
 * Seeds a 10-day demo dataset ONLY when explicitly requested via POST /api/sleep-logs/sample.
 * Never called automatically on database startup so real records stay separate from sample data.
 */
export function seedSampleSleepLogs(
  userId: string = ENV.DEFAULT_USER_ID
): SleepLogDTO[] {
  const db = getDatabase();
  const today = getLocalDateString();

  const template: Array<{
    daysAgo: number;
    bedtime: string;
    wakeupTime: string;
    quality: SleepQuality;
    note: string;
  }> = [
    {
      daysAgo: 0,
      bedtime: '23:15',
      wakeupTime: '07:10',
      quality: 4,
      note: 'Finished algorithms assignment by 10:30 PM, read before bed.',
    },
    {
      daysAgo: 1,
      bedtime: '22:50',
      wakeupTime: '06:55',
      quality: 5,
      note: 'Consistent wind-down routine, felt refreshed in morning lecture.',
    },
    {
      daysAgo: 2,
      bedtime: '00:25',
      wakeupTime: '06:45',
      quality: 3,
      note: 'Late group project call; slightly groggy at wake-up.',
    },
    {
      daysAgo: 3,
      bedtime: '23:30',
      wakeupTime: '07:30',
      quality: 4,
      note: 'Solid 8 hours after evening walk.',
    },
    {
      daysAgo: 4,
      bedtime: '23:05',
      wakeupTime: '07:00',
      quality: 5,
      note: 'No screens 30 mins before sleep.',
    },
    {
      daysAgo: 5,
      bedtime: '01:10',
      wakeupTime: '06:50',
      quality: 2,
      note: 'Stayed up late studying for quiz and drank afternoon coffee.',
    },
    {
      daysAgo: 6,
      bedtime: '23:40',
      wakeupTime: '07:20',
      quality: 4,
      note: 'Recovered well with steady bedtime.',
    },
    {
      daysAgo: 7,
      bedtime: '22:45',
      wakeupTime: '06:50',
      quality: 5,
      note: 'Weekend rest and early morning sunlight.',
    },
    {
      daysAgo: 8,
      bedtime: '00:15',
      wakeupTime: '08:15',
      quality: 4,
      note: 'Slept in slightly on weekend; total 8 hours.',
    },
    {
      daysAgo: 9,
      bedtime: '23:50',
      wakeupTime: '06:40',
      quality: 3,
      note: 'Busy weekday schedule, shorter sleep window.',
    },
  ];

  const insertStmt = db.prepare(`
    INSERT OR REPLACE INTO sleep_logs (id, user_id, bed_at, wake_at, quality, note)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const runTransaction = db.transaction(() => {
    db.prepare(`DELETE FROM sleep_logs WHERE user_id = ?`).run(userId);
    template.forEach((item, idx) => {
      const wakeDate = addDaysToDateString(today, -item.daysAgo);
      const { bed_at, wake_at } = buildBedAndWakeIso(
        wakeDate,
        item.bedtime,
        item.wakeupTime
      );
      insertStmt.run(
        `sample_sleep_${userId}_${idx + 1}`,
        userId,
        bed_at,
        wake_at,
        item.quality,
        item.note
      );
    });
  });

  runTransaction();
  return getAllSleepLogs(userId);
}
