import { ENV } from '../config/env.ts';
import type {
  CreateSleepLogInput,
  LoginInput,
  ProfileRole,
  SignupInput,
  SleepQuality,
  UpdateSleepLogInput,
  UpsertPreferencesInput,
} from '../types/sleep.ts';

export class HttpError extends Error {
  readonly statusCode: number;
  readonly details?: Record<string, string>;

  constructor(
    statusCode: number,
    message: string,
    details?: Record<string, string>
  ) {
    super(message);
    this.name = 'HttpError';
    this.statusCode = statusCode;
    this.details = details;
  }
}

export class ValidationError extends HttpError {
  constructor(message: string, details: Record<string, string> = {}) {
    super(400, message, details);
    this.name = 'ValidationError';
  }
}

const ISO_DATETIME_REGEX =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})?$/;
const TIME_24H_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;
const SAFE_ID_REGEX = /^[A-Za-z0-9_-]{1,128}$/;
const SAFE_USER_ID_REGEX = /^[A-Za-z0-9_-]{1,64}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateRecordId(rawId: unknown): string {
  if (typeof rawId !== 'string' || !SAFE_ID_REGEX.test(rawId.trim())) {
    throw new ValidationError('Invalid sleep log id format.', {
      id: 'ID must be 1–128 alphanumeric, underscore, or hyphen characters.',
    });
  }
  return rawId.trim();
}

export function validateUserId(rawUserId: unknown): string {
  if (rawUserId === undefined || rawUserId === null || rawUserId === '') {
    return ENV.DEFAULT_USER_ID;
  }
  if (
    typeof rawUserId !== 'string' ||
    !SAFE_USER_ID_REGEX.test(rawUserId.trim())
  ) {
    throw new ValidationError('Invalid user_id format.', {
      user_id:
        'user_id must be 1–64 alphanumeric, underscore, or hyphen characters.',
    });
  }
  return rawUserId.trim();
}

function normalizeIsoTimestamp(value: unknown, fieldName: string): string {
  if (typeof value !== 'string') {
    throw new ValidationError(`Invalid ${fieldName}.`, {
      [fieldName]: `${fieldName} must be an ISO-8601 datetime string (e.g. 2026-12-07T23:00:00).`,
    });
  }

  const trimmed = value.trim();
  if (!ISO_DATETIME_REGEX.test(trimmed)) {
    throw new ValidationError(`Invalid ${fieldName} format.`, {
      [fieldName]: `${fieldName} must match YYYY-MM-DDTHH:MM(:SS) format.`,
    });
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    throw new ValidationError(`Unparseable ${fieldName}.`, {
      [fieldName]: `${fieldName} does not represent a valid calendar date/time.`,
    });
  }

  // Normalize missing seconds ("YYYY-MM-DDTHH:MM") to ":00" for consistent sorting
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(trimmed)) {
    return `${trimmed}:00`;
  }
  return trimmed;
}

function validateSleepWindow(bedAt: string, wakeAt: string): void {
  const bedMs = new Date(bedAt).getTime();
  const wakeMs = new Date(wakeAt).getTime();

  if (Number.isNaN(bedMs) || Number.isNaN(wakeMs)) {
    throw new ValidationError('Invalid sleep timestamps provided.', {
      bed_at: 'Timestamps could not be parsed.',
    });
  }

  const diffMinutes = Math.round((wakeMs - bedMs) / 60000);
  if (diffMinutes <= 0) {
    throw new ValidationError(
      'wake_at must be later than bed_at. For overnight sleep crossing midnight, bed_at must have the prior evening date.',
      {
        wake_at: 'Wake-up timestamp must occur after bedtime timestamp.',
      }
    );
  }

  if (diffMinutes < 15) {
    throw new ValidationError(
      'Sleep duration must be at least 15 minutes.',
      {
        duration: 'Sleep duration must be at least 15 minutes.',
      }
    );
  }

  if (diffMinutes > 18 * 60) {
    throw new ValidationError(
      'Sleep duration cannot exceed 18 hours (1080 minutes).',
      {
        duration: 'Sleep duration exceeds 18 hours; please verify timestamps.',
      }
    );
  }

  // Allow 24h timezone buffer for clients across timezones while blocking far-future entries
  if (wakeMs > Date.now() + 24 * 60 * 60 * 1000) {
    throw new ValidationError('Future sleep records cannot be logged.', {
      wake_at: 'wake_at cannot be in the future.',
    });
  }
}

