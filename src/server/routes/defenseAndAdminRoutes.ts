import { Router } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { and, desc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../db/index.ts';
import {
  advisorAssignments,
  advisors,
  auditLogs,
  defenseRooms,
  defenses,
  departments,
  evaluations,
  examinerAssignments,
  examiners,
  notifications,
  plagiarismChecks,
  projects,
  projectTeams,
  proposals,
  students,
  systemSettings,
  users,
} from '../../db/schema.ts';
import {
  type AuthenticatedRequest,
  requireAuth,
  requireRole,
} from '../middleware/auth.ts';
import {
  getPolicyMap,
  getProjectTeamStudentUserIds,
  notifyUsers,
  recordAuditLog,
} from '../services/auditAndNotify.ts';
import { canAccessProject, getAccessibleProjectIds } from '../services/projectAccess.ts';
import {
  calculateAdvisorWorkload,
  computeWeightedEvaluationScore,
  sanitizeDefenseForRole,
  validateDefenseSchedule,
} from '../../utils/domainRules.ts';

export const defenseAndAdminRoutes = Router();

// ======================== DASHBOARD SUMMARY ========================
defenseAndAdminRoutes.get('/dashboard/summary', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const u = req.authUser!;
    const accessibleIds = await getAccessibleProjectIds(u);

    const allStudents = await db.select().from(students);
    const allTeams = await db.select().from(projectTeams);
    const allProjects = await db.select().from(projects);
    const allProposals = await db.select().from(proposals);
    const allDefenses = await db.select().from(defenses);
    const allEvaluations = await db.select().from(evaluations);
    const unreadNotifications = await db
      .select()
      .from(notifications)
      .where(and(eq(notifications.userId, u.id), eq(notifications.isRead, false)));

    const scopedProjects =
      accessibleIds === null
        ? allProjects
        : allProjects.filter((p) => accessibleIds.includes(p.id));

    const scopedProjectIds = new Set(scopedProjects.map((p) => p.id));
    const scopedProposals = allProposals.filter((pr) => scopedProjectIds.has(pr.projectId));
    const scopedDefenses = allDefenses.filter((d) => scopedProjectIds.has(d.projectId));
    const scopedEvals = allEvaluations.filter((e) => scopedProjectIds.has(e.projectId));

    const statusCounts: Record<string, number> = {};
    for (const p of scopedProjects) {
      statusCounts[p.status] = (statusCounts[p.status] ?? 0) + 1;
    }

    return res.json({
      role: u.role,
      unreadNotificationCount: unreadNotifications.length,
      stats: {
        totalStudents: allStudents.length,
        totalTeams: allTeams.length,
        activeProjects: scopedProjects.filter((p) => !['COMPLETED', 'ARCHIVED'].includes(p.status)).length,
        totalProjects: scopedProjects.length,
        approvedProposals: scopedProposals.filter((p) => p.status === 'APPROVED').length,
        rejectedProposals: scopedProposals.filter((p) => p.status === 'REJECTED').length,
        pendingProposals: scopedProposals.filter((p) => ['SUBMITTED', 'UNDER_REVIEW'].includes(p.status)).length,
        underSupervision: scopedProjects.filter((p) =>
          ['ADVISOR_ASSIGNED', 'IN_PROGRESS', 'REVISION_REQUIRED', 'PLAGIARISM_CHECK', 'AWAITING_DEFENSE_QUALIFICATION'].includes(p.status)
        ).length,
        qualifiedForDefense: scopedProjects.filter((p) => p.defenseQualificationStatus === 'QUALIFIED').length,
        notQualified: scopedProjects.filter((p) => p.defenseQualificationStatus === 'NOT_QUALIFIED').length,
        scheduledDefenses: scopedDefenses.filter((d) => d.status === 'SCHEDULED').length,
        completedDefenses: scopedDefenses.filter((d) => d.status === 'COMPLETED').length,
        evaluationsSubmitted: scopedEvals.length,
      },
      statusBreakdown: Object.entries(statusCounts).map(([status, count]) => ({ status, count })),
    });
  } catch (error) {
    console.error('Dashboard summary failed:', error);
    return res.status(500).json({ error: 'Unable to load dashboard statistics.' });
  }
});

// ======================== EXAMINERS (BR-06 CONFIDENTIAL) ========================
defenseAndAdminRoutes.get(
  '/examiners',
  requireAuth,
  requireRole('DEPARTMENT_HEAD', 'EXAMINER'),
  async (_req, res) => {
    try {
      const rows = await db
        .select({
          id: examiners.id,
          userId: examiners.userId,
          staffNumber: examiners.staffNumber,
          affiliation: examiners.affiliation,
          specialization: examiners.specialization,
          isExternal: examiners.isExternal,
          fullName: users.fullName,
          email: users.email,
        })
        .from(examiners)
        .innerJoin(users, eq(examiners.userId, users.id));

      const assignments = await db
        .select({
          id: examinerAssignments.id,
          projectId: examinerAssignments.projectId,
          examinerId: examinerAssignments.examinerId,
          defenseId: examinerAssignments.defenseId,
          assignedAt: examinerAssignments.assignedAt,
          projectCode: projects.projectCode,
          projectTitle: projects.title,
          projectStatus: projects.status,
        })
        .from(examinerAssignments)
        .innerJoin(projects, eq(examinerAssignments.projectId, projects.id))
        .where(eq(examinerAssignments.isActive, true));

      return res.json({
        examiners: rows.map((e) => ({
          ...e,
          assignedProjects: assignments.filter((a) => a.examinerId === e.id),
        })),
        assignments,
      });
    } catch (error) {
      console.error('Examiners query failed:', error);
      return res.status(500).json({ error: 'Unable to load examiners.' });
    }
  }
);

