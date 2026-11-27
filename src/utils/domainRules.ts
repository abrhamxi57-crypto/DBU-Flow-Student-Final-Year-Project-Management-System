// Pure domain business rules (decoupled from UI and DB for deterministic unit testing)

export type UserRole = 'STUDENT' | 'ADVISOR' | 'DEPARTMENT_HEAD' | 'EXAMINER';

export type ProjectStatus =
  | 'TEAM_FORMATION'
  | 'PROPOSAL_SUBMITTED'
  | 'PROPOSAL_UNDER_REVIEW'
  | 'PROPOSAL_APPROVED'
  | 'PROPOSAL_REJECTED'
  | 'ADVISOR_ASSIGNED'
  | 'IN_PROGRESS'
  | 'REVISION_REQUIRED'
  | 'PLAGIARISM_CHECK'
  | 'AWAITING_DEFENSE_QUALIFICATION'
  | 'QUALIFIED_FOR_DEFENSE'
  | 'NOT_QUALIFIED'
  | 'DEFENSE_SCHEDULED'
  | 'DEFENSE_COMPLETED'
  | 'COMPLETED'
  | 'ARCHIVED';

export const ALL_PROJECT_STATUSES: ProjectStatus[] = [
  'TEAM_FORMATION',
  'PROPOSAL_SUBMITTED',
  'PROPOSAL_UNDER_REVIEW',
  'PROPOSAL_APPROVED',
  'PROPOSAL_REJECTED',
  'ADVISOR_ASSIGNED',
  'IN_PROGRESS',
  'REVISION_REQUIRED',
  'PLAGIARISM_CHECK',
  'AWAITING_DEFENSE_QUALIFICATION',
  'QUALIFIED_FOR_DEFENSE',
  'NOT_QUALIFIED',
  'DEFENSE_SCHEDULED',
  'DEFENSE_COMPLETED',
  'COMPLETED',
  'ARCHIVED',
];

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  TEAM_FORMATION: 'Team Formation',
  PROPOSAL_SUBMITTED: 'Proposal Submitted',
  PROPOSAL_UNDER_REVIEW: 'Proposal Under Review',
  PROPOSAL_APPROVED: 'Proposal Approved',
  PROPOSAL_REJECTED: 'Proposal Rejected',
  ADVISOR_ASSIGNED: 'Advisor Assigned',
  IN_PROGRESS: 'In Progress',
  REVISION_REQUIRED: 'Revision Required',
  PLAGIARISM_CHECK: 'Plagiarism Check',
  AWAITING_DEFENSE_QUALIFICATION: 'Awaiting Qualification',
  QUALIFIED_FOR_DEFENSE: 'Qualified for Defense',
  NOT_QUALIFIED: 'Not Qualified',
  DEFENSE_SCHEDULED: 'Defense Scheduled',
  DEFENSE_COMPLETED: 'Defense Completed',
  COMPLETED: 'Completed',
  ARCHIVED: 'Archived',
};

// Allowed workflow transitions (Section 8)
export const ALLOWED_STATUS_TRANSITIONS: Record<ProjectStatus, ProjectStatus[]> = {
  TEAM_FORMATION: ['PROPOSAL_SUBMITTED'],
  PROPOSAL_SUBMITTED: ['PROPOSAL_UNDER_REVIEW', 'PROPOSAL_APPROVED', 'PROPOSAL_REJECTED'],
  PROPOSAL_UNDER_REVIEW: ['PROPOSAL_APPROVED', 'PROPOSAL_REJECTED'],
  PROPOSAL_REJECTED: ['PROPOSAL_SUBMITTED'],
  PROPOSAL_APPROVED: ['ADVISOR_ASSIGNED'],
  ADVISOR_ASSIGNED: ['IN_PROGRESS'],
  IN_PROGRESS: ['REVISION_REQUIRED', 'PLAGIARISM_CHECK', 'AWAITING_DEFENSE_QUALIFICATION'],
  REVISION_REQUIRED: ['IN_PROGRESS', 'PLAGIARISM_CHECK', 'AWAITING_DEFENSE_QUALIFICATION'],
  PLAGIARISM_CHECK: ['REVISION_REQUIRED', 'AWAITING_DEFENSE_QUALIFICATION', 'IN_PROGRESS'],
  AWAITING_DEFENSE_QUALIFICATION: ['QUALIFIED_FOR_DEFENSE', 'NOT_QUALIFIED'],
  NOT_QUALIFIED: ['REVISION_REQUIRED', 'IN_PROGRESS', 'AWAITING_DEFENSE_QUALIFICATION'],
  QUALIFIED_FOR_DEFENSE: ['DEFENSE_SCHEDULED'],
  DEFENSE_SCHEDULED: ['DEFENSE_COMPLETED', 'QUALIFIED_FOR_DEFENSE'],
  DEFENSE_COMPLETED: ['COMPLETED', 'REVISION_REQUIRED'],
  COMPLETED: ['ARCHIVED'],
  ARCHIVED: [],
};

