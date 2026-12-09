import type { NextFunction, Request, Response } from 'express';
import { getUserBySessionToken } from '../services/authService.ts';
import type { AuthUserDTO } from '../types/sleep.ts';
import { HttpError } from '../validation/sleepValidation.ts';

export const SESSION_COOKIE_NAME = 'sleepsync_session';
const COOKIE_MAX_AGE_SECONDS = 7 * 24 * 60 * 60; // 7 days
const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export interface AuthenticatedRequest extends Request {
  authUser?: AuthUserDTO;
  sessionToken?: string;
}

export function parseCookieHeader(
  cookieHeader: string | undefined,
  cookieName: string
): string | null {
  if (!cookieHeader) return null;
  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    if (key === cookieName) {
      const value = pair.slice(idx + 1).trim();
      try {
        return decodeURIComponent(value);
      } catch {
        return value;
      }
    }
  }
  return null;
}

function isHttpsRequest(req: Request): boolean {
  if (req.secure) return true;
  const forwardedProto = req.get('x-forwarded-proto');
  if (!forwardedProto) return false;
  return forwardedProto
    .split(',')
    .some((proto) => proto.trim().toLowerCase() === 'https');
}

export function setSessionCookie(
  req: Request,
  res: Response,
  rawToken: string
): void {
  const encoded = encodeURIComponent(rawToken);
  if (isHttpsRequest(req)) {
    res.setHeader(
      'Set-Cookie',
      `${SESSION_COOKIE_NAME}=${encoded}; Path=/; Max-Age=${COOKIE_MAX_AGE_SECONDS}; HttpOnly; SameSite=None; Secure; Partitioned`
    );
  } else {
    res.setHeader(
      'Set-Cookie',
      `${SESSION_COOKIE_NAME}=${encoded}; Path=/; Max-Age=${COOKIE_MAX_AGE_SECONDS}; HttpOnly; SameSite=Lax`
    );
  }
}

export function clearSessionCookie(req: Request, res: Response): void {
  if (isHttpsRequest(req)) {
    res.setHeader(
      'Set-Cookie',
      `${SESSION_COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; SameSite=None; Secure; Partitioned`
    );
  } else {
    res.setHeader(
      'Set-Cookie',
      `${SESSION_COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax`
    );
  }
}

function extractBearerToken(req: Request): string | null {
  const authHeader = req.get('authorization');
  if (!authHeader) return null;
  const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
  return match ? match[1].trim() : null;
}

function verifyCsrfForCookieMutation(req: Request): void {
  if (!MUTATING_METHODS.has(req.method.toUpperCase())) {
    return;
  }

  const origin = req.get('origin');
  const expectedHost = (
    req.get('x-forwarded-host') ??
    req.get('host') ??
    ''
  )
    .split(',')[0]
    .trim()
    .toLowerCase();

  let originMatchesHost = false;
  if (origin) {
    try {
      const originHost = new URL(origin).host.toLowerCase();
      originMatchesHost = Boolean(expectedHost && originHost === expectedHost);
    } catch {
      originMatchesHost = false;
    }

    // If an Origin header is supplied by a browser and does not match this host, reject immediately
    if (!originMatchesHost) {
      throw new HttpError(403, 'Cross-origin request blocked.');
    }
  }

  const hasCustomHeader = Boolean(req.get('x-requested-with'));
  if (!originMatchesHost && !hasCustomHeader) {
    throw new HttpError(
      403,
      'Missing CSRF verification header for cookie-authenticated mutation.'
    );
  }
}

export function extractSessionTokenFromRequest(req: Request): {
  token: string | null;
  viaCookie: boolean;
} {
  const bearer = extractBearerToken(req);
  if (bearer) {
    return { token: bearer, viaCookie: false };
  }
  const cookieToken = parseCookieHeader(req.headers.cookie, SESSION_COOKIE_NAME);
  return { token: cookieToken, viaCookie: Boolean(cookieToken) };
}

export function requireAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): void {
  try {
    const { token, viaCookie } = extractSessionTokenFromRequest(req);
    if (!token) {
      throw new HttpError(401, 'Authentication required. Please sign in.');
    }

    if (viaCookie) {
      verifyCsrfForCookieMutation(req);
    }

    const user = getUserBySessionToken(token);
    if (!user) {
      throw new HttpError(401, 'Your session has expired. Please sign in again.');
    }

    req.authUser = user;
    req.sessionToken = token;
    next();
  } catch (err) {
    next(err);
  }
}