const createExaminerSchema = z.object({
  fullName: z.string().min(2).max(100),
  email: z.string().email(),
  staffNumber: z.string().min(3).max(30),
  affiliation: z.string().min(3).max(140),
  specialization: z.string().min(3).max(140),
  isExternal: z.boolean().default(false),
});

defenseAndAdminRoutes.post(
  '/examiners',
  requireAuth,
  requireRole('DEPARTMENT_HEAD'),
  async (req: AuthenticatedRequest, res) => {
    const parsed = createExaminerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid examiner input.' });
    }
    try {
      const email = parsed.data.email.trim().toLowerCase();
      const exists = await db.select().from(users).where(eq(users.email, email)).limit(1);
      if (exists.length > 0) {
        return res.status(409).json({ error: 'A user with this email already exists.' });
      }
      const passwordHash = await bcrypt.hash('MeridianExam2026!', 10);
      const [u] = await db
        .insert(users)
        .values({
          uid: `local-${crypto.randomUUID()}`,
          email,
          passwordHash,
          fullName: parsed.data.fullName.trim(),
          role: 'EXAMINER',
          officeLocation: parsed.data.affiliation.trim(),
        })
        .returning();

      const [ex] = await db
        .insert(examiners)
        .values({
          userId: u.id,
          staffNumber: parsed.data.staffNumber.trim().toUpperCase(),
          affiliation: parsed.data.affiliation.trim(),
          specialization: parsed.data.specialization.trim(),
          isExternal: parsed.data.isExternal,
        })
        .returning();

      await recordAuditLog({
        actor: req.authUser,
        action: 'EXAMINER_REGISTERED',
        entityType: 'examiner',
        entityId: ex.id,
        newValue: `${u.fullName} (${ex.staffNumber})`,
      });

      return res.status(201).json({ examiner: { ...ex, fullName: u.fullName, email: u.email } });
    } catch (error) {
      console.error('Examiner creation failed:', error);
      return res.status(500).json({ error: 'Unable to create examiner.' });
    }
  }
);

const assignExaminerSchema = z.object({
  projectId: z.number().int().positive(),
  examinerId: z.number().int().positive(),
});

defenseAndAdminRoutes.post(
  '/examiners/assign',
  requireAuth,
  requireRole('DEPARTMENT_HEAD'),
  async (req: AuthenticatedRequest, res) => {
    const parsed = assignExaminerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Valid projectId and examinerId are required.' });
    }
    try {
      const proj = await db
        .select()
        .from(projects)
        .where(eq(projects.id, parsed.data.projectId))
        .limit(1);
      if (proj.length === 0) {
        return res.status(404).json({ error: 'Project not found.' });
      }
      if (proj[0].defenseQualificationStatus !== 'QUALIFIED') {
        return res.status(400).json({
          error: 'BR-08 violation: Only qualified projects may be assigned an examiner.',
        });
      }

      const ex = await db
        .select({ id: examiners.id, userId: examiners.userId, fullName: users.fullName })
        .from(examiners)
        .innerJoin(users, eq(examiners.userId, users.id))
        .where(eq(examiners.id, parsed.data.examinerId))
        .limit(1);
      if (ex.length === 0) {
        return res.status(404).json({ error: 'Examiner not found.' });
      }

      // Prevent duplicate active assignment of the same examiner to the same project
      const dup = await db
        .select()
        .from(examinerAssignments)
        .where(
          and(
            eq(examinerAssignments.projectId, parsed.data.projectId),
            eq(examinerAssignments.examinerId, parsed.data.examinerId),
            eq(examinerAssignments.isActive, true)
          )
        );
      if (dup.length > 0) {
        return res.status(409).json({ error: 'This examiner is already assigned to the selected project.' });
      }

      const [created] = await db
        .insert(examinerAssignments)
        .values({
          projectId: parsed.data.projectId,
          examinerId: parsed.data.examinerId,
          assignedByUserId: req.authUser!.id,
          isActive: true,
        })
        .returning();

      // Notify ONLY the examiner (never students — BR-06!)
      await notifyUsers({
        userIds: [ex[0].userId],
        title: 'Confidential Examination Assignment',
        message: `You have been assigned to examine ${proj[0].projectCode} ("${proj[0].title}").`,
        category: 'EXAMINER_ASSIGNED',
        relatedEntityType: 'project',
        relatedEntityId: parsed.data.projectId,
      });

      await recordAuditLog({
        actor: req.authUser,
        action: 'EXAMINER_ASSIGNED',
        entityType: 'project',
        entityId: parsed.data.projectId,
        newValue: `Examiner #${ex[0].id} assigned (confidential per BR-06)`,
      });

      return res.status(201).json({ assignment: created });
    } catch (error) {
      console.error('Examiner assignment failed:', error);
      return res.status(500).json({ error: 'Unable to assign examiner.' });
    }
  }
);

