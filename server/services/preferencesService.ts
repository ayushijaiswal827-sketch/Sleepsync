import { ENV } from '../config/env.ts';
import { getDatabase } from '../db/database.ts';
import type {
  PreferencesDTO,
  ProfileRole,
  UpsertPreferencesInput,
} from '../types/sleep.ts';

interface PreferencesRow {
  user_id: string;
  target_minutes: number;
  reminder_time: string;
  reminder_enabled: number;
  profile_role: string;
}

const DEFAULT_PREFERENCES: Omit<PreferencesDTO, 'user_id'> = {
  target_minutes: 480,
  reminder_time: '22:30',
  reminder_enabled: true,
  profile_role: 'Student',
};

function mapRowToDTO(row: PreferencesRow): PreferencesDTO {
  const role: ProfileRole = row.profile_role === 'Adult' ? 'Adult' : 'Student';
  return {
    user_id: row.user_id,
    target_minutes: row.target_minutes,
    reminder_time: row.reminder_time,
    reminder_enabled: row.reminder_enabled !== 0,
    profile_role: role,
  };
}

export function getPreferences(
  userId: string = ENV.DEFAULT_USER_ID
): PreferencesDTO {
  const db = getDatabase();
  const row = db
    .prepare(
      `
      SELECT user_id, target_minutes, reminder_time, reminder_enabled, profile_role
      FROM preferences
      WHERE user_id = ?
    `
    )
    .get(userId) as PreferencesRow | undefined;

  if (row) {
    return mapRowToDTO(row);
  }

  // Persist initial default row on first read so preferences table always matches
  return upsertPreferences({
    user_id: userId,
    ...DEFAULT_PREFERENCES,
  });
}

export function upsertPreferences(
  input: UpsertPreferencesInput
): PreferencesDTO {
  const db = getDatabase();
  db.prepare(
    `
    INSERT INTO preferences (
      user_id,
      target_minutes,
      reminder_time,
      reminder_enabled,
      profile_role
    )
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET
      target_minutes = excluded.target_minutes,
      reminder_time = excluded.reminder_time,
      reminder_enabled = excluded.reminder_enabled,
      profile_role = excluded.profile_role
  `
  ).run(
    input.user_id,
    input.target_minutes,
    input.reminder_time,
    input.reminder_enabled ? 1 : 0,
    input.profile_role
  );

  const saved = db
    .prepare(
      `
      SELECT user_id, target_minutes, reminder_time, reminder_enabled, profile_role
      FROM preferences
      WHERE user_id = ?
    `
    )
    .get(input.user_id) as PreferencesRow;

  return mapRowToDTO(saved);
}
