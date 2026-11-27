import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiClient, extractApiError } from '../../services/apiClient';
import type { DefenseDTO, ProjectDTO } from '../../types';
import {
  AlertBanner,
  EmptyState,
  LoadingRows,
  PageHeader,
  StatusLabel,
} from '../../components/ui';

export function ExaminerProjectsPage() {
  const [projects, setProjects] = useState<ProjectDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiClient
      .get<{ projects: ProjectDTO[] }>('/projects')
      .then((res) => setProjects(res.data.projects))
      .catch((err) => setError(extractApiError(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingRows rows={3} />;
  if (error) return <AlertBanner kind="error" message={error} />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Assigned Projects for Examination"
        subtitle="Full project abstracts, team rosters, and advisor details for projects assigned to your examination panel."
      />

      {projects.length === 0 ? (
        <EmptyState
          title="No assigned projects"
          description="You will be notified when the department head assigns a qualified capstone project to you."
        />
      ) : (
        <div className="space-y-5">
          {projects.map((p) => (
            <div key={p.id} className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200">
                <div>
                  <div className="text-xs font-mono-tabular text-slate-500">
                    {p.projectCode} · {p.teamCode} ({p.teamName}) · {p.departmentName}
                  </div>
                  <h2 className="mt-1 text-lg font-bold text-slate-900">{p.title}</h2>
                </div>
                <StatusLabel status={p.status} />
              </div>

              <p className="text-sm text-slate-700 leading-relaxed">{p.abstract}</p>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-100 text-xs text-slate-600">
                <div>
                  Advisor: <span className="font-medium text-slate-900">{p.advisor?.fullName ?? 'Unassigned'}</span>
                  {' · '}
                  Team ({p.members.length}): {p.members.map((m) => m.fullName).join(', ')}
                </div>
                <div className="flex items-center gap-4">
                  <Link to="/examiner/documents" className="text-blue-700 font-semibold hover:underline">
                    View Documents
                  </Link>
                  <Link to="/examiner/evaluate" className="text-blue-700 font-semibold hover:underline">
                    Open Evaluation Form →
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function ExaminerDefensesPage() {
  const [defenses, setDefenses] = useState<DefenseDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiClient
      .get<{ defenses: DefenseDTO[] }>('/defenses')
      .then((res) => setDefenses(res.data.defenses))
      .catch((err) => setError(extractApiError(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingRows rows={3} />;
  if (error) return <AlertBanner kind="error" message={error} />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Defense Schedule Information"
        subtitle="Dates, times, room allocations, and online meeting URLs for your assigned defense panels."
      />

      {defenses.length === 0 ? (
        <EmptyState
          title="No defenses scheduled yet"
          description="Your upcoming in-person and online defense slots will appear here once scheduled by the department."
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500 bg-slate-50">
                <th className="py-3 px-4 font-medium">Project</th>
                <th className="py-3 px-4 font-medium">Date &amp; Time</th>
                <th className="py-3 px-4 font-medium">Mode</th>
                <th className="py-3 px-4 font-medium">Room / Online Link</th>
                <th className="py-3 px-4 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {defenses.map((d) => (
                <tr key={d.id} className="hover:bg-slate-50">
                  <td className="py-3.5 px-4">
                    <div className="text-xs font-mono-tabular font-semibold text-slate-700">
                      {d.projectCode} · {d.teamName}
                    </div>
                    <div className="font-medium text-slate-900">{d.projectTitle}</div>
                  </td>
                  <td className="py-3.5 px-4 font-mono-tabular text-xs text-slate-800">
                    <div>{d.defenseDate}</div>
                    <div>
                      {d.startTime} – {d.endTime}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-xs font-medium text-slate-800">
                    {d.mode === 'IN_PERSON' ? 'In-Person' : 'Online'}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-700">
                    {d.mode === 'IN_PERSON'
                      ? `${d.roomCode ?? 'TBA'} (${d.building ?? ''})`
                      : d.onlineMeetingLink ?? 'Pending'}
                  </td>
                  <td className="py-3.5 px-4">
                    <StatusLabel status={d.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