function validateQuality(rawQuality: unknown): SleepQuality {
  const num = Number(rawQuality);
  if (!Number.isInteger(num) || num < 1 || num > 5) {
    throw new ValidationError('Invalid sleep quality rating.', {
      quality: 'quality must be an integer between 1 and 5.',
    });
  }
  return num as SleepQuality;
}

function validateNote(rawNote: unknown): string {
  if (rawNote === undefined || rawNote === null) {
    return '';
  }
  if (typeof rawNote !== 'string') {
    throw new ValidationError('Invalid note field.', {
      note: 'note must be a string.',
    });
  }
  const trimmed = rawNote.trim();
  if (trimmed.length > 280) {
    throw new ValidationError('Note exceeds maximum length.', {
      note: 'note must be 280 characters or fewer.',
    });
  }
  return trimmed;
}

export function validateCreateSleepLogBody(body: unknown): CreateSleepLogInput {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ValidationError('Request body must be a JSON object.');
  }

  const obj = body as Record<string, unknown>;
  const errors: Record<string, string> = {};

  let user_id = ENV.DEFAULT_USER_ID;
  try {
    user_id = validateUserId(obj.user_id);
  } catch (err) {
    if (err instanceof ValidationError) Object.assign(errors, err.details);
  }

  let bed_at = '';
  try {
    bed_at = normalizeIsoTimestamp(obj.bed_at, 'bed_at');
  } catch (err) {
    if (err instanceof ValidationError) Object.assign(errors, err.details);
  }

  let wake_at = '';
  try {
    wake_at = normalizeIsoTimestamp(obj.wake_at, 'wake_at');
  } catch (err) {
    if (err instanceof ValidationError) Object.assign(errors, err.details);
  }

  let quality: SleepQuality = 3;
  try {
    quality = validateQuality(obj.quality);
  } catch (err) {
    if (err instanceof ValidationError) Object.assign(errors, err.details);
  }

  let note = '';
  try {
    note = validateNote(obj.note);
  } catch (err) {
    if (err instanceof ValidationError) Object.assign(errors, err.details);
  }

  if (Object.keys(errors).length > 0) {
    throw new ValidationError('Sleep log validation failed.', errors);
  }

  validateSleepWindow(bed_at, wake_at);

  return {
    user_id,
    bed_at,
    wake_at,
    quality,
    note,
  };
}

export function validateUpdateSleepLogBody(
  body: unknown,
  existing: { bed_at: string; wake_at: string; quality: SleepQuality; note: string }
): Required<UpdateSleepLogInput> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ValidationError('Request body must be a JSON object.');
  }

  const obj = body as Record<string, unknown>;
  const hasAnyUpdatableField =
    'bed_at' in obj || 'wake_at' in obj || 'quality' in obj || 'note' in obj;

  if (!hasAnyUpdatableField) {
    throw new ValidationError(
      'Provide at least one field to update (bed_at, wake_at, quality, or note).'
    );
  }

  const bed_at =
    obj.bed_at !== undefined
      ? normalizeIsoTimestamp(obj.bed_at, 'bed_at')
      : existing.bed_at;
  const wake_at =
    obj.wake_at !== undefined
      ? normalizeIsoTimestamp(obj.wake_at, 'wake_at')
      : existing.wake_at;

  validateSleepWindow(bed_at, wake_at);

  const quality =
    obj.quality !== undefined ? validateQuality(obj.quality) : existing.quality;
  const note =
    obj.note !== undefined ? validateNote(obj.note) : existing.note;

  return {
    bed_at,
    wake_at,
    quality,
    note,
  };
}