// ======================== DEFENSE ROOMS ========================
defenseAndAdminRoutes.get('/rooms', requireAuth, async (_req, res) => {
  try {
    const rooms = await db.select().from(defenseRooms);
    return res.json({ rooms });
  } catch (error) {
    console.error('Rooms query failed:', error);
    return res.status(500).json({ error: 'Unable to load defense rooms.' });
  }
});

const createRoomSchema = z.object({
  roomCode: z.string().min(2).max(20),
  building: z.string().min(2).max(100),
  capacity: z.number().int().min(4).max(300),
  equipment: z.string().min(2).max(200),
});

defenseAndAdminRoutes.post(
  '/rooms',
  requireAuth,
  requireRole('DEPARTMENT_HEAD'),
  async (req: AuthenticatedRequest, res) => {
    const parsed = createRoomSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid room input.' });
    }
    try {
      const [room] = await db
        .insert(defenseRooms)
        .values({
          roomCode: parsed.data.roomCode.trim().toUpperCase(),
          building: parsed.data.building.trim(),
          capacity: parsed.data.capacity,
          equipment: parsed.data.equipment.trim(),
          isActive: true,
        })
        .returning();
      return res.status(201).json({ room });
    } catch (error) {
      console.error('Room creation failed:', error);
      return res.status(500).json({ error: 'Unable to create defense room (code may already exist).' });
    }
  }
);

// ======================== DEFENSES (BR-06, BR-08, BR-10, SEC 18) ========================
defenseAndAdminRoutes.get('/defenses', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const u = req.authUser!;
    const accessibleIds = await getAccessibleProjectIds(u);
    const policy = await getPolicyMap();
    const revealAfterDefense = policy.reveal_examiner_after_defense === 'true';

    const allDefenses = await db
      .select({
        id: defenses.id,
        projectId: defenses.projectId,
        defenseDate: defenses.defenseDate,
        startTime: defenses.startTime,
        endTime: defenses.endTime,
        mode: defenses.mode,
        roomId: defenses.roomId,
        onlineMeetingLink: defenses.onlineMeetingLink,
        status: defenses.status,
        notes: defenses.notes,
        projectCode: projects.projectCode,
        projectTitle: projects.title,
        teamId: projects.teamId,
      })
      .from(defenses)
      .innerJoin(projects, eq(defenses.projectId, projects.id))
      .orderBy(desc(defenses.defenseDate));

    const rooms = await db.select().from(defenseRooms);
    const roomMap = new Map(rooms.map((r) => [r.id, r]));

    const teams = await db.select().from(projectTeams);
    const teamMap = new Map(teams.map((t) => [t.id, t]));

    const examinerRows = await db
      .select({
        projectId: examinerAssignments.projectId,
        examinerId: examiners.id,
        fullName: users.fullName,
        email: users.email,
        affiliation: examiners.affiliation,
      })
      .from(examinerAssignments)
      .innerJoin(examiners, eq(examinerAssignments.examinerId, examiners.id))
      .innerJoin(users, eq(examiners.userId, users.id))
      .where(eq(examinerAssignments.isActive, true));

    const examinersByProject = new Map<number, typeof examinerRows>();
    for (const row of examinerRows) {
      const list = examinersByProject.get(row.projectId) ?? [];
      list.push(row);
      examinersByProject.set(row.projectId, list);
    }

    const scoped =
      accessibleIds === null
        ? allDefenses
        : allDefenses.filter((d) => accessibleIds.includes(d.projectId));

    const dto = scoped.map((d) => {
      const room = d.roomId ? roomMap.get(d.roomId) : null;
      const team = teamMap.get(d.teamId);
      const raw = {
        id: d.id,
        projectId: d.projectId,
        projectCode: d.projectCode,
        projectTitle: d.projectTitle,
        teamName: team?.name ?? 'Unknown Team',
        teamCode: team?.teamCode ?? '—',
        defenseDate: d.defenseDate,
        startTime: d.startTime,
        endTime: d.endTime,
        mode: d.mode as 'IN_PERSON' | 'ONLINE',
        roomId: d.roomId,
        roomCode: room?.roomCode ?? null,
        building: room?.building ?? null,
        onlineMeetingLink: d.onlineMeetingLink,
        status: d.status,
        notes: d.notes,
        examiners: (examinersByProject.get(d.projectId) ?? []).map((e) => ({
          examinerId: e.examinerId,
          fullName: e.fullName,
          email: e.email,
          affiliation: e.affiliation,
        })),
      };
      // BR-06: Server-side DTO sanitization strips examiner identity for STUDENT role
      const sanitized = sanitizeDefenseForRole(raw, u.role, revealAfterDefense);
      return {
        ...raw,
        examiners: sanitized.examiners,
        examinerVisibilityNotice: sanitized.examinerVisibilityNotice ?? null,
      };
    });

    return res.json({ defenses: dto });
  } catch (error) {
    console.error('Defenses query failed:', error);
    return res.status(500).json({ error: 'Unable to load defense schedule.' });
  }
});

