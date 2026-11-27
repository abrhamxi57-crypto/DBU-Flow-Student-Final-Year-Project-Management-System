import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { getRoleHomePath, useAuth } from '../context/AuthContext';
import type { UserRole } from '../utils/domainRules';
import { PublicLayout } from '../layouts/PublicLayout';
import { PortalLayout } from '../layouts/PortalLayout';

// Public Pages
import { LandingPage } from '../pages/public/LandingPage';
import { AboutPage } from '../pages/public/AboutPage';
import { LoginPage } from '../pages/public/LoginPage';

// Shared Workspaces
import { NotificationsPage } from '../pages/shared/NotificationsPage';
import { ProfilePage } from '../pages/shared/ProfilePage';
import { DocumentsWorkspace } from '../pages/shared/DocumentsWorkspace';
import { FeedbackWorkspace } from '../pages/shared/FeedbackWorkspace';
import { MeetingsWorkspace } from '../pages/shared/MeetingsWorkspace';
import { PlagiarismWorkspace } from '../pages/shared/PlagiarismWorkspace';
import { ProgressWorkspace } from '../pages/shared/ProgressWorkspace';
import { EvaluationsWorkspace } from '../pages/shared/EvaluationsWorkspace';

// Student Pages
import { StudentDashboard } from '../pages/student/StudentDashboard';
import {
  StudentAdvisorPage,
  StudentDefensePage,
  StudentProjectPage,
  StudentProposalPage,
  StudentTeamPage,
} from '../pages/student/StudentTeamProjectPages';

// Advisor Pages
import { AdvisorDashboard } from '../pages/advisor/AdvisorDashboard';
import {
  AdvisorQualificationPage,
  AdvisorTeamsPage,
  ProposalReviewWorkspace,
} from '../pages/advisor/AdvisorWorkflowPages';

// Admin / Department Head Pages
import { AdminDashboard } from '../pages/admin/AdminDashboard';
import {
  AdminProjectsPage,
  AdminStudentsPage,
  AdminTeamsPage,
} from '../pages/admin/AdminPeopleTeamsPages';
import {
  AdminAdvisorAssignmentsPage,
  AdminAdvisorsWorkloadPage,
  AdminExaminersPage,
} from '../pages/admin/AdminAdvisorsExaminersPages';
import { AdminDefensesPage, AdminRoomsPage } from '../pages/admin/AdminDefenseRoomsPages';
import {
  AdminAuditLogsPage,
  AdminReportsPage,
  AdminSettingsPage,
} from '../pages/admin/AdminReportsSettingsPages';

// Examiner Pages
import { ExaminerDashboard } from '../pages/examiner/ExaminerDashboard';
import {
  ExaminerDefensesPage,
  ExaminerProjectsPage,
} from '../pages/examiner/ExaminerWorkflowPages';

function RoleGuard({
  allowedRole,
  children,
}: {
  allowedRole: UserRole;
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-600">
        Verifying university session...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== allowedRole) {
    return <Navigate to={getRoleHomePath(user.role)} replace />;
  }

  return <>{children}</>;
}

export function AppRoutes() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/login" element={<LoginPage />} />
      </Route>

      {/* Student Protected Routes (/student/**) */}
      <Route
        path="/student"
        element={
          <RoleGuard allowedRole="STUDENT">
            <PortalLayout />
          </RoleGuard>
        }
      >
        <Route index element={<Navigate to="/student/dashboard" replace />} />
        <Route path="dashboard" element={<StudentDashboard />} />
        <Route path="team" element={<StudentTeamPage />} />
        <Route path="project" element={<StudentProjectPage />} />
        <Route path="proposal" element={<StudentProposalPage />} />
        <Route path="advisor" element={<StudentAdvisorPage />} />
        <Route path="progress" element={<ProgressWorkspace />} />
        <Route path="documents" element={<DocumentsWorkspace />} />
        <Route path="feedback" element={<FeedbackWorkspace />} />
        <Route path="meetings" element={<MeetingsWorkspace />} />
        <Route path="plagiarism" element={<PlagiarismWorkspace />} />
        <Route path="defense" element={<StudentDefensePage />} />
        <Route path="evaluation" element={<EvaluationsWorkspace title="Evaluation & Final Result" />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="profile" element={<ProfilePage />} />
      </Route>

      {/* Advisor Protected Routes (/advisor/**) */}
      <Route
        path="/advisor"
        element={
          <RoleGuard allowedRole="ADVISOR">
            <PortalLayout />
          </RoleGuard>
        }
      >
        <Route index element={<Navigate to="/advisor/dashboard" replace />} />
        <Route path="dashboard" element={<AdvisorDashboard />} />
        <Route path="teams" element={<AdvisorTeamsPage />} />
        <Route path="proposals" element={<ProposalReviewWorkspace title="Proposal Review" />} />
        <Route path="documents" element={<DocumentsWorkspace />} />
        <Route path="feedback" element={<FeedbackWorkspace />} />
        <Route path="meetings" element={<MeetingsWorkspace />} />
        <Route path="progress" element={<ProgressWorkspace />} />
        <Route path="plagiarism" element={<PlagiarismWorkspace />} />
        <Route path="qualification" element={<AdvisorQualificationPage />} />
        <Route path="evaluation" element={<EvaluationsWorkspace title="Advisor Evaluations" />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="profile" element={<ProfilePage />} />
      </Route>

      {/* Department Head / Coordinator Protected Routes (/admin/**) */}
      <Route
        path="/admin"
        element={
          <RoleGuard allowedRole="DEPARTMENT_HEAD">
            <PortalLayout />
          </RoleGuard>
        }
      >
        <Route index element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="dashboard" element={<AdminDashboard />} />
        <Route path="students" element={<AdminStudentsPage />} />
        <Route path="teams" element={<AdminTeamsPage />} />
        <Route path="projects" element={<AdminProjectsPage />} />
        <Route
          path="proposals"
          element={<ProposalReviewWorkspace title="Department Proposal Governance" />}
        />
        <Route path="advisors" element={<AdminAdvisorsWorkloadPage />} />
        <Route path="advisor-assignments" element={<AdminAdvisorAssignmentsPage />} />
        <Route path="progress" element={<ProgressWorkspace />} />
        <Route path="plagiarism" element={<PlagiarismWorkspace />} />
        <Route path="examiners" element={<AdminExaminersPage />} />
        <Route path="defenses" element={<AdminDefensesPage />} />
        <Route path="rooms" element={<AdminRoomsPage />} />
        <Route path="evaluations" element={<EvaluationsWorkspace title="Department Evaluations" />} />
        <Route path="reports" element={<AdminReportsPage />} />
        <Route path="audit-logs" element={<AdminAuditLogsPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="settings" element={<AdminSettingsPage />} />
      </Route>

      {/* Examiner Protected Routes (/examiner/**) */}
      <Route
        path="/examiner"
        element={
          <RoleGuard allowedRole="EXAMINER">
            <PortalLayout />
          </RoleGuard>
        }
      >
        <Route index element={<Navigate to="/examiner/dashboard" replace />} />
        <Route path="dashboard" element={<ExaminerDashboard />} />
        <Route path="projects" element={<ExaminerProjectsPage />} />
        <Route path="documents" element={<DocumentsWorkspace />} />
        <Route path="defenses" element={<ExaminerDefensesPage />} />
        <Route
          path="evaluate"
          element={<EvaluationsWorkspace defaultOpenForm={true} title="Submit Defense Evaluation" />}
        />
        <Route path="history" element={<EvaluationsWorkspace title="Evaluation History" />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="profile" element={<ProfilePage />} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
