import { eq, inArray } from 'drizzle-orm';
import { db } from '../../db/index.ts';
import {
  auditLogs,
  notifications,
  projects,
  students,
  systemSettings,
  teamMembers,
} from '../../db/schema.ts';
import type { AuthUserContext } from '../middleware/auth.ts';

export async function recordAuditLog(params: {
  actor?: Pick<AuthUserContext, 'id' | 'fullName' | 'role'> | null;
  action: string;
  entityType: string;
  entityId: string | number;
  previousValue?: string | null;
  newValue?: string | null;
}) {
  try {
    await db.insert(auditLogs).values({
      actorUserId: params.actor?.id ?? null,
      actorName: params.actor?.fullName ?? 'System',
      actorRole: params.actor?.role ?? 'SYSTEM',
      action: params.action,
      entityType: params.entityType,
      entityId: String(params.entityId),
      previousValue: params.previousValue ?? null,
      newValue: params.newValue ?? null,
    });
  } catch (error) {
    console.error('Failed to write audit log:', error);
  }
}

export async function notifyUsers(params: {
  userIds: number[];
  title: string;
  message: string;
  category: string;
  relatedEntityType?: string;
  relatedEntityId?: number;
}) {
  const uniqueIds = [...new Set(params.userIds.filter((id) => Number.isInteger(id) && id > 0))];
  if (uniqueIds.length === 0) return;

  try {
    await db.insert(notifications).values(
      uniqueIds.map((userId) => ({
        userId,
        title: params.title,
        message: params.message,
        category: params.category,
        relatedEntityType: params.relatedEntityType ?? null,
        relatedEntityId: params.relatedEntityId ?? null,
        isRead: false,
      }))
    );
  } catch (error) {
    console.error('Failed to insert notifications:', error);
  }
}

export async function getProjectTeamStudentUserIds(projectId: number): Promise<number[]> {
  try {
    const projectRows = await db
      .select({ teamId: projects.teamId })
      .from(projects)
      .where(eq(projects.id, projectId))
      .limit(1);

    if (projectRows.length === 0) return [];

    const memberRows = await db
      .select({ studentId: teamMembers.studentId })
      .from(teamMembers)
      .where(eq(teamMembers.teamId, projectRows[0].teamId));

    const studentIds = memberRows.map((m) => m.studentId);
    if (studentIds.length === 0) return [];

    const studentRows = await db
      .select({ userId: students.userId })
      .from(students)
      .where(inArray(students.id, studentIds));

    return studentRows.map((s) => s.userId);
  } catch (error) {
    console.error('Failed to load project student users:', error);
    return [];
  }
}

export async function getPolicyMap(): Promise<Record<string, string>> {
  try {
    const rows = await db.select().from(systemSettings);
    const map: Record<string, string> = {};
    for (const r of rows) {
      map[r.settingKey] = r.settingValue;
    }
    return map;
  } catch (error) {
    console.error('Failed to read policy settings:', error);
    return {};
  }
}
