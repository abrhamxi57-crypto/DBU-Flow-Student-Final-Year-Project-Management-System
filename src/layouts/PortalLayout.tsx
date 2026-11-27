import React, { useEffect, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  Award,
  Bell,
  BookOpen,
  Building2,
  Calendar,
  CheckSquare,
  ClipboardCheck,
  FileBarChart2,
  FileSearch,
  FileText,
  FolderKanban,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Scale,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  User,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../services/apiClient';
import type { UserRole } from '../utils/domainRules';

interface NavItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface NavGroup {
  heading: string;
  items: NavItem[];
}

const ROLE_NAV: Record<UserRole, NavGroup[]> = {
  STUDENT: [
    {
      heading: 'Overview',
      items: [
        { label: 'Dashboard', to: '/student/dashboard', icon: LayoutDashboard },
        { label: 'My Team', to: '/student/team', icon: Users },
        { label: 'My Project', to: '/student/project', icon: FolderKanban },
        { label: 'Advisor', to: '/student/advisor', icon: UserCheck },
      ],
    },
    {
      heading: 'Proposals & Deliverables',
      items: [
        { label: 'Project Proposal', to: '/student/proposal', icon: FileText },
        { label: 'Documents & Upload', to: '/student/documents', icon: BookOpen },
        { label: 'Project Progress', to: '/student/progress', icon: Activity },
        { label: 'Feedback', to: '/student/feedback', icon: MessageSquare },
        { label: 'Supervision Meetings', to: '/student/meetings', icon: Calendar },
      ],
    },
    {
      heading: 'Assessment & Defense',
      items: [
        { label: 'Plagiarism Status', to: '/student/plagiarism', icon: FileSearch },
        { label: 'Defense Information', to: '/student/defense', icon: ShieldCheck },
        { label: 'Evaluation & Result', to: '/student/evaluation', icon: Award },
      ],
    },
    {
      heading: 'Account',
      items: [
        { label: 'Notifications', to: '/student/notifications', icon: Bell },
        { label: 'Profile', to: '/student/profile', icon: User },
      ],
    },
  ],
  ADVISOR: [
    {
      heading: 'Supervision',
      items: [
        { label: 'Dashboard', to: '/advisor/dashboard', icon: LayoutDashboard },
        { label: 'My Teams & Projects', to: '/advisor/teams', icon: Users },
        { label: 'Proposal Review', to: '/advisor/proposals', icon: FileText },
        { label: 'Document Review', to: '/advisor/documents', icon: BookOpen },
        { label: 'Feedback', to: '/advisor/feedback', icon: MessageSquare },
      ],
    },
    {
      heading: 'Monitoring & Qualification',
      items: [
        { label: 'Supervision Meetings', to: '/advisor/meetings', icon: Calendar },
        { label: 'Progress Monitoring', to: '/advisor/progress', icon: Activity },
        { label: 'Plagiarism Results', to: '/advisor/plagiarism', icon: FileSearch },
        { label: 'Defense Qualification', to: '/advisor/qualification', icon: CheckSquare },
        { label: 'Evaluation', to: '/advisor/evaluation', icon: Award },
      ],
    },
    {
      heading: 'Account',
      items: [
        { label: 'Notifications', to: '/advisor/notifications', icon: Bell },
        { label: 'Profile', to: '/advisor/profile', icon: User },
      ],
    },
  ],
  DEPARTMENT_HEAD: [
    {
      heading: 'Department Overview',
      items: [
        { label: 'Admin Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
        { label: 'Students', to: '/admin/students', icon: GraduationCap },
        { label: 'Project Teams', to: '/admin/teams', icon: Users },
        { label: 'Projects', to: '/admin/projects', icon: FolderKanban },
        { label: 'Proposals', to: '/admin/proposals', icon: FileText },
      ],
    },
    {
      heading: 'Faculty & Supervision',
      items: [
        { label: 'Advisors & Workload', to: '/admin/advisors', icon: Scale },
        { label: 'Advisor Assignments', to: '/admin/advisor-assignments', icon: UserCheck },
        { label: 'Project Progress', to: '/admin/progress', icon: Activity },
        { label: 'Plagiarism', to: '/admin/plagiarism', icon: FileSearch },
      ],
    },
    {
      heading: 'Examination & Defenses',
      items: [
        { label: 'Examiners & Assignments', to: '/admin/examiners', icon: ShieldCheck },
        { label: 'Defense Scheduling', to: '/admin/defenses', icon: Calendar },
        { label: 'Defense Rooms', to: '/admin/rooms', icon: Building2 },
        { label: 'Evaluations', to: '/admin/evaluations', icon: ClipboardCheck },
      ],
    },
    {
      heading: 'Governance & Reporting',
      items: [
        { label: 'Reports', to: '/admin/reports', icon: FileBarChart2 },
        { label: 'Audit Trail', to: '/admin/audit-logs', icon: SlidersHorizontal },
        { label: 'Notifications', to: '/admin/notifications', icon: Bell },
        { label: 'Settings & Policies', to: '/admin/settings', icon: Settings },
      ],
    },
  ],
  EXAMINER: [
    {
      heading: 'Examination Panel',
      items: [
        { label: 'Dashboard', to: '/examiner/dashboard', icon: LayoutDashboard },
        { label: 'Assigned Projects', to: '/examiner/projects', icon: FolderKanban },
        { label: 'Documents', to: '/examiner/documents', icon: BookOpen },
        { label: 'Defense Information', to: '/examiner/defenses', icon: Calendar },
        { label: 'Submit Evaluation', to: '/examiner/evaluate', icon: ClipboardCheck },
        { label: 'Evaluation History', to: '/examiner/history', icon: Award },
      ],
    },
    {
      heading: 'Account',
      items: [
        { label: 'Notifications', to: '/examiner/notifications', icon: Bell },
        { label: 'Profile', to: '/examiner/profile', icon: User },
      ],
    },
  ],
};

const ROLE_LABELS: Record<UserRole, string> = {
  STUDENT: 'Student Portal',
  ADVISOR: 'Advisor Portal',
  DEPARTMENT_HEAD: 'Department Head Portal',
  EXAMINER: 'Examiner Portal',
};

export function PortalLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    apiClient
      .get<{ unreadNotificationCount: number }>('/dashboard/summary')
      .then((res) => {
        if (active) setUnreadCount(res.data.unreadNotificationCount ?? 0);
      })
      .catch(() => {
        // Ignore transient badge error
      });
    return () => {
      active = false;
    };
  }, [user, location.pathname]);

  if (!user) return null;

  const navGroups = ROLE_NAV[user.role];
  const currentItem = navGroups
    .flatMap((g) => g.items)
    .find((item) => location.pathname === item.to || location.pathname.startsWith(item.to + '/'));

  const notificationPath =
    user.role === 'DEPARTMENT_HEAD'
      ? '/admin/notifications'
      : `/${user.role.toLowerCase()}/notifications`;

  const handleSignOut = async () => {
    await logout();
    navigate('/login');
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-slate-900 text-slate-200">
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800 shrink-0">
        <Link to="/" className="font-display text-base font-bold tracking-tight text-white truncate">
          Meridian Capstone
        </Link>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 text-slate-400 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="px-5 py-3 border-b border-slate-800 text-xs text-slate-400">
        <div className="font-medium text-slate-200 truncate">{user.fullName}</div>
        <div className="mt-0.5 truncate">{ROLE_LABELS[user.role]}</div>
      </div>

      <nav aria-label="Portal navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {navGroups.map((group) => (
          <div key={group.heading}>
            <div className="px-2.5 mb-1.5 text-[11px] font-medium text-slate-400">
              {group.heading}
            </div>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active =
                  location.pathname === item.to || location.pathname.startsWith(item.to + '/');
                return (
                  <li key={item.to}>
                    <Link
                      to={item.to}
                      className={`flex items-center gap-2.5 px-2.5 py-2 text-sm rounded-md transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-blue-700 text-white font-medium'
                          : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="p-3 border-t border-slate-800 shrink-0">
        <button
          type="button"
          onClick={handleSignOut}
          className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-slate-300 hover:text-white hover:bg-slate-800 rounded-md transition-colors"
        >
          <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 max-w-[82vw] h-full">{sidebarContent}</div>
          <button
            type="button"
            aria-label="Close navigation backdrop"
            className="flex-1 bg-slate-950/50"
            onClick={() => setMobileMenuOpen(false)}
          />
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-md hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm text-slate-500 truncate">
              <span className="hidden sm:inline">{ROLE_LABELS[user.role]}</span>
              <span className="hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-medium text-slate-900 truncate">
                {currentItem?.label ?? 'Workspace'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <Link
              to={notificationPath}
              className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900 whitespace-nowrap"
              aria-label={`Notifications (${unreadCount} unread)`}
            >
              <Bell className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">Notifications</span>
              {unreadCount > 0 && (
                <span className="font-mono-tabular text-xs font-semibold text-blue-700">
                  ({unreadCount})
                </span>
              )}
            </Link>
            <span className="text-slate-300" aria-hidden="true">
              ·
            </span>
            <span className="text-xs text-slate-600 hidden md:inline truncate max-w-[180px]">
              {user.email}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