const scheduleDefenseSchema = z.object({
  projectId: z.number().int().positive(),
  defenseDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format.'),
  startTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Use HH:mm format.'),
  endTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Use HH:mm format.'),
  mode: z.enum(['IN_PERSON', 'ONLINE']),
  roomId: z.number().int().positive().optional().nullable(),
  onlineMeetingLink: z.string().max(300).optional().nullable(),
  examinerId: z.number().int().positive().optional().nullable(),
  notes: z.string().max(800).optional().nullable(),
});

defenseAndAdminRoutes.post(
  '/defenses',
  requireAuth,
  requireRole('DEPARTMENT_HEAD'),
  async (req: AuthenticatedRequest, res) => {
    const parsed = scheduleDefenseSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid defense schedule.' });
    }
    try {
      const projRows = await db
        .select()
        .from(projects)
        .where(eq(projects.id, parsed.data.projectId))
        .limit(1);
      if (projRows.length === 0) {
        return res.status(404).json({ error: 'Project not found.' });
      }
      const proj = projRows[0];

      // Gather existing examiner assignments for this project + optional newly picked examinerId
      const projExaminers = await db
        .select({ examinerId: examinerAssignments.examinerId })
        .from(examinerAssignments)
        .where(
          and(
            eq(examinerAssignments.projectId, parsed.data.projectId),
            eq(examinerAssignments.isActive, true)
          )
        );
      const candidateExaminerIds = [
        ...new Set([
          ...projExaminers.map((e) => e.examinerId),
          ...(parsed.data.examinerId ? [parsed.data.examinerId] : []),
        ]),
      ];

      // Load all existing defenses + their examiner IDs for conflict detection (Section 18)
      const allDefenses = await db.select().from(defenses);
      const allExAssigns = await db
        .select()
        .from(examinerAssignments)
        .where(eq(examinerAssignments.isActive, true));

      const existingSlots = allDefenses.map((d) => ({
        id: d.id,
        projectId: d.projectId,
        defenseDate: d.defenseDate,
        startTime: d.startTime,
        endTime: d.endTime,
        mode: d.mode as 'IN_PERSON' | 'ONLINE',
        roomId: d.roomId,
        onlineMeetingLink: d.onlineMeetingLink,
        status: d.status,
        examinerIds: allExAssigns
          .filter((ea) => ea.projectId === d.projectId)
          .map((ea) => ea.examinerId),
      }));

      const check = validateDefenseSchedule(
        {
          projectId: parsed.data.projectId,
          defenseDate: parsed.data.defenseDate,
          startTime: parsed.data.startTime,
          endTime: parsed.data.endTime,
          mode: parsed.data.mode,
          roomId: parsed.data.mode === 'IN_PERSON' ? parsed.data.roomId ?? null : null,
          onlineMeetingLink:
            parsed.data.mode === 'ONLINE' ? parsed.data.onlineMeetingLink ?? null : null,
          examinerIds: candidateExaminerIds,
        },
        existingSlots,
        proj.defenseQualificationStatus
      );

      if (!check.valid) {
        return res.status(409).json({
          error: check.conflicts[0],
          conflicts: check.conflicts,
        });
      }

      const [created] = await db
        .insert(defenses)
        .values({
          projectId: parsed.data.projectId,
          defenseDate: parsed.data.defenseDate,
          startTime: parsed.data.startTime,
          endTime: parsed.data.endTime,
          mode: parsed.data.mode,
          roomId: parsed.data.mode === 'IN_PERSON' ? parsed.data.roomId ?? null : null,
          onlineMeetingLink:
            parsed.data.mode === 'ONLINE' ? parsed.data.onlineMeetingLink?.trim() ?? null : null,
          status: 'SCHEDULED',
          scheduledByUserId: req.authUser!.id,
          notes: parsed.data.notes ?? null,
        })
        .returning();

      // If an examinerId was selected during scheduling and not already assigned, create assignment
      if (
        parsed.data.examinerId &&
        !projExaminers.some((e) => e.examinerId === parsed.data.examinerId)
      ) {
        await db.insert(examinerAssignments).values({
          projectId: parsed.data.projectId,
          defenseId: created.id,
          examinerId: parsed.data.examinerId,
          assignedByUserId: req.authUser!.id,
          isActive: true,
        });
      }

      await db
        .update(projects)
        .set({ status: 'DEFENSE_SCHEDULED', updatedAt: new Date() })
        .where(eq(projects.id, parsed.data.projectId));

      const studentUserIds = await getProjectTeamStudentUserIds(parsed.data.projectId);
      const locationSummary =
        parsed.data.mode === 'IN_PERSON'
          ? `In-Person (Room #${parsed.data.roomId})`
          : `Online (${parsed.data.onlineMeetingLink})`;

      await notifyUsers({
        userIds: studentUserIds,
        title: 'Defense Scheduled',
        message: `Your defense for ${proj.projectCode} is scheduled on ${parsed.data.defenseDate} from ${parsed.data.startTime} to ${parsed.data.endTime} — ${locationSummary}.`,
        category: 'DEFENSE_SCHEDULED',
        relatedEntityType: 'defense',
        relatedEntityId: created.id,
      });

      await recordAuditLog({
        actor: req.authUser,
        action: 'DEFENSE_SCHEDULED',
        entityType: 'defense',
        entityId: created.id,
        newValue: `${parsed.data.defenseDate} ${parsed.data.startTime}–${parsed.data.endTime} (${parsed.data.mode})`,
      });

      return res.status(201).json({ defense: created });
    } catch (error) {
      console.error('Defense scheduling failed:', error);
      return res.status(500).json({ error: 'Unable to schedule defense.' });
    }
  }
);

