import { NextRequest, NextResponse } from 'next/server';

import { normalizeUsername } from './validation';

export const SESSION_COOKIE_NAME = 'auth';
export const SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60;

const SESSION_VERSION = 1;

export type UserRole = 'owner' | 'admin' | 'user';

export interface VerifiedSession {
  version: number;
  username: string;
  issuedAt: number;
  expiresAt: number;
}

interface SignedSessionPayload extends VerifiedSession {
  role?: UserRole;
}

function getSigningSecret(): string | null {
  const secret = (process.env.AUTH_SECRET || process.env.PASSWORD)?.trim();
  return secret ? secret : null;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let index = 0; index < bytes.length; index += 1) {
    binary += String.fromCharCode(bytes[index]);
  }
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/u, '');
}

function stringToBase64Url(value: string): string {
  return bytesToBase64Url(new TextEncoder().encode(value));
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join(
    ''
  );
}

function hexToBytes(value: string): Uint8Array | null {
  if (!/^[0-9a-f]+$/iu.test(value) || value.length % 2 !== 0) return null;
  const bytes = new Uint8Array(value.length / 2);
  for (let index = 0; index < bytes.length; index += 1) {
    bytes[index] = Number.parseInt(value.slice(index * 2, index * 2 + 2), 16);
  }
  return bytes;
}

async function importSigningKey(secret: string): Promise<CryptoKey> {
  return globalThis.crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

export async function createSessionCookieValue(
  username: string,
  role?: UserRole
): Promise<string> {
  const secret = getSigningSecret();
  if (!secret) {
    throw new Error('未配置 AUTH_SECRET 或 PASSWORD，无法创建登录会话');
  }
  const normalizedUsername = normalizeUsername(username);
  if (!normalizedUsername) {
    throw new Error('用户名不能为空');
  }

  const now = Date.now();
  const payload: SignedSessionPayload = {
    version: SESSION_VERSION,
    username: normalizedUsername,
    issuedAt: now,
    expiresAt: now + SESSION_MAX_AGE_SECONDS * 1000,
    ...(role ? { role } : {}),
  };
  const encodedPayload = stringToBase64Url(JSON.stringify(payload));
  const signature = await globalThis.crypto.subtle.sign(
    'HMAC',
    await importSigningKey(secret),
    new TextEncoder().encode(encodedPayload)
  );

  return `${encodedPayload}.${bytesToHex(new Uint8Array(signature))}`;
}

export async function verifySessionCookieValue(
  value: string,
  now = Date.now()
): Promise<VerifiedSession | null> {
  const secret = getSigningSecret();
  if (!secret || !value) return null;

  const [encodedPayload, signatureRaw, ...rest] = value.split('.');
  if (!encodedPayload || !signatureRaw || rest.length > 0) return null;

  try {
    const signature = hexToBytes(signatureRaw);
    if (!signature) return null;

    const validSignature = await globalThis.crypto.subtle.verify(
      'HMAC',
      await importSigningKey(secret),
      signature,
      new TextEncoder().encode(encodedPayload)
    );
    if (!validSignature) return null;

    const payload = JSON.parse(
      atob(encodedPayload.replace(/-/g, '+').replace(/_/g, '/'))
    ) as SignedSessionPayload;
    const normalizedUsername = normalizeUsername(payload.username);

    if (
      payload.version !== SESSION_VERSION ||
      typeof payload.username !== 'string' ||
      !normalizedUsername ||
      normalizedUsername !== payload.username ||
      !Number.isSafeInteger(payload.issuedAt) ||
      !Number.isSafeInteger(payload.expiresAt) ||
      payload.issuedAt > now + 60_000 ||
      payload.expiresAt <= now ||
      payload.expiresAt <= payload.issuedAt
    ) {
      return null;
    }

    return {
      version: payload.version,
      username: normalizedUsername,
      issuedAt: payload.issuedAt,
      expiresAt: payload.expiresAt,
    };
  } catch {
    return null;
  }
}

export async function getVerifiedSession(
  request: NextRequest
): Promise<VerifiedSession | null> {
  const cookie = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!cookie) return null;
  return verifySessionCookieValue(cookie);
}

export function setSessionCookie(
  response: NextResponse,
  cookieValue: string
): void {
  response.cookies.set(SESSION_COOKIE_NAME, cookieValue, {
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS,
    sameSite: 'lax',
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
  });
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set(SESSION_COOKIE_NAME, '', {
    path: '/',
    maxAge: 0,
    expires: new Date(0),
    sameSite: 'lax',
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
  });
}