export function validateStatusTransition(
  current: ProjectStatus,
  next: ProjectStatus
): { valid: boolean; reason?: string } {
  if (current === next) {
    return { valid: true };
  }
  const allowed = ALLOWED_STATUS_TRANSITIONS[current] ?? [];
  if (!allowed.includes(next)) {
    return {
      valid: false,
      reason: `Invalid project status transition from ${current} to ${next}.`,
    };
  }
  return { valid: true };
}

// BR-01: Team Size (strictly 3–4 undergraduate students)
export function validateTeamSize(studentIds: number[]): { valid: boolean; reason?: string } {
  const uniqueIds = new Set(studentIds);
  if (uniqueIds.size !== studentIds.length) {
    return { valid: false, reason: 'Duplicate students cannot be added to the same team.' };
  }
  if (uniqueIds.size < 3 || uniqueIds.size > 4) {
    return {
      valid: false,
      reason: `BR-01 violation: Every final-year project team must contain 3 to 4 students (received ${uniqueIds.size}).`,
    };
  }
  return { valid: true };
}

// BR-04: Configurable Advisor Workload Calculation
// TODO — Requires stakeholder clarification: exact credit-hour equivalence per supervised team
export interface AdvisorWorkloadConfig {
  creditHoursPerSupervisedTeam: number;
  maxCombinedCreditHours: number;
}

export const DEFAULT_WORKLOAD_CONFIG: AdvisorWorkloadConfig = {
  creditHoursPerSupervisedTeam: 1.5,
  maxCombinedCreditHours: 15,
};

export function calculateAdvisorWorkload(
  teachingCreditHours: number,
  activeTeamCount: number,
  maxTeamCapacity: number,
  config: AdvisorWorkloadConfig = DEFAULT_WORKLOAD_CONFIG
) {
  const supervisionCreditHours = Number(
    (activeTeamCount * config.creditHoursPerSupervisedTeam).toFixed(2)
  );
  const totalCreditHours = Number((teachingCreditHours + supervisionCreditHours).toFixed(2));
  const utilizationPercent = Math.round(
    (totalCreditHours / Math.max(1, config.maxCombinedCreditHours)) * 100
  );
  const isOverloaded =
    activeTeamCount > maxTeamCapacity || totalCreditHours > config.maxCombinedCreditHours;
  const remainingTeamSlots = Math.max(0, maxTeamCapacity - activeTeamCount);

  return {
    teachingCreditHours,
    supervisionCreditHours,
    totalCreditHours,
    utilizationPercent,
    isOverloaded,
    remainingTeamSlots,
  };
}

