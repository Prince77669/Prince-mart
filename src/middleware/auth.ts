import crypto from 'crypto';
import type { Request, Response, NextFunction } from 'express';
import { eq, sql } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { users } from '../db/schema.ts';

const SESSION_SECRET =
  process.env['SESSION_SECRET'] || crypto.randomBytes(32).toString('hex');

export interface AuthenticatedUser {
  id: number;
  uid: string;
  email: string;
  fullName: string;
  phone: string;
  role: 'customer' | 'admin';
}

export interface AuthRequest extends Request {
  authUser?: AuthenticatedUser;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

export function signSessionToken(payload: { uid: string; email: string }): string {
  const exp = Date.now() + 1000 * 60 * 60 * 24 * 7; // 7 days
  const body = Buffer.from(JSON.stringify({ ...payload, exp })).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(body)
    .digest('base64url');
  return `vm.${body}.${sig}`;
}

function verifySessionToken(token: string): { uid: string; email: string } | null {
  if (!token.startsWith('vm.')) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [, body, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(body)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as {
      uid: string;
      email: string;
      exp: number;
    };
    if (!parsed.uid || !parsed.exp || Date.now() > parsed.exp) return null;
    return { uid: parsed.uid, email: parsed.email };
  } catch {
    return null;
  }
}

async function shouldGrantInitialAdmin(email: string): Promise<boolean> {
  const configuredAdmin = (process.env['ADMIN_EMAIL'] || '').trim().toLowerCase();
  const normalizedEmail = email.trim().toLowerCase();
  if (configuredAdmin && normalizedEmail === configuredAdmin) {
    return true;
  }
  if (normalizedEmail === 'logicxpk@gmail.com') {
    return true;
  }
  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(users)
    .where(eq(users.role, 'admin'));
  return count === 0;
}

export async function getOrCreateDbUser(params: {
  uid: string;
  email: string;
  fullName?: string;
  phone?: string;
}): Promise<AuthenticatedUser> {
  const email = params.email.trim().toLowerCase();
  const existing = await db.select().from(users).where(eq(users.uid, params.uid)).limit(1);

  if (existing.length > 0) {
    const row = existing[0];
    const configuredAdmin = (process.env['ADMIN_EMAIL'] || '').trim().toLowerCase();
    const shouldBeAdmin =
      row.role === 'admin' ||
      (configuredAdmin && email === configuredAdmin) ||
      email === 'logicxpk@gmail.com';

    const nextRole = shouldBeAdmin ? 'admin' : row.role;
    if (nextRole !== row.role) {
      const [updated] = await db
        .update(users)
        .set({ role: nextRole })
        .where(eq(users.id, row.id))
        .returning();
      return {
        id: updated.id,
        uid: updated.uid,
        email: updated.email,
        fullName: updated.fullName,
        phone: updated.phone,
        role: updated.role === 'admin' ? 'admin' : 'customer',
      };
    }

    return {
      id: row.id,
      uid: row.uid,
      email: row.email,
      fullName: row.fullName,
      phone: row.phone,
      role: row.role === 'admin' ? 'admin' : 'customer',
    };
  }

  const grantAdmin = await shouldGrantInitialAdmin(email);
  const [inserted] = await db
    .insert(users)
    .values({
      uid: params.uid,
      email,
      fullName: params.fullName?.trim() || email.split('@')[0] || 'VeroMart User',
      phone: params.phone?.trim() || '',
      role: grantAdmin ? 'admin' : 'customer',
    })
    .onConflictDoUpdate({
      target: users.uid,
      set: {
        email,
      },
    })
    .returning();

  return {
    id: inserted.id,
    uid: inserted.uid,
    email: inserted.email,
    fullName: inserted.fullName,
    phone: inserted.phone,
    role: inserted.role === 'admin' ? 'admin' : 'customer',
  };
}

async function resolveBearerToken(token: string): Promise<AuthenticatedUser | null> {
  const customPayload = verifySessionToken(token);
  if (customPayload) {
    const rows = await db
      .select()
      .from(users)
      .where(eq(users.uid, customPayload.uid))
      .limit(1);
    if (rows.length === 0) return null;
    const u = rows[0];
    return {
      id: u.id,
      uid: u.uid,
      email: u.email,
      fullName: u.fullName,
      phone: u.phone,
      role: u.role === 'admin' ? 'admin' : 'customer',
    };
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    return await getOrCreateDbUser({
      uid: decoded.uid,
      email: decoded.email || `${decoded.uid}@firebase.user`,
      fullName: decoded.name || undefined,
    });
  } catch {
    return null;
  }
}

export const optionalAuth = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice('Bearer '.length).trim();
    if (token) {
      const resolved = await resolveBearerToken(token);
      if (resolved) {
        req.authUser = resolved;
      }
    }
  }
  next();
};

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const resolved = await resolveBearerToken(token);
  if (!resolved) {
    res.status(401).json({ error: 'Invalid or expired authentication token' });
    return;
  }
  req.authUser = resolved;
  next();
};

export const requireAdmin = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  await requireAuth(req, res, async () => {
    if (!req.authUser || req.authUser.role !== 'admin') {
      res.status(403).json({ error: 'Forbidden: Administrator privileges required' });
      return;
    }
    next();
  });
};