defenseAndAdminRoutes.put(
  '/defenses/:id/status',
  requireAuth,
  requireRole('DEPARTMENT_HEAD'),
  async (req: AuthenticatedRequest, res) => {
    const defenseId = Number(req.params.id);
    const status = String(req.body.status || '');
    if (!Number.isInteger(defenseId) || !['SCHEDULED', 'COMPLETED', 'RESCHEDULED', 'CANCELLED'].includes(status)) {
      return res.status(400).json({ error: 'Invalid defense status.' });
    }
    try {
      const [updated] = await db
        .update(defenses)
        .set({ status })
        .where(eq(defenses.id, defenseId))
        .returning();
      if (!updated) return res.status(404).json({ error: 'Defense not found.' });

      if (status === 'COMPLETED') {
        await db
          .update(projects)
          .set({ status: 'DEFENSE_COMPLETED', updatedAt: new Date() })
          .where(eq(projects.id, updated.projectId));
      }

      await recordAuditLog({
        actor: req.authUser,
        action: 'DEFENSE_STATUS_UPDATED',
        entityType: 'defense',
        entityId: defenseId,
        newValue: status,
      });

      return res.json({ defense: updated });
    } catch (error) {
      console.error('Defense status update failed:', error);
      return res.status(500).json({ error: 'Unable to update defense status.' });
    }
  }
);

// ======================== EVALUATIONS ========================
defenseAndAdminRoutes.get('/evaluations', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const u = req.authUser!;
    const accessibleIds = await getAccessibleProjectIds(u);
    const policy = await getPolicyMap();
    const revealAfterDefense = policy.reveal_examiner_after_defense === 'true';

    const rows = await db
      .select({
        id: evaluations.id,
        projectId: evaluations.projectId,
        defenseId: evaluations.defenseId,
        evaluatorRole: evaluations.evaluatorRole,
        technicalScore: evaluations.technicalScore,
        documentationScore: evaluations.documentationScore,
        presentationScore: evaluations.presentationScore,
        totalScore: evaluations.totalScore,
        recommendation: evaluations.recommendation,
        comments: evaluations.comments,
        submittedAt: evaluations.submittedAt,
        evaluatorName: users.fullName,
        projectCode: projects.projectCode,
        projectTitle: projects.title,
        projectStatus: projects.status,
      })
      .from(evaluations)
      .innerJoin(users, eq(evaluations.evaluatorUserId, users.id))
      .innerJoin(projects, eq(evaluations.projectId, projects.id))
      .orderBy(desc(evaluations.submittedAt));

    const scoped =
      accessibleIds === null ? rows : rows.filter((r) => accessibleIds.includes(r.projectId));

    // BR-06: Mask examiner evaluator identity from students
    const sanitized = scoped.map((r) => {
      if (
        u.role === 'STUDENT' &&
        r.evaluatorRole === 'EXAMINER' &&
        !(revealAfterDefense && ['DEFENSE_COMPLETED', 'COMPLETED', 'ARCHIVED'].includes(r.projectStatus))
      ) {
        return { ...r, evaluatorName: 'Defense Panel Examiner (Confidential)' };
      }
      return r;
    });

    return res.json({ evaluations: sanitized });
  } catch (error) {
    console.error('Evaluations query failed:', error);
    return res.status(500).json({ error: 'Unable to load evaluations.' });
  }
});

const createEvaluationSchema = z.object({
  projectId: z.number().int().positive(),
  defenseId: z.number().int().positive().optional().nullable(),
  technicalScore: z.number().min(0).max(100),
  documentationScore: z.number().min(0).max(100),
  presentationScore: z.number().min(0).max(100),
  recommendation: z.enum([
    'PASS',
    'PASS_WITH_MINOR_REVISIONS',
    'PASS_WITH_MAJOR_REVISIONS',
    'FAIL',
  ]),
  comments: z.string().min(10, 'Please enter at least 10 characters of evaluation feedback.').max(2000),
});