// BR-05: Supervision Meetings (Monday–Friday, ~30 min configurable)
export function validateSupervisionMeeting(
  meetingDate: string,
  durationMinutes: number,
  strict30MinPolicy = false
): { valid: boolean; warning?: string; reason?: string } {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(meetingDate)) {
    return { valid: false, reason: 'Meeting date must be in YYYY-MM-DD format.' };
  }
  const [year, month, day] = meetingDate.split('-').map(Number);
  const utcDay = new Date(Date.UTC(year, month - 1, day)).getUTCDay(); // 0=Sun, 6=Sat
  if (utcDay === 0 || utcDay === 6) {
    return {
      valid: false,
      reason: 'BR-05 violation: Supervision meetings must be scheduled Monday through Friday.',
    };
  }
  if (!Number.isFinite(durationMinutes) || durationMinutes <= 0 || durationMinutes > 240) {
    return { valid: false, reason: 'Meeting duration must be between 1 and 240 minutes.' };
  }
  if (strict30MinPolicy && durationMinutes !== 30) {
    return {
      valid: false,
      reason: 'Department strict policy requires supervision meetings to be exactly 30 minutes.',
    };
  }
  if (durationMinutes !== 30) {
    return {
      valid: true,
      warning: 'Standard weekly supervision duration is 30 minutes (0.5 hours).',
    };
  }
  return { valid: true };
}

// BR-06: Examiner Anonymity Enforcement
export interface DefenseViewDTO {
  id: number;
  projectId: number;
  defenseDate: string;
  startTime: string;
  endTime: string;
  mode: 'IN_PERSON' | 'ONLINE';
  roomCode?: string | null;
  building?: string | null;
  onlineMeetingLink?: string | null;
  status: string;
  examiners?: Array<{
    examinerId: number;
    fullName: string;
    email?: string;
    affiliation?: string;
  }>;
  examinerVisibilityNotice?: string;
}

export function sanitizeDefenseForRole(
  defense: DefenseViewDTO,
  viewerRole: UserRole,
  revealExaminerAfterDefense = false
): DefenseViewDTO {
  if (viewerRole === 'STUDENT') {
    const canReveal = revealExaminerAfterDefense && defense.status === 'COMPLETED';
    if (!canReveal) {
      const { examiners: _hidden, ...rest } = defense;
      return {
        ...rest,
        examiners: [],
        examinerVisibilityNotice:
          'Examiner identity is confidential prior to defense per institutional policy (BR-06).',
      };
    }
  }
  return defense;
}

// Section 18 + BR-10: Defense Scheduling & Conflict Detection
export interface DefenseScheduleSlot {
  id?: number;
  projectId: number;
  defenseDate: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  mode: 'IN_PERSON' | 'ONLINE';
  roomId?: number | null;
  onlineMeetingLink?: string | null;
  examinerIds: number[];
  status?: string;
}

export function parseTimeToMinutes(hhmm: string): number {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(hhmm);
  if (!match) return -1;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function timeRangesOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string
): boolean {
  const sA = parseTimeToMinutes(startA);
  const eA = parseTimeToMinutes(endA);
  const sB = parseTimeToMinutes(startB);
  const eB = parseTimeToMinutes(endB);
  if (sA < 0 || eA < 0 || sB < 0 || eB < 0) return false;
  return sA < eB && sB < eA;
}

