import { SignJWT, jwtVerify } from 'jose';

export interface AdminSessionPayload {
  sub: string; // User ID
  username: string;
  email: string;
  fullName: string;
  role: 'super_admin' | 'editor';
  tokenVersion: number;
  mustChangePassword: number;
  csrfToken: string;
  iat?: number;
  exp?: number;
}

// Universal Edge-safe secret evaluation
const DEFAULT_FALLBACK_SECRET = 'nexilanka-enterprise-cms-production-secure-hmac-sha256-secret-2026-key';
const RAW_SECRET = process.env.ADMIN_JWT_SECRET || DEFAULT_FALLBACK_SECRET;
const JWT_SECRET = new TextEncoder().encode(RAW_SECRET);

const SESSION_COOKIE_NAME = 'nexilanka_admin_session';
export const CSRF_COOKIE_NAME = 'nexilanka_admin_csrf';
const SESSION_DURATION_HOURS = 8;

/**
 * Universal Edge-safe cryptographic random token generator (runs in Edge & Node runtimes)
 */
export function generateCsrfToken(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Creates an encrypted/signed JWT session token lasting 8 hours.
 */
export async function createSessionToken(
  user: {
    id: number;
    username: string;
    email: string;
    fullName: string;
    role: 'super_admin' | 'editor';
    tokenVersion?: number;
    mustChangePassword?: number;
  },
  csrfToken: string = generateCsrfToken()
): Promise<{ token: string; csrfToken: string; expiresAt: Date }> {
  const expiresAt = new Date(Date.now() + SESSION_DURATION_HOURS * 60 * 60 * 1000);
  const tokenVersion = user.tokenVersion ?? 1;
  const mustChangePassword = user.mustChangePassword ?? 0;

  const token = await new SignJWT({
    sub: String(user.id),
    username: user.username,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    tokenVersion,
    mustChangePassword,
    csrfToken,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DURATION_HOURS}h`)
    .sign(JWT_SECRET);

  return { token, csrfToken, expiresAt };
}

/**
 * Verifies a JWT token and returns the decoded payload.
 */
export async function verifySessionToken(token: string): Promise<AdminSessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET, {
      algorithms: ['HS256'],
    });

    return {
      sub: payload.sub as string,
      username: payload.username as string,
      email: payload.email as string,
      fullName: payload.fullName as string,
      role: payload.role as 'super_admin' | 'editor',
      tokenVersion: (payload.tokenVersion as number) ?? 1,
      mustChangePassword: (payload.mustChangePassword as number) ?? 0,
      csrfToken: payload.csrfToken as string,
      iat: payload.iat,
      exp: payload.exp,
    };
  } catch {
    return null;
  }
}

export { SESSION_COOKIE_NAME };
