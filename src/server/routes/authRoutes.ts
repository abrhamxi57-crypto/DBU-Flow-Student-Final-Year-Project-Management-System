import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { count, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../db/index.ts';
import {
  advisors,
  departments,
  examiners,
  projects,
  projectTeams,
  students,
  users,
} from '../../db/schema.ts';
import {
  type AuthenticatedRequest,
  type AuthUserContext,
  requireAuth,
  resolveAuthUserFromRequest,
  SESSION_COOKIE_NAME,
  signAppJwt,
} from '../middleware/auth.ts';
import { recordAuditLog } from '../services/auditAndNotify.ts';
import type { UserRole } from '../../utils/domainRules.ts';

export const authRoutes = Router();

async function buildRichUserProfile(u: AuthUserContext) {
  let deptName: string | null = null;
  if (u.departmentId) {
    const d = await db
      .select({ name: departments.name, code: departments.code })
      .from(departments)
      .where(eq(departments.id, u.departmentId))
      .limit(1);
    deptName = d[0] ? `${d[0].name} (${d[0].code})` : null;
  }

  let roleDetails: Record<string, unknown> = {};
  if (u.role === 'STUDENT' && u.studentId) {
    const s = await db.select().from(students).where(eq(students.id, u.studentId)).limit(1);
    if (s[0]) roleDetails = s[0];
  } else if (u.role === 'ADVISOR' && u.advisorId) {
    const a = await db.select().from(advisors).where(eq(advisors.id, u.advisorId)).limit(1);
    if (a[0]) roleDetails = a[0];
  } else if (u.role === 'EXAMINER' && u.examinerId) {
    const e = await db.select().from(examiners).where(eq(examiners.id, u.examinerId)).limit(1);
    if (e[0]) roleDetails = e[0];
  }

  return {
    ...u,
    departmentName: deptName,
    roleDetails,
  };
}

// Public aggregate statistics for Landing & About pages (zero PII)
authRoutes.get('/public/overview', async (_req, res) => {
  try {
    const [deptCount] = await db.select({ value: count() }).from(departments);
    const [teamCount] = await db.select({ value: count() }).from(projectTeams);
    const [projectCount] = await db.select({ value: count() }).from(projects);
    const [advisorCount] = await db.select({ value: count() }).from(advisors);

    return res.json({
      institution: 'Meridian University',
      faculty: 'School of Engineering & Computing',
      academicYear: '2026-2027',
      metrics: {
        departments: Number(deptCount?.value ?? 0),
        activeTeams: Number(teamCount?.value ?? 0),
        capstoneProjects: Number(projectCount?.value ?? 0),
        facultyAdvisors: Number(advisorCount?.value ?? 0),
      },
    });
  } catch (error) {
    console.error('Public overview query failed:', error);
    return res.status(500).json({ error: 'Unable to load institutional overview.' });
  }
});

const loginSchema = z.object({
  email: z.string().email('Please provide a valid university email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
});

// Email/password login backed by bcrypt password hashing + JWT + HttpOnly session cookie
authRoutes.post('/auth/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid credentials.' });
  }

  try {
    const email = parsed.data.email.trim().toLowerCase();
    const userRows = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (userRows.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const user = userRows[0];
    if (!user.isActive) {
      return res.status(403).json({ error: 'This account is currently inactive.' });
    }
    if (!user.passwordHash) {
      return res.status(401).json({
        error: 'This account uses Google Sign-In. Please continue with Google.',
      });
    }

    const passwordValid = await bcrypt.compare(parsed.data.password, user.passwordHash);
    if (!passwordValid) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = signAppJwt({
      userId: user.id,
      uid: user.uid,
      role: user.role as UserRole,
      email: user.email,
    });

    const isSecure =
      req.secure || req.headers['x-forwarded-proto'] === 'https' || process.env.NODE_ENV === 'production';

    res.cookie(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      secure: isSecure,
      sameSite: isSecure ? 'none' : 'lax',
      path: '/',
      maxAge: 12 * 60 * 60 * 1000,
    });

    await recordAuditLog({
      actor: { id: user.id, fullName: user.fullName, role: user.role as UserRole },
      action: 'USER_LOGIN',
      entityType: 'user',
      entityId: user.id,
      newValue: 'Authenticated via JWT',
    });

    return res.json({
      token,
      user: {
        id: user.id,
        uid: user.uid,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        departmentId: user.departmentId,
        phone: user.phone,
        officeLocation: user.officeLocation,
      },
    });
  } catch (error) {
    console.error('Login failed:', error);
    return res.status(500).json({ error: 'Authentication service unavailable.' });
  }
});

authRoutes.post('/auth/logout', (req, res) => {
  const isSecure =
    req.secure || req.headers['x-forwarded-proto'] === 'https' || process.env.NODE_ENV === 'production';
  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    secure: isSecure,
    sameSite: isSecure ? 'none' : 'lax',
    path: '/',
  });
  return res.json({ ok: true });
});

// Silent session check on initial page load (always returns 200 to prevent unauthenticated console 401s)
authRoutes.get('/auth/session', async (req, res) => {
  try {
    const authUser = await resolveAuthUserFromRequest(req);
    if (!authUser) {
      return res.json({ authenticated: false, user: null });
    }
    const profile = await buildRichUserProfile(authUser);
    return res.json({ authenticated: true, user: profile });
  } catch (error) {
    console.error('Session check failed:', error);
    return res.json({ authenticated: false, user: null });
  }
});

// Authenticated user profile + role metadata (works with both Firebase ID Token and JWT)
authRoutes.get('/auth/me', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const profile = await buildRichUserProfile(req.authUser!);
    return res.json({ user: profile });
  } catch (error) {
    console.error('Profile fetch failed:', error);
    return res.status(500).json({ error: 'Unable to fetch user profile.' });
  }
});

const updateProfileSchema = z.object({
  phone: z.string().max(40).optional().nullable(),
  officeLocation: z.string().max(120).optional().nullable(),
});

authRoutes.put('/auth/profile', requireAuth, async (req: AuthenticatedRequest, res) => {
  const parsed = updateProfileSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid profile fields.' });
  }
  try {
    const u = req.authUser!;
    const updated = await db
      .update(users)
      .set({
        phone: parsed.data.phone ?? null,
        officeLocation: parsed.data.officeLocation ?? null,
      })
      .where(eq(users.id, u.id))
      .returning();

    return res.json({
      user: {
        ...u,
        phone: updated[0]?.phone ?? null,
        officeLocation: updated[0]?.officeLocation ?? null,
      },
    });
  } catch (error) {
    console.error('Profile update failed:', error);
    return res.status(500).json({ error: 'Unable to update profile.' });
  }
});
