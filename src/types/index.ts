import type { ProjectStatus, UserRole } from '../utils/domainRules';

export interface AuthUser {
  id: number;
  uid: string;
  email: string;
  fullName: string;
  role: UserRole;
  departmentId: number | null;
  departmentName?: string | null;
  phone: string | null;
  officeLocation: string | null;
  studentId?: number | null;
  advisorId?: number | null;
  examinerId?: number | null;
  roleDetails?: Record<string, unknown>;
}

export interface Department {
  id: number;
  code: string;
  name: string;
  faculty: string;
}

export interface StudentRecord {
  id: number;
  userId: number;
  studentNumber: string;
  academicYear: string;
  program: string;
  gpa: number;
  fullName: string;
  email: string;
  departmentId: number | null;
  departmentName: string;
  departmentCode: string;
  teamId: number | null;
  teamCode: string | null;
  teamName: string | null;
  roleInTeam: string | null;
}

export interface TeamMemberDTO {
  studentId: number;
  studentNumber: string;
  fullName: string;
  email: string;
  roleInTeam: string;
  program?: string;
  gpa?: number;
}

export interface TeamDTO {
  id: number;
  teamCode: string;
  name: string;
  academicYear: string;
  departmentId: number;
  departmentName: string;
  departmentCode: string;
  status: string;
  memberCount: number;
  members: TeamMemberDTO[];
  project: {
    id: number;
    projectCode: string;
    title: string;
    status: ProjectStatus;
    progressPercentage: number;
  } | null;
}

export interface ProjectDTO {
  id: number;
  projectCode: string;
  teamId: number;
  teamCode: string;
  teamName: string;
  departmentId: number;
  departmentName: string;
  departmentCode: string;
  academicYear: string;
  title: string;
  abstract: string;
  domain: string;
  status: ProjectStatus;
  progressPercentage: number;
  defenseQualificationStatus: 'PENDING' | 'QUALIFIED' | 'NOT_QUALIFIED';
  defenseQualificationNotes: string | null;
  finalScore: number | null;
  finalGrade: string | null;
  advisor: {
    advisorId: number;
    staffNumber: string;
    academicRank: string;
    specialization: string;
    fullName: string;
    email: string;
    officeLocation: string | null;
  } | null;
  members: TeamMemberDTO[];
}

export interface ProposalDTO {
  id: number;
  projectId: number;
  projectCode: string;
  teamName: string;
  teamCode: string;
  versionNumber: number;
  title: string;
  problemStatement: string;
  objectives: string;
  methodology: string;
  status: 'SUBMITTED' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED';
  reviewComments: string | null;
  submittedByName: string;
  submittedAt: string;
  reviewedAt: string | null;
}

export interface AdvisorWorkloadDTO {
  id: number;
  userId: number;
  staffNumber: string;
  academicRank: string;
  specialization: string;
  teachingCreditHours: number;
  maxTeamCapacity: number;
  fullName: string;
  email: string;
  officeLocation: string | null;
  departmentName: string;
  departmentCode: string;
  activeTeamCount: number;
  assignedProjects: Array<{
    projectId: number;
    projectCode: string;
    projectTitle: string;
    projectStatus: string;
    teamName: string;
  }>;
  workload: {
    teachingCreditHours: number;
    supervisionCreditHours: number;
    totalCreditHours: number;
    utilizationPercent: number;
    isOverloaded: boolean;
    remainingTeamSlots: number;
  };
}

export interface DocumentDTO {
  id: number;
  projectId: number;
  projectCode: string;
  projectTitle: string;
  title: string;
  category: string;
  currentVersion: number;
  reviewStatus: string;
  createdAt: string;
  versions: Array<{
    id: number;
    versionNumber: number;
    originalFilename: string;
    mimeType: string;
    fileSizeBytes: number;
    notes: string | null;
    uploadedAt: string;
    uploadedByName: string;
  }>;
}

export interface FeedbackDTO {
  id: number;
  projectId: number;
  projectCode: string;
  projectTitle: string;
  documentId: number | null;
  authorName: string;
  authorRole: string;
  category: string;
  content: string;
  actionRequired: boolean;
  createdAt: string;
}

export interface MeetingDTO {
  id: number;
  projectId: number;
  projectCode: string;
  projectTitle: string;
  advisorName: string;
  meetingDate: string;
  startTime: string;
  durationMinutes: number;
  locationOrLink: string;
  attendees: string;
  notes: string;
  followUpActions: string;
  status: string;
}

export interface ProgressDTO {
  id: number;
  projectId: number;
  projectCode: string;
  projectTitle: string;
  milestoneTitle: string;
  completionPercent: number;
  summary: string;
  blockers: string | null;
  recordedByName: string;
  recordedAt: string;
}

export interface PlagiarismCheckDTO {
  id: number;
  projectId: number;
  projectCode: string;
  projectTitle: string;
  documentLabel: string;
  checkDate: string;
  similarityPercent: number;
  status: 'PASSED' | 'REVIEW_REQUIRED' | 'FAILED' | 'PENDING';
  reportReference: string;
  providerName: string;
  checkedByName: string;
  visibleToStudents: boolean;
  notes: string | null;
}

export interface ExaminerDTO {
  id: number;
  userId: number;
  staffNumber: string;
  affiliation: string;
  specialization: string;
  isExternal: boolean;
  fullName: string;
  email: string;
  assignedProjects: Array<{
    id: number;
    projectId: number;
    projectCode: string;
    projectTitle: string;
    projectStatus: string;
  }>;
}

export interface DefenseRoomDTO {
  id: number;
  roomCode: string;
  building: string;
  capacity: number;
  equipment: string;
  isActive: boolean;
}

export interface DefenseDTO {
  id: number;
  projectId: number;
  projectCode: string;
  projectTitle: string;
  teamName: string;
  teamCode: string;
  defenseDate: string;
  startTime: string;
  endTime: string;
  mode: 'IN_PERSON' | 'ONLINE';
  roomId: number | null;
  roomCode: string | null;
  building: string | null;
  onlineMeetingLink: string | null;
  status: string;
  notes: string | null;
  examiners: Array<{
    examinerId: number;
    fullName: string;
    email?: string;
    affiliation?: string;
  }>;
  examinerVisibilityNotice: string | null;
}

export interface EvaluationDTO {
  id: number;
  projectId: number;
  projectCode: string;
  projectTitle: string;
  defenseId: number | null;
  evaluatorName: string;
  evaluatorRole: string;
  technicalScore: number;
  documentationScore: number;
  presentationScore: number;
  totalScore: number;
  recommendation: string;
  comments: string;
  submittedAt: string;
}

export interface NotificationDTO {
  id: number;
  title: string;
  message: string;
  category: string;
  isRead: boolean;
  createdAt: string;
}

export interface AuditLogDTO {
  id: number;
  actorName: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  previousValue: string | null;
  newValue: string | null;
  createdAt: string;
}

export interface SystemSettingDTO {
  id: number;
  settingKey: string;
  label: string;
  settingValue: string;
  category: string;
  requiresStakeholderClarification: boolean;
  notes: string;
  updatedAt: string;
}
