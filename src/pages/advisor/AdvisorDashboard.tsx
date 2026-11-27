import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiClient, extractApiError } from '../../services/apiClient';
import type { MeetingDTO, ProjectDTO, ProposalDTO } from '../../types';
import {
  AlertBanner,
  EmptyState,
  LoadingRows,
  PageHeader,
  StatMetric,
  StatusLabel,
} from '../../components/ui';

export function AdvisorDashboard() {
  const [projects, setProjects] = useState<ProjectDTO[]>([]);
  const [proposals, setProposals] = useState<ProposalDTO[]>([]);
  const [meetings, setMeetings] = useState<MeetingDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiClient.get<{ projects: ProjectDTO[] }>('/projects'),
      apiClient.get<{ proposals: ProposalDTO[] }>('/proposals'),
      apiClient.get<{ meetings: MeetingDTO[] }>('/meetings'),
    ])
      .then(([pRes, prRes, mRes]) => {
        if (!active) return;
        setProjects(pRes.data.projects);
        setProposals(prRes.data.proposals);
        setMeetings(mRes.data.meetings);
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
        <PageHeader title="Advisor Dashboard" />
        <LoadingRows rows={4} />
      </div>
    );
  }

  if (error) return <AlertBanner kind="error" message={error} />;

  const qualifiedCount = projects.filter((p) => p.defenseQualificationStatus === 'QUALIFIED').length;
  const pendingQualCount = projects.filter((p) => p.defenseQualificationStatus === 'PENDING').length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Faculty Advisor Dashboard"
        subtitle="Overview of your assigned capstone teams, weekly supervision sessions, and defense qualification pipeline."
        action={
          <Link
            to="/advisor/meetings"
            className="px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap"
          >
            Record Meeting
          </Link>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatMetric label="Assigned Capstone Teams" value={projects.length} tone="accent" />
        <StatMetric label="Qualified for Defense" value={qualifiedCount} tone="positive" />
        <StatMetric label="Pending Qualification" value={pendingQualCount} tone="warning" />
        <StatMetric label="Supervision Meetings Logged" value={meetings.length} />
      </div>

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">Supervised Project Teams</h2>
          <Link to="/advisor/qualification" className="text-xs font-semibold text-blue-700 hover:underline">
            Manage defense qualification →
          </Link>
        </div>

        {projects.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No teams currently assigned"
              description="The department head will assign final-year project teams to you after proposal approval."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500 bg-slate-50">
                  <th className="py-3 px-5 font-medium">Project &amp; Team</th>
                  <th className="py-3 px-5 font-medium">Members</th>
                  <th className="py-3 px-5 font-medium">Lifecycle Status</th>
                  <th className="py-3 px-5 font-medium text-right">Progress</th>
                  <th className="py-3 px-5 font-medium">Qualification</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {projects.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="py-3.5 px-5">
                      <div className="text-xs font-mono-tabular font-semibold text-slate-600">
                        {p.projectCode} · {p.teamName}
                      </div>
                      <div className="font-medium text-slate-900 mt-0.5">{p.title}</div>
                    </td>
                    <td className="py-3.5 px-5 text-xs text-slate-600">
                      {p.members.map((m) => m.fullName).join(', ')}
                    </td>
                    <td className="py-3.5 px-5">
                      <StatusLabel status={p.status} />
                    </td>
                    <td className="py-3.5 px-5 text-right font-mono-tabular font-semibold text-slate-900">
                      {p.progressPercentage}%
                    </td>
                    <td className="py-3.5 px-5">
                      <StatusLabel status={p.defenseQualificationStatus} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-semibold text-slate-900">Proposals on Assigned Projects</h2>
          <Link to="/advisor/proposals" className="text-xs font-semibold text-blue-700 hover:underline">
            Review proposals →
          </Link>
        </div>
        <div className="text-sm text-slate-600">
          {proposals.length} proposal submission(s) tracked across your assigned projects.
        </div>
      </div>
    </div>
  );
}
