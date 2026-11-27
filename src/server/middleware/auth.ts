import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { eq } from 'drizzle-orm';
import { adminAuth } from '../../lib/firebase-admin.ts';
import { db } from '../../db/index.ts';
import { advisors, examiners, students, users } from '../../db/schema.ts';
import { getOrCreateFirebaseUser } from '../../db/users.ts';
import type { UserRole } from '../../utils/domainRules.ts';

// Use configured JWT_SECRET from environment, or fall back to an ephemeral in-memory 256-bit secret.
const EPHEMERAL_JWT_SECRET = crypto.randomBytes(32).toString('hex');

function getJwtSecret(): string {
  const configured = process.env.JWT_SECRET?.trim();
  return configured && configured.length >= 16 ? configured : EPHEMERAL_JWT_SECRET;
}

export interface AuthUserContext {
  id: number;
  uid: string;
  email: string;
  fullName: string;
  role: UserRole;
  departmentId: number | null;
  phone: string | null;
  officeLocation: string | null;
  studentId?: number | null;
  advisorId?: number | null;
  examinerId?: number | null;
}

export interface AuthenticatedRequest extends Request {
  authUser?: AuthUserContext;
}

export function signAppJwt(payload: { userId: number; uid: string; role: UserRole; email: string }) {
  return jwt.sign(payload, getJwtSecret(), {
    expiresIn: '12h',
    issuer: 'meridian-capstone-api',
  });
}

async function hydrateAuthUser(userRow: typeof users.$inferSelect): Promise<AuthUserContext> {
  let studentId: number | null = null;
  let advisorId: number | null = null;
  let examinerId: number | null = null;

  if (userRow.role === 'STUDENT') {
    const s = await db
      .select({ id: students.id })
      .from(students)
      .where(eq(students.userId, userRow.id))
      .limit(1);
    studentId = s[0]?.id ?? null;
  } else if (userRow.role === 'ADVISOR') {
    const a = await db
      .select({ id: advisors.id })
      .from(advisors)
      .where(eq(advisors.userId, userRow.id))
      .limit(1);
    advisorId = a[0]?.id ?? null;
  } else if (userRow.role === 'EXAMINER') {
    const e = await db
      .select({ id: examiners.id })
      .from(examiners)
      .where(eq(examiners.userId, userRow.id))
      .limit(1);
    examinerId = e[0]?.id ?? null;
  }

  return {
    id: userRow.id,
    uid: userRow.uid,
    email: userRow.email,
    fullName: userRow.fullName,
    role: userRow.role as UserRole,
    departmentId: userRow.departmentId,
    phone: userRow.phone,
    officeLocation: userRow.officeLocation,
    studentId,
    advisorId,
    examinerId,
  };
}

export const SESSION_COOKIE_NAME = 'meridian_session';

function parseCookieValue(cookieHeader: string | undefined, name: string): string | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === name) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return null;
}

export async function resolveAuthUserFromRequest(
  req: Request
): Promise<AuthUserContext | null> {
  const authHeader = req.headers.authorization;
  const bearerToken =
    authHeader && authHeader.startsWith('Bearer ')
      ? authHeader.slice('Bearer '.length).trim()
      : null;
  const cookieToken = parseCookieValue(req.headers.cookie, SESSION_COOKIE_NAME);
  const token = bearerToken || cookieToken;

  if (!token) {
    return null;
  }

  // 1. Try verifying as our backend-issued university JWT
  try {
    const decoded = jwt.verify(token, getJwtSecret(), {
      issuer: 'meridian-capstone-api',
    }) as { userId: number; uid: string; role: UserRole; email: string };

    const rows = await db
      .select()
      .from(users)
      .where(eq(users.id, decoded.userId))
      .limit(1);

    if (rows.length > 0 && rows[0].isActive) {
      return await hydrateAuthUser(rows[0]);
    }
    return null;
  } catch {
    // Fall through to Firebase ID Token verification
  }

  // 2. Verify as a Firebase Auth ID token (Google Sign-In)
  try {
    const decodedFirebase = await adminAuth.verifyIdToken(token);
    if (!decodedFirebase.email) {
      return null;
    }
    const dbUser = await getOrCreateFirebaseUser(
      decodedFirebase.uid,
      decodedFirebase.email,
      decodedFirebase.name
    );
    if (!dbUser.isActive) {
      return null;
    }
    return await hydrateAuthUser(dbUser);
  } catch {
    return null;
  }
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  const resolved = await resolveAuthUserFromRequest(req);
  if (!resolved) {
    return res.status(401).json({ error: 'Authentication required. Invalid or missing session.' });
  }
  req.authUser = resolved;
  return next();
}

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.authUser) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (!allowedRoles.includes(req.authUser.role)) {
      return res.status(403).json({
        error: `Access denied. Required role: ${allowedRoles.join(' or ')}.`,
      });
    }
    return next();
  };
}