defenseAndAdminRoutes.post(
  '/evaluations',
  requireAuth,
  requireRole('ADVISOR', 'EXAMINER', 'DEPARTMENT_HEAD'),
  async (req: AuthenticatedRequest, res) => {
    const parsed = createEvaluationSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid evaluation.' });
    }
    try {
      const allowed = await canAccessProject(req.authUser!, parsed.data.projectId);
      if (!allowed) {
        return res.status(403).json({ error: 'Not authorized to evaluate this project.' });
      }

      const policy = await getPolicyMap();
      let weights = { technical: 0.45, documentation: 0.3, presentation: 0.25 };
      try {
        if (policy.evaluation_weights_json) {
          weights = JSON.parse(policy.evaluation_weights_json);
        }
      } catch {
        // Fallback to default weights
      }

      const { totalScore, letterGrade } = computeWeightedEvaluationScore(
        parsed.data.technicalScore,
        parsed.data.documentationScore,
        parsed.data.presentationScore,
        weights
      );

      const [created] = await db
        .insert(evaluations)
        .values({
          projectId: parsed.data.projectId,
          defenseId: parsed.data.defenseId ?? null,
          evaluatorUserId: req.authUser!.id,
          evaluatorRole: req.authUser!.role,
          technicalScore: parsed.data.technicalScore,
          documentationScore: parsed.data.documentationScore,
          presentationScore: parsed.data.presentationScore,
          totalScore,
          recommendation: parsed.data.recommendation,
          comments: parsed.data.comments.trim(),
        })
        .returning();

      // When an examiner or department head submits a defense evaluation, update project final result
      if (req.authUser!.role === 'EXAMINER' || req.authUser!.role === 'DEPARTMENT_HEAD') {
        const nextStatus =
          parsed.data.recommendation === 'FAIL' ? 'REVISION_REQUIRED' : 'DEFENSE_COMPLETED';
        await db
          .update(projects)
          .set({
            finalScore: totalScore,
            finalGrade: letterGrade,
            status: nextStatus,
            updatedAt: new Date(),
          })
          .where(eq(projects.id, parsed.data.projectId));

        if (parsed.data.defenseId) {
          await db
            .update(defenses)
            .set({ status: 'COMPLETED' })
            .where(eq(defenses.id, parsed.data.defenseId));
        }
      }

      const studentUserIds = await getProjectTeamStudentUserIds(parsed.data.projectId);
      await notifyUsers({
        userIds: studentUserIds,
        title: 'Project Evaluation Submitted',
        message: `A ${req.authUser!.role.toLowerCase()} evaluation has been recorded (Score: ${totalScore}/100, Recommendation: ${parsed.data.recommendation.replace(/_/g, ' ')}).`,
        category: 'EVALUATION_SUBMITTED',
        relatedEntityType: 'project',
        relatedEntityId: parsed.data.projectId,
      });

      await recordAuditLog({
        actor: req.authUser,
        action: 'EVALUATION_SUBMITTED',
        entityType: 'project',
        entityId: parsed.data.projectId,
        newValue: `${totalScore}/100 (${letterGrade}) — ${parsed.data.recommendation}`,
      });

      return res.status(201).json({ evaluation: created, letterGrade });
    } catch (error) {
      console.error('Evaluation submission failed:', error);
      return res.status(500).json({ error: 'Unable to submit evaluation.' });
    }
  }
);

// ======================== NOTIFICATIONS ========================
defenseAndAdminRoutes.get('/notifications', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const rows = await db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, req.authUser!.id))
      .orderBy(desc(notifications.createdAt))
      .limit(60);
    return res.json({ notifications: rows });
  } catch (error) {
    console.error('Notifications query failed:', error);
    return res.status(500).json({ error: 'Unable to load notifications.' });
  }
});

defenseAndAdminRoutes.put('/notifications/:id/read', requireAuth, async (req: AuthenticatedRequest, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid ID.' });
  try {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(and(eq(notifications.id, id), eq(notifications.userId, req.authUser!.id)));
    return res.json({ ok: true });
  } catch (error) {
    console.error('Notification mark read failed:', error);
    return res.status(500).json({ error: 'Unable to update notification.' });
  }
});

defenseAndAdminRoutes.put('/notifications/read-all', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(eq(notifications.userId, req.authUser!.id));
    return res.json({ ok: true });
  } catch (error) {
    console.error('Mark all notifications failed:', error);
    return res.status(500).json({ error: 'Unable to update notifications.' });
  }
});

