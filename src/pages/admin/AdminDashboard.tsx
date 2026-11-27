import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { apiClient, extractApiError } from '../../services/apiClient';
import type { AdvisorWorkloadDTO } from '../../types';
import { AlertBanner, LoadingRows, PageHeader, StatMetric } from '../../components/ui';
import { PROJECT_STATUS_LABELS, type ProjectStatus } from '../../utils/domainRules';

interface DashboardSummaryResponse {
  stats: {
    totalStudents: number;
    totalTeams: number;
    activeProjects: number;
    approvedProposals: number;
    rejectedProposals: number;
    underSupervision: number;
    qualifiedForDefense: number;
    notQualified: number;
    scheduledDefenses: number;
    completedDefenses: number;
  };
  statusBreakdown: Array<{ status: string; count: number }>;
}

export function AdminDashboard() {
  const [summary, setSummary] = useState<DashboardSummaryResponse | null>(null);
  const [advisors, setAdvisors] = useState<AdvisorWorkloadDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiClient.get<DashboardSummaryResponse>('/dashboard/summary'),
      apiClient.get<{ advisors: AdvisorWorkloadDTO[] }>('/advisors/workload'),
    ])
      .then(([sumRes, advRes]) => {
        if (!active) return;
        setSummary(sumRes.data);
        setAdvisors(advRes.data.advisors);
      })
      .catch((err) => {
        if (active) setError(extractApiError(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader title="Department Head Dashboard" />
        <LoadingRows rows={6} />
      </div>
    );
  }

  if (error || !summary) {
    return <AlertBanner kind="error" message={error || 'Unable to load dashboard.'} />;
  }

  const s = summary.stats;

  const statusChartData = summary.statusBreakdown.map((item) => ({
    name:
      (PROJECT_STATUS_LABELS as Record<string, string>)[item.status as ProjectStatus] ??
      item.status,
    count: item.count,
  }));

  const workloadChartData = advisors.map((a) => ({
    name: a.fullName.replace(/^Dr\.\s+|^Prof\.\s+/, ''),
    Teaching: a.workload.teachingCreditHours,
    Supervision: a.workload.supervisionCreditHours,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Department Head Dashboard"
        subtitle="Real-time overview of undergraduate final-year project teams, proposals, faculty supervision workload, and defense scheduling."
        action={
          <div className="flex items-center gap-2">
            <Link
              to="/admin/defenses"
              className="px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap"
            >
              Schedule Defense
            </Link>
            <Link
              to="/admin/reports"
              className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md whitespace-nowrap"
            >
              Generate Reports
            </Link>
          </div>
        }
      />

      {/* All 10 Required Department Statistics */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <StatMetric label="Total Students" value={s.totalStudents} />
        <StatMetric label="Total Project Teams" value={s.totalTeams} note="3–4 students / team" />
        <StatMetric label="Active Projects" value={s.activeProjects} tone="accent" />
        <StatMetric label="Approved Proposals" value={s.approvedProposals} tone="positive" />
        <StatMetric label="Rejected Proposals" value={s.rejectedProposals} tone="danger" />
        <StatMetric label="Under Supervision" value={s.underSupervision} />
        <StatMetric label="Qualified for Defense" value={s.qualifiedForDefense} tone="positive" />
        <StatMetric label="Not Qualified" value={s.notQualified} tone="warning" />
        <StatMetric label="Scheduled Defenses" value={s.scheduledDefenses} tone="accent" />
        <StatMetric label="Completed Defenses" value={s.completedDefenses} tone="positive" />
      </div>

      {/* Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Project Lifecycle Pipeline</h2>
              <p className="text-xs text-slate-500">Current distribution across active statuses</p>
            </div>
            <Link to="/admin/projects" className="text-xs font-semibold text-blue-700 hover:underline">
              All Projects →
            </Link>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusChartData} margin={{ top: 8, right: 12, left: -16, bottom: 24 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: '#475569' }}
                  interval={0}
                  angle={-15}
                  textAnchor="end"
                />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip />
                <Bar dataKey="count" name="Projects" fill="#1d4ed8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Faculty Credit-Hour Workload (BR-04)
              </h2>
              <p className="text-xs text-slate-500">
                Lecture teaching hours plus supervision credit equivalents
              </p>
            </div>
            <Link to="/admin/advisors" className="text-xs font-semibold text-blue-700 hover:underline">
              Workload Details →
            </Link>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={workloadChartData} margin={{ top: 8, right: 12, left: -16, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip />
                <Bar dataKey="Teaching" stackId="a" fill="#0f172a" />
                <Bar dataKey="Supervision" stackId="a" fill="#1d4ed8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Quick Administrative Shortcuts */}
      <div className="bg-white border border-slate-200 rounded-lg p-6">
        <h2 className="text-base font-semibold text-slate-900 mb-4">Department Governance Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
          <Link
            to="/admin/teams"
            className="p-4 border border-slate-200 rounded-md hover:border-blue-700 transition-colors"
          >
            <div className="font-semibold text-slate-900">Form Project Team</div>
            <div className="text-xs text-slate-500 mt-1">
              Group 3–4 unassigned undergraduate students (BR-01)
            </div>
          </Link>
          <Link
            to="/admin/proposals"
            className="p-4 border border-slate-200 rounded-md hover:border-blue-700 transition-colors"
          >
            <div className="font-semibold text-slate-900">Review Proposals</div>
            <div className="text-xs text-slate-500 mt-1">
              Approve titles or return for revision with history (BR-07)
            </div>
          </Link>
          <Link
            to="/admin/examiners"
            className="p-4 border border-slate-200 rounded-md hover:border-blue-700 transition-colors"
          >
            <div className="font-semibold text-slate-900">Assign Examiners</div>
            <div className="text-xs text-slate-500 mt-1">
              Confidential panel assignment hidden from students (BR-06)
            </div>
          </Link>
          <Link
            to="/admin/settings"
            className="p-4 border border-slate-200 rounded-md hover:border-blue-700 transition-colors"
          >
            <div className="font-semibold text-slate-900">Policy Settings &amp; TODOs</div>
            <div className="text-xs text-slate-500 mt-1">
              Configure thresholds and stakeholder confirmation items
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
