import {
  createHash,
  createHmac,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from 'node:crypto';
import type { NextRequest, NextResponse } from 'next/server';
import { HttpError } from '@/lib/api-http';
import type { AuthUser } from '@/types/hishab';

export const SESSION_COOKIE_NAME = 'fintech_session';
export const SESSION_MAX_AGE_SECONDS = 2592000; // 30 days

interface SessionPayload {
  sub: string;
  username: string;
  exp: number;
}

function getSigningSecret(): string {
  return (
    process.env.AUTH_SECRET?.trim() ||
    (process.env.TURSO_AUTH_TOKEN
      ? createHash('sha256')
          .update(process.env.TURSO_AUTH_TOKEN + ':fintech-session')
          .digest('hex')
      : 'dev-local-fallback-secret')
  );
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;

  const [salt, hashHex] = parts;
  if (!salt || !hashHex) return false;

  try {
    const expectedBuf = Buffer.from(hashHex, 'hex');
    if (expectedBuf.length !== 64) return false;
    const derivedBuf = scryptSync(password, salt, 64);
    if (derivedBuf.length !== expectedBuf.length) return false;
    return timingSafeEqual(derivedBuf, expectedBuf);
  } catch {
    return false;
  }
}

export function signSessionToken(user: AuthUser): string {
  const payload: SessionPayload = {
    sub: user.id,
    username: user.username,
    exp: Date.now() + SESSION_MAX_AGE_SECONDS * 1000,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString(
    'base64url'
  );
  const sigB64 = createHmac('sha256', getSigningSecret())
    .update(payloadB64)
    .digest('base64url');
  return `${payloadB64}.${sigB64}`;
}

export function verifySessionToken(token: string): AuthUser | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  try {
    const expectedSig = createHmac('sha256', getSigningSecret())
      .update(payloadB64)
      .digest();
    const actualSig = Buffer.from(sigB64, 'base64url');
    if (expectedSig.length !== actualSig.length) return null;
    if (!timingSafeEqual(expectedSig, actualSig)) return null;

    const parsed = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf8')
    ) as Partial<SessionPayload>;

    if (
      typeof parsed.sub !== 'string' ||
      !parsed.sub ||
      typeof parsed.username !== 'string' ||
      !parsed.username ||
      typeof parsed.exp !== 'number' ||
      parsed.exp <= Date.now()
    ) {
      return null;
    }

    return {
      id: parsed.sub,
      username: parsed.username,
    };
  } catch {
    return null;
  }
}

export async function getSessionFromRequest(
  req: NextRequest
): Promise<AuthUser | null> {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

export async function requireAuth(req: NextRequest): Promise<AuthUser> {
  const user = await getSessionFromRequest(req);
  if (!user) {
    throw new HttpError(401, 'Unauthorized');
  }
  return user;
}

export function attachSessionCookie(res: NextResponse, user: AuthUser): void {
  const token = signSessionToken(user);
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS,
    secure: process.env.NODE_ENV === 'production',
  });
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
    secure: process.env.NODE_ENV === 'production',
  });
}