// ======================== REPORTS (9 TYPES + FILTERS) ========================
defenseAndAdminRoutes.get(
  '/reports',
  requireAuth,
  requireRole('DEPARTMENT_HEAD'),
  async (req, res) => {
    try {
      const reportType = String(req.query.type || 'PROJECT_PROGRESS');
      const academicYear = String(req.query.academicYear || '');
      const departmentId = req.query.departmentId ? Number(req.query.departmentId) : null;
      const projectStatus = String(req.query.projectStatus || '');
      const defenseStatus = String(req.query.defenseStatus || '');

      const allDepts = await db.select().from(departments);
      const deptMap = new Map(allDepts.map((d) => [d.id, d.name]));

      if (reportType === 'STUDENT_REPORT') {
        const rows = await db
          .select({
            studentNumber: students.studentNumber,
            fullName: users.fullName,
            email: users.email,
            program: students.program,
            academicYear: students.academicYear,
            gpa: students.gpa,
            departmentId: users.departmentId,
          })
          .from(students)
          .innerJoin(users, eq(students.userId, users.id));

        const filtered = rows
          .filter((r) => (!academicYear || r.academicYear === academicYear) && (!departmentId || r.departmentId === departmentId))
          .map((r) => ({
            StudentID: r.studentNumber,
            Name: r.fullName,
            Email: r.email,
            Department: r.departmentId ? deptMap.get(r.departmentId) : '—',
            Program: r.program,
            AcademicYear: r.academicYear,
            GPA: r.gpa.toFixed(2),
          }));
        return res.json({ reportType, rows: filtered });
      }

      if (reportType === 'ADVISOR_WORKLOAD') {
        const policy = await getPolicyMap();
        const advRows = await db
          .select({
            id: advisors.id,
            staffNumber: advisors.staffNumber,
            fullName: users.fullName,
            academicRank: advisors.academicRank,
            teachingCreditHours: advisors.teachingCreditHours,
            maxTeamCapacity: advisors.maxTeamCapacity,
            departmentId: users.departmentId,
          })
          .from(advisors)
          .innerJoin(users, eq(advisors.userId, users.id));

        const assigns = await db
          .select()
          .from(advisorAssignments)
          .where(eq(advisorAssignments.isActive, true));

        const filtered = advRows
          .filter((a) => !departmentId || a.departmentId === departmentId)
          .map((a) => {
            const count = assigns.filter((x) => x.advisorId === a.id).length;
            const w = calculateAdvisorWorkload(a.teachingCreditHours, count, a.maxTeamCapacity, {
              creditHoursPerSupervisedTeam: Number(policy.workload_credit_hours_per_team || 1.5),
              maxCombinedCreditHours: Number(policy.workload_max_combined_credits || 15),
            });
            return {
              StaffNumber: a.staffNumber,
              Advisor: a.fullName,
              Department: a.departmentId ? deptMap.get(a.departmentId) : '—',
              Rank: a.academicRank,
              SupervisedTeams: count,
              MaxCapacity: a.maxTeamCapacity,
              TeachingCredits: a.teachingCreditHours,
              TotalCredits: w.totalCreditHours,
              Status: w.isOverloaded ? 'Overloaded' : 'Nominal',
            };
          });
        return res.json({ reportType, rows: filtered });
      }

      if (reportType === 'PLAGIARISM_REPORT') {
        const rows = await db
          .select({
            projectCode: projects.projectCode,
            projectTitle: projects.title,
            departmentId: projects.departmentId,
            academicYear: projects.academicYear,
            documentLabel: plagiarismChecks.documentLabel,
            checkDate: plagiarismChecks.checkDate,
            similarityPercent: plagiarismChecks.similarityPercent,
            status: plagiarismChecks.status,
            reportReference: plagiarismChecks.reportReference,
          })
          .from(plagiarismChecks)
          .innerJoin(projects, eq(plagiarismChecks.projectId, projects.id));

        const filtered = rows
          .filter((r) => (!academicYear || r.academicYear === academicYear) && (!departmentId || r.departmentId === departmentId))
          .map((r) => ({
            ProjectCode: r.projectCode,
            Project: r.projectTitle,
            Document: r.documentLabel,
            CheckDate: r.checkDate,
            SimilarityPct: `${r.similarityPercent}%`,
            Status: r.status,
            Reference: r.reportReference,
          }));
        return res.json({ reportType, rows: filtered });
      }

      if (reportType === 'DEFENSE_SCHEDULE') {
        const rows = await db
          .select({
            projectCode: projects.projectCode,
            projectTitle: projects.title,
            departmentId: projects.departmentId,
            academicYear: projects.academicYear,
            defenseDate: defenses.defenseDate,
            startTime: defenses.startTime,
            endTime: defenses.endTime,
            mode: defenses.mode,
            roomId: defenses.roomId,
            onlineMeetingLink: defenses.onlineMeetingLink,
            status: defenses.status,
          })
          .from(defenses)
          .innerJoin(projects, eq(defenses.projectId, projects.id));

        const rooms = await db.select().from(defenseRooms);
        const roomMap = new Map(rooms.map((rm) => [rm.id, `${rm.roomCode} (${rm.building})`]));

        const filtered = rows
          .filter(
            (r) =>
              (!academicYear || r.academicYear === academicYear) &&
              (!departmentId || r.departmentId === departmentId) &&
              (!defenseStatus || r.status === defenseStatus)
          )
          .map((r) => ({
            ProjectCode: r.projectCode,
            Project: r.projectTitle,
            Date: r.defenseDate,
            Time: `${r.startTime}–${r.endTime}`,
            Mode: r.mode,
            VenueOrLink: r.mode === 'IN_PERSON' ? (r.roomId ? roomMap.get(r.roomId) : 'TBA') : r.onlineMeetingLink || 'Online',
            Status: r.status,
          }));
        return res.json({ reportType, rows: filtered });
      }

      if (reportType === 'PROPOSAL_STATUS') {
        const rows = await db
          .select({
            projectCode: projects.projectCode,
            academicYear: projects.academicYear,
            departmentId: projects.departmentId,
            versionNumber: proposals.versionNumber,
            title: proposals.title,
            status: proposals.status,
            submittedAt: proposals.submittedAt,
          })
          .from(proposals)
          .innerJoin(projects, eq(proposals.projectId, projects.id));

        const filtered = rows
          .filter((r) => (!academicYear || r.academicYear === academicYear) && (!departmentId || r.departmentId === departmentId))
          .map((r) => ({
            ProjectCode: r.projectCode,
            Version: `v${r.versionNumber}`,
            ProposedTitle: r.title,
            Department: deptMap.get(r.departmentId) ?? '—',
            Status: r.status,
            SubmittedDate: r.submittedAt.toISOString().slice(0, 10),
          }));
        return res.json({ reportType, rows: filtered });
      }

      // Default covers PROJECT_TEAM, PROJECT_PROGRESS, DEFENSE_RESULTS, PROJECT_COMPLETION
      const projRows = await db
        .select({
          projectCode: projects.projectCode,
          title: projects.title,
          academicYear: projects.academicYear,
          departmentId: projects.departmentId,
          status: projects.status,
          progressPercentage: projects.progressPercentage,
          qualification: projects.defenseQualificationStatus,
          finalScore: projects.finalScore,
          finalGrade: projects.finalGrade,
          teamCode: projectTeams.teamCode,
          teamName: projectTeams.name,
        })
        .from(projects)
        .innerJoin(projectTeams, eq(projects.teamId, projectTeams.id));

      const filtered = projRows
        .filter(
          (r) =>
            (!academicYear || r.academicYear === academicYear) &&
            (!departmentId || r.departmentId === departmentId) &&
            (!projectStatus || r.status === projectStatus)
        )
        .map((r) => ({
          ProjectCode: r.projectCode,
          Team: `${r.teamCode} (${r.teamName})`,
          ProjectTitle: r.title,
          Department: deptMap.get(r.departmentId) ?? '—',
          Status: r.status,
          Progress: `${r.progressPercentage}%`,
          DefenseQualification: r.qualification,
          FinalResult: r.finalScore != null ? `${r.finalScore} (${r.finalGrade})` : 'Pending',
        }));

      return res.json({ reportType, rows: filtered });
    } catch (error) {
      console.error('Report generation failed:', error);
      return res.status(500).json({ error: 'Unable to generate report.' });
    }
  }
);

