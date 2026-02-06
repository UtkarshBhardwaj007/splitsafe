import jwt from 'jsonwebtoken';
import { cookies, headers } from 'next/headers';
import { NextRequest } from 'next/server';
import type { JWTPayload, AuthUser } from '@/types';

const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret-change-in-production';
const TOKEN_EXPIRY = '7d';
const COOKIE_NAME = 'auth_token';

export function generateToken(user: AuthUser): string {
  const payload: JWTPayload = {
    userId: user.id,
    email: user.email,
  };

  return jwt.sign(payload, JWT_SECRET, { expiresIn: TOKEN_EXPIRY });
}

export function verifyToken(token: string): JWTPayload | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as JWTPayload;
    return decoded;
  } catch {
    return null;
  }
}

export async function setAuthCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60, // 7 days
    path: '/',
  });
}

export async function removeAuthCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

export async function getAuthTokenFromCookies(): Promise<string | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME);
  return token?.value || null;
}

export function getAuthTokenFromRequest(request: NextRequest): string | null {
  // Check Authorization header first
  const authHeader = request.headers.get('Authorization');
  if (authHeader?.startsWith('Bearer ')) {
    return authHeader.slice(7);
  }

  // Then check cookies
  const token = request.cookies.get(COOKIE_NAME);
  return token?.value || null;
}

export async function getCurrentUser(): Promise<JWTPayload | null> {
  // First check Authorization header (for localStorage-based auth)
  const headersList = await headers();
  const authHeader = headersList.get('Authorization');

  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.slice(7);
    const payload = verifyToken(token);
    if (payload) return payload;
  }

  // Then check cookies
  const token = await getAuthTokenFromCookies();
  if (!token) return null;
  return verifyToken(token);
}

export function getUserFromRequest(request: NextRequest): JWTPayload | null {
  const token = getAuthTokenFromRequest(request);
  if (!token) return null;
  return verifyToken(token);
}