export function validateDefenseSchedule(
  candidate: DefenseScheduleSlot,
  existingSlots: DefenseScheduleSlot[],
  projectQualificationStatus: string
): { valid: boolean; conflicts: string[] } {
  const conflicts: string[] = [];

  if (projectQualificationStatus !== 'QUALIFIED') {
    conflicts.push(
      'BR-08 violation: Only projects qualified by their advisor may be scheduled for defense.'
    );
  }

  const startMin = parseTimeToMinutes(candidate.startTime);
  const endMin = parseTimeToMinutes(candidate.endTime);
  if (startMin < 0 || endMin < 0 || endMin <= startMin) {
    conflicts.push('Defense end time must be strictly after start time (HH:mm).');
  }

  if (candidate.mode === 'IN_PERSON' && !candidate.roomId) {
    conflicts.push('BR-10 violation: An in-person defense requires an allocated room.');
  }

  if (candidate.mode === 'ONLINE') {
    if (!candidate.onlineMeetingLink || !/^https?:\/\//i.test(candidate.onlineMeetingLink.trim())) {
      conflicts.push(
        'BR-10 violation: An online defense requires a valid https:// meeting URL.'
      );
    }
  }

  for (const existing of existingSlots) {
    if (existing.status === 'CANCELLED') continue;
    if (candidate.id && existing.id === candidate.id) continue;
    if (existing.defenseDate !== candidate.defenseDate) continue;

    if (
      !timeRangesOverlap(
        candidate.startTime,
        candidate.endTime,
        existing.startTime,
        existing.endTime
      )
    ) {
      continue;
    }

    // Room conflict
    if (
      candidate.mode === 'IN_PERSON' &&
      existing.mode === 'IN_PERSON' &&
      candidate.roomId &&
      existing.roomId === candidate.roomId
    ) {
      conflicts.push(
        `Room scheduling conflict: Room #${candidate.roomId} is already booked on ${existing.defenseDate} (${existing.startTime}–${existing.endTime}).`
      );
    }

    // Examiner conflict
    const sharedExaminers = candidate.examinerIds.filter((id) =>
      existing.examinerIds.includes(id)
    );
    if (sharedExaminers.length > 0) {
      conflicts.push(
        `Examiner scheduling conflict: Examiner #${sharedExaminers.join(', #')} is already assigned to another defense on ${existing.defenseDate} (${existing.startTime}–${existing.endTime}).`
      );
    }
  }

  return {
    valid: conflicts.length === 0,
    conflicts,
  };
}

// BR-09: Plagiarism Status Classification (configurable threshold; TODO stakeholder confirmation)
export function evaluatePlagiarismStatus(
  similarityPercent: number,
  maxAllowedPercent = 20
): 'PASSED' | 'REVIEW_REQUIRED' | 'FAILED' {
  if (similarityPercent <= maxAllowedPercent * 0.75) {
    return 'PASSED';
  }
  if (similarityPercent <= maxAllowedPercent) {
    return 'REVIEW_REQUIRED';
  }
  return 'FAILED';
}

// Section 11: Document Upload Validation
export const ALLOWED_DOCUMENT_EXTENSIONS = ['.pdf', '.doc', '.docx', '.ppt', '.pptx'];
export const MAX_DOCUMENT_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export function validateDocumentUpload(
  filename: string,
  sizeBytes: number
): { valid: boolean; reason?: string } {
  const lower = filename.trim().toLowerCase();
  const ext = lower.slice(lower.lastIndexOf('.'));
  if (!ALLOWED_DOCUMENT_EXTENSIONS.includes(ext)) {
    return {
      valid: false,
      reason: `Unsupported file type "${ext || 'unknown'}". Allowed formats: PDF, DOC, DOCX, PPT, PPTX.`,
    };
  }
  if (sizeBytes <= 0) {
    return { valid: false, reason: 'Uploaded file cannot be empty.' };
  }
  if (sizeBytes > MAX_DOCUMENT_SIZE_BYTES) {
    return {
      valid: false,
      reason: 'File exceeds the 10 MB maximum upload size limit.',
    };
  }
  return { valid: true };
}

// Configurable Evaluation Score Aggregation (TODO stakeholder confirmation on exact grading weights)
export function computeWeightedEvaluationScore(
  technicalScore: number,
  documentationScore: number,
  presentationScore: number,
  weights = { technical: 0.45, documentation: 0.3, presentation: 0.25 }
): { totalScore: number; letterGrade: string } {
  const total = Number(
    (
      technicalScore * weights.technical +
      documentationScore * weights.documentation +
      presentationScore * weights.presentation
    ).toFixed(2)
  );
  let letterGrade = 'F';
  if (total >= 90) letterGrade = 'A';
  else if (total >= 85) letterGrade = 'A-';
  else if (total >= 80) letterGrade = 'B+';
  else if (total >= 75) letterGrade = 'B';
  else if (total >= 70) letterGrade = 'B-';
  else if (total >= 65) letterGrade = 'C+';
  else if (total >= 60) letterGrade = 'C';
  else if (total >= 50) letterGrade = 'D';
  return { totalScore: total, letterGrade };
}