// ======================== AUDIT LOGS & CONFIGURABLE SETTINGS ========================
defenseAndAdminRoutes.get(
  '/audit-logs',
  requireAuth,
  requireRole('DEPARTMENT_HEAD'),
  async (_req, res) => {
    try {
      const logs = await db
        .select()
        .from(auditLogs)
        .orderBy(desc(auditLogs.createdAt))
        .limit(100);
      return res.json({ auditLogs: logs });
    } catch (error) {
      console.error('Audit logs query failed:', error);
      return res.status(500).json({ error: 'Unable to load audit logs.' });
    }
  }
);

defenseAndAdminRoutes.get('/settings', requireAuth, async (_req, res) => {
  try {
    const rows = await db.select().from(systemSettings);
    return res.json({ settings: rows });
  } catch (error) {
    console.error('Settings query failed:', error);
    return res.status(500).json({ error: 'Unable to load system settings.' });
  }
});

const updateSettingSchema = z.object({
  settingValue: z.string().min(1).max(400),
});

defenseAndAdminRoutes.put(
  '/settings/:key',
  requireAuth,
  requireRole('DEPARTMENT_HEAD'),
  async (req: AuthenticatedRequest, res) => {
    const parsed = updateSettingSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Setting value cannot be empty.' });
    }
    try {
      const existing = await db
        .select()
        .from(systemSettings)
        .where(eq(systemSettings.settingKey, req.params.key))
        .limit(1);
      if (existing.length === 0) {
        return res.status(404).json({ error: 'Setting key not found.' });
      }
      const [updated] = await db
        .update(systemSettings)
        .set({
          settingValue: parsed.data.settingValue.trim(),
          updatedAt: new Date(),
        })
        .where(eq(systemSettings.settingKey, req.params.key))
        .returning();

      await recordAuditLog({
        actor: req.authUser,
        action: 'POLICY_SETTING_UPDATED',
        entityType: 'system_setting',
        entityId: req.params.key,
        previousValue: existing[0].settingValue,
        newValue: parsed.data.settingValue.trim(),
      });

      return res.json({ setting: updated });
    } catch (error) {
      console.error('Setting update failed:', error);
      return res.status(500).json({ error: 'Unable to update policy setting.' });
    }
  }
);