export function validatePreferencesBody(body: unknown): UpsertPreferencesInput {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ValidationError('Request body must be a JSON object.');
  }

  const obj = body as Record<string, unknown>;
  const errors: Record<string, string> = {};

  let user_id = ENV.DEFAULT_USER_ID;
  try {
    user_id = validateUserId(obj.user_id);
  } catch (err) {
    if (err instanceof ValidationError) Object.assign(errors, err.details);
  }

  const targetNum = Number(obj.target_minutes);
  if (!Number.isInteger(targetNum) || targetNum < 240 || targetNum > 720) {
    errors.target_minutes =
      'target_minutes must be an integer between 240 (4h) and 720 (12h).';
  }

  if (
    typeof obj.reminder_time !== 'string' ||
    !TIME_24H_REGEX.test(obj.reminder_time.trim())
  ) {
    errors.reminder_time =
      'reminder_time must be a valid 24-hour HH:MM string (e.g. "22:30").';
  }

  let reminder_enabled = true;
  if (obj.reminder_enabled !== undefined) {
    if (typeof obj.reminder_enabled !== 'boolean') {
      errors.reminder_enabled = 'reminder_enabled must be a boolean.';
    } else {
      reminder_enabled = obj.reminder_enabled;
    }
  }

  let profile_role: ProfileRole = 'Student';
  if (obj.profile_role !== undefined) {
    if (obj.profile_role !== 'Student' && obj.profile_role !== 'Adult') {
      errors.profile_role = 'profile_role must be either "Student" or "Adult".';
    } else {
      profile_role = obj.profile_role;
    }
  }

  if (Object.keys(errors).length > 0) {
    throw new ValidationError('Preferences validation failed.', errors);
  }

  return {
    user_id,
    target_minutes: targetNum,
    reminder_time: (obj.reminder_time as string).trim(),
    reminder_enabled,
    profile_role,
  };
}

export function validateWindowDaysQuery(rawDays: unknown): 7 | 14 {
  if (rawDays === undefined || rawDays === '') {
    return 7;
  }
  const num = Number(rawDays);
  if (num === 7 || num === 14) {
    return num;
  }
  throw new ValidationError('Invalid days query parameter.', {
    days: 'days must be either 7 or 14.',
  });
}

export function validateSignupBody(body: unknown): SignupInput {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ValidationError('Request body must be a JSON object.');
  }

  const obj = body as Record<string, unknown>;
  const errors: Record<string, string> = {};

  const name = typeof obj.name === 'string' ? obj.name.trim().replace(/\s+/g, ' ') : '';
  if (name.length < 2 || name.length > 80) {
    errors.name = 'Full name must be between 2 and 80 characters.';
  }

  const email = typeof obj.email === 'string' ? obj.email.trim().toLowerCase() : '';
  if (!email || email.length > 160 || !EMAIL_REGEX.test(email)) {
    errors.email = 'Please enter a valid email address.';
  }

  const password = typeof obj.password === 'string' ? obj.password : '';
  if (password.length < 8 || password.length > 128) {
    errors.password = 'Password must be between 8 and 128 characters.';
  }

  if (Object.keys(errors).length > 0) {
    throw new ValidationError('Signup validation failed.', errors);
  }

  return { name, email, password };
}

export function validateLoginBody(body: unknown): LoginInput {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ValidationError('Request body must be a JSON object.');
  }

  const obj = body as Record<string, unknown>;
  const errors: Record<string, string> = {};

  const email = typeof obj.email === 'string' ? obj.email.trim().toLowerCase() : '';
  if (!email || email.length > 160 || !EMAIL_REGEX.test(email)) {
    errors.email = 'Please enter a valid email address.';
  }

  const password = typeof obj.password === 'string' ? obj.password : '';
  if (password.length < 1 || password.length > 128) {
    errors.password = 'Please enter your password.';
  }

  if (Object.keys(errors).length > 0) {
    throw new ValidationError('Login validation failed.', errors);
  }

  return { email, password };
}

