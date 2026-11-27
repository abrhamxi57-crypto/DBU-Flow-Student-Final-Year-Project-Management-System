import React, { useEffect, useState } from 'react';
import { apiClient, extractApiError } from '../../services/apiClient';
import type { ProjectDTO, ProposalDTO } from '../../types';
import {
  AlertBanner,
  EmptyState,
  formatDate,
  LoadingRows,
  Modal,
  PageHeader,
  StatusLabel,
} from '../../components/ui';

export function AdvisorTeamsPage() {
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

  if (loading) return <LoadingRows rows={4} />;
  if (error) return <AlertBanner kind="error" message={error} />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Supervised Teams & Project Details"
        subtitle="Full student roster, project abstract, progress, and qualification state for each assigned capstone team."
      />

      {projects.length === 0 ? (
        <EmptyState
          title="No assigned teams"
          description="You will see team details here once assigned by the department head."
        />
      ) : (
        <div className="space-y-6">
          {projects.map((p) => (
            <div key={p.id} className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200">
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono-tabular font-semibold text-slate-800">
                      {p.projectCode}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {p.teamCode} ({p.teamName})
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{p.departmentName}</span>
                  </div>
                  <h2 className="mt-1 text-lg font-bold text-slate-900">{p.title}</h2>
                </div>
                <div className="flex items-center gap-4">
                  <StatusLabel status={p.status} />
                  <span className="font-mono-tabular text-sm font-semibold text-blue-700">
                    {p.progressPercentage}%
                  </span>
                </div>
              </div>

              <p className="text-sm text-slate-700 leading-relaxed">{p.abstract}</p>

              <div>
                <h3 className="text-xs font-semibold text-slate-500 mb-2">
                  Team Members ({p.members.length} students)
                </h3>
                <div className="overflow-x-auto border border-slate-200 rounded-md">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                        <th className="py-2 px-4 font-medium">Student ID</th>
                        <th className="py-2 px-4 font-medium">Name</th>
                        <th className="py-2 px-4 font-medium">Email</th>
                        <th className="py-2 px-4 font-medium">Team Role</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {p.members.map((m) => (
                        <tr key={m.studentId}>
                          <td className="py-2 px-4 font-mono-tabular font-semibold text-slate-800">
                            {m.studentNumber}
                          </td>
                          <td className="py-2 px-4 font-medium text-slate-900">{m.fullName}</td>
                          <td className="py-2 px-4 font-mono-tabular text-slate-600">{m.email}</td>
                          <td className="py-2 px-4 text-slate-700">{m.roleInTeam}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function ProposalReviewWorkspace({ title = 'Proposal Review' }: { title?: string }) {
  const [proposals, setProposals] = useState<ProposalDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const [selected, setSelected] = useState<ProposalDTO | null>(null);
  const [decision, setDecision] = useState<'APPROVED' | 'REJECTED' | 'UNDER_REVIEW'>('APPROVED');
  const [comments, setComments] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get<{ proposals: ProposalDTO[] }>('/proposals');
      setProposals(res.data.proposals);
    } catch (err) {
      setBanner({ kind: 'error', text: extractApiError(err) });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    setBanner(null);
    try {
      await apiClient.put(`/proposals/${selected.id}/status`, {
        status: decision,
        reviewComments: comments.trim(),
      });
      setSelected(null);
      setComments('');
      setBanner({
        kind: 'success',
        text: `Proposal marked ${decision}. Team notified and history preserved (BR-07).`,
      });
      await load();
    } catch (err) {
      setBanner({ kind: 'error', text: extractApiError(err) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={title}
        subtitle="Approve, place under review, or reject project proposals. Rejected proposals remain archived so teams can resubmit revised titles (BR-07)."
      />

      {banner && (
        <AlertBanner kind={banner.kind} message={banner.text} onDismiss={() => setBanner(null)} />
      )}

      {loading ? (
        <LoadingRows rows={4} />
      ) : proposals.length === 0 ? (
        <EmptyState
          title="No proposals to review"
          description="Submitted capstone proposals will appear here."
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
          {proposals.map((pr) => (
            <div key={pr.id} className="p-6 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono-tabular font-semibold text-slate-800">
                      {pr.projectCode}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {pr.teamCode} ({pr.teamName})
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">v{pr.versionNumber}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">{formatDate(pr.submittedAt)}</span>
                  </div>
                  <h3 className="mt-1 text-base font-semibold text-slate-900">{pr.title}</h3>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <StatusLabel status={pr.status} />
                  <button
                    type="button"
                    onClick={() => {
                      setSelected(pr);
                      setDecision(pr.status === 'REJECTED' ? 'APPROVED' : 'APPROVED');
                      setComments(pr.reviewComments ?? '');
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap"
                  >
                    Evaluate Proposal
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-slate-700">
                <div>
                  <span className="font-semibold text-slate-500">Problem: </span>
                  {pr.problemStatement}
                </div>
                <div>
                  <span className="font-semibold text-slate-500">Objectives: </span>
                  {pr.objectives}
                </div>
                <div>
                  <span className="font-semibold text-slate-500">Methodology: </span>
                  {pr.methodology}
                </div>
              </div>

              {pr.reviewComments && (
                <div className="pt-2 border-t border-slate-100 text-xs text-slate-600">
                  <span className="font-semibold text-slate-800">Last Review Note: </span>
                  {pr.reviewComments}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(selected)}
        title={`Evaluate Proposal v${selected?.versionNumber ?? ''}`}
        subtitle={selected?.title}
        onClose={() => setSelected(null)}
      >
        <form onSubmit={handleDecision} className="space-y-4">
          <div>
            <label htmlFor="prop-decision" className="block text-sm font-medium text-slate-700">
              Review Decision
            </label>
            <select
              id="prop-decision"
              value={decision}
              onChange={(e) => setDecision(e.target.value as any)}
              className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="APPROVED">Approve Proposal</option>
              <option value="UNDER_REVIEW">Mark Under Review</option>
              <option value="REJECTED">Reject Proposal (Require New Title — BR-07)</option>
            </select>
          </div>
          <div>
            <label htmlFor="prop-rev-comments" className="block text-sm font-medium text-slate-700">
              Review Comments
            </label>
            <textarea
              id="prop-rev-comments"
              rows={4}
              required
              minLength={5}
              value={comments}
              onChange={(e) => setComments(e.target.value)}
              placeholder="Explain approval rationale or specific reasons for rejection..."
              className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md"
            >
              {saving ? 'Saving...' : 'Record Decision'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function AdvisorQualificationPage() {
  const [projects, setProjects] = useState<ProjectDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const [selected, setSelected] = useState<ProjectDTO | null>(null);
  const [status, setStatus] = useState<'QUALIFIED' | 'NOT_QUALIFIED' | 'PENDING'>('QUALIFIED');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get<{ projects: ProjectDTO[] }>('/projects');
      setProjects(res.data.projects);
    } catch (err) {
      setBanner({ kind: 'error', text: extractApiError(err) });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    setBanner(null);
    try {
      await apiClient.post('/defense-qualification', {
        projectId: selected.id,
        status,
        notes: notes.trim(),
      });
      setSelected(null);
      setNotes('');
      setBanner({
        kind: 'success',
        text: `Defense qualification updated to ${status.replace('_', ' ')}. Department head and team notified.`,
      });
      await load();
    } catch (err) {
      setBanner({ kind: 'error', text: extractApiError(err) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Defense Qualification (BR-08)"
        subtitle="Determine whether each supervised project team is QUALIFIED or NOT_QUALIFIED to proceed to defense scheduling."
      />

      {banner && (
        <AlertBanner kind={banner.kind} message={banner.text} onDismiss={() => setBanner(null)} />
      )}

      {loading ? (
        <LoadingRows rows={3} />
      ) : projects.length === 0 ? (
        <EmptyState
          title="No assigned projects"
          description="Assigned teams ready for qualification review will appear here."
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
          {projects.map((p) => (
            <div key={p.id} className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="font-mono-tabular font-semibold text-slate-800">
                    {p.projectCode}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{p.teamName}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular">{p.progressPercentage}% complete</span>
                </div>
                <h3 className="mt-1 text-base font-semibold text-slate-900">{p.title}</h3>
                {p.defenseQualificationNotes && (
                  <p className="mt-1 text-xs text-slate-600">
                    Qualification note: {p.defenseQualificationNotes}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-4 shrink-0">
                <StatusLabel status={p.defenseQualificationStatus} />
                <button
                  type="button"
                  onClick={() => {
                    setSelected(p);
                    setStatus(p.defenseQualificationStatus === 'QUALIFIED' ? 'QUALIFIED' : 'QUALIFIED');
                    setNotes(p.defenseQualificationNotes ?? '');
                  }}
                  className="px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap"
                >
                  Update Qualification
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(selected)}
        title={`Defense Qualification: ${selected?.projectCode ?? ''}`}
        subtitle="Only QUALIFIED projects may be scheduled for defense (BR-08)."
        onClose={() => setSelected(null)}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label htmlFor="qual-status" className="block text-sm font-medium text-slate-700">
              Qualification Status
            </label>
            <select
              id="qual-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as any)}
              className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="QUALIFIED">QUALIFIED — Ready for Defense Scheduling</option>
              <option value="NOT_QUALIFIED">NOT_QUALIFIED — Continue Revision</option>
              <option value="PENDING">PENDING — Awaiting Final Review</option>
            </select>
          </div>
          <div>
            <label htmlFor="qual-notes" className="block text-sm font-medium text-slate-700">
              Advisor Justification Notes
            </label>
            <textarea
              id="qual-notes"
              rows={4}
              required
              minLength={5}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Document readiness criteria, plagiarism clearance, or remaining revision items..."
              className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md"
            >
              {saving ? 'Updating...' : 'Save Qualification'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
