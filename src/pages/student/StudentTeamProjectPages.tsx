import React, { useEffect, useState } from 'react';
import { Lock, Plus } from 'lucide-react';
import { apiClient, extractApiError } from '../../services/apiClient';
import type { DefenseDTO, ProjectDTO, ProposalDTO, TeamDTO } from '../../types';
import {
  AlertBanner,
  EmptyState,
  formatDate,
  LoadingRows,
  Modal,
  PageHeader,
  StatusLabel,
} from '../../components/ui';

export function StudentTeamPage() {
  const [team, setTeam] = useState<TeamDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiClient
      .get<{ teams: TeamDTO[] }>('/teams')
      .then((res) => setTeam(res.data.teams[0] ?? null))
      .catch((err) => setError(extractApiError(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingRows rows={4} />;
  if (error) return <AlertBanner kind="error" message={error} />;
  if (!team) {
    return (
      <EmptyState
        title="Not yet assigned to a team"
        description="Final-year project teams (3–4 undergraduate students per BR-01) are registered by the department."
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={`My Team — ${team.name}`}
        subtitle={`${team.teamCode} · ${team.departmentName} · Academic Year ${team.academicYear} · ${team.memberCount} Students (BR-01 compliant)`}
      />

      <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs text-slate-500 bg-slate-50">
              <th className="py-3 px-5 font-medium">Student Number</th>
              <th className="py-3 px-5 font-medium">Full Name</th>
              <th className="py-3 px-5 font-medium">University Email</th>
              <th className="py-3 px-5 font-medium">Team Role</th>
              <th className="py-3 px-5 font-medium">Degree Program</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {team.members.map((m) => (
              <tr key={m.studentId} className="hover:bg-slate-50">
                <td className="py-3.5 px-5 font-mono-tabular text-xs font-semibold text-slate-800">
                  {m.studentNumber}
                </td>
                <td className="py-3.5 px-5 font-medium text-slate-900">{m.fullName}</td>
                <td className="py-3.5 px-5 font-mono-tabular text-xs text-slate-600">{m.email}</td>
                <td className="py-3.5 px-5 text-slate-700">{m.roleInTeam}</td>
                <td className="py-3.5 px-5 text-slate-600">{m.program ?? 'Undergraduate Capstone'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function StudentProjectPage() {
  const [project, setProject] = useState<ProjectDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiClient
      .get<{ projects: ProjectDTO[] }>('/projects')
      .then((res) => setProject(res.data.projects[0] ?? null))
      .catch((err) => setError(extractApiError(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingRows rows={4} />;
  if (error) return <AlertBanner kind="error" message={error} />;
  if (!project) {
    return (
      <EmptyState
        title="No project registered yet"
        description="Your project record will appear here once your team is formed."
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Final-Year Project"
        subtitle={`${project.projectCode} · ${project.departmentName} · ${project.academicYear}`}
      />

      <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <div className="text-xs text-slate-500">Approved / Active Title</div>
            <h2 className="mt-1 text-xl font-bold text-slate-900">{project.title}</h2>
          </div>
          <StatusLabel status={project.status} />
        </div>

        <div>
          <h3 className="text-xs font-semibold text-slate-500">Project Abstract</h3>
          <p className="mt-1.5 text-sm text-slate-700 leading-relaxed">{project.abstract}</p>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-100 text-sm">
          <div>
            <dt className="text-xs text-slate-500">Research / Engineering Domain</dt>
            <dd className="mt-1 font-medium text-slate-900">{project.domain}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Defense Qualification</dt>
            <dd className="mt-1">
              <StatusLabel status={project.defenseQualificationStatus} />
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Completion Progress</dt>
            <dd className="mt-1 font-mono-tabular font-semibold text-slate-900">
              {project.progressPercentage}%
            </dd>
          </div>
        </dl>

        {project.defenseQualificationNotes && (
          <div className="pt-4 border-t border-slate-100">
            <div className="text-xs font-semibold text-slate-500">Advisor Qualification Notes</div>
            <p className="mt-1 text-sm text-slate-700">{project.defenseQualificationNotes}</p>
          </div>
        )}
      </div>
    </div>
  );
}

export function StudentAdvisorPage() {
  const [project, setProject] = useState<ProjectDTO | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient
      .get<{ projects: ProjectDTO[] }>('/projects')
      .then((res) => setProject(res.data.projects[0] ?? null))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingRows rows={3} />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Assigned Faculty Advisor"
        subtitle="Advisors are assigned exclusively by the department coordinator after proposal approval (BR-03)."
      />

      {project?.advisor ? (
        <div className="bg-white border border-slate-200 rounded-lg p-6 max-w-2xl space-y-4">
          <div>
            <div className="text-xs text-slate-500 font-mono-tabular">
              {project.advisor.staffNumber} · {project.advisor.academicRank}
            </div>
            <h2 className="mt-1 text-xl font-bold text-slate-900">{project.advisor.fullName}</h2>
          </div>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-100 text-sm">
            <div>
              <dt className="text-xs text-slate-500">Email</dt>
              <dd className="mt-0.5 font-mono-tabular text-slate-900">{project.advisor.email}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Office Location</dt>
              <dd className="mt-0.5 text-slate-900">{project.advisor.officeLocation ?? 'TBA'}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs text-slate-500">Research Specialization</dt>
              <dd className="mt-0.5 text-slate-900">{project.advisor.specialization}</dd>
            </div>
          </dl>
        </div>
      ) : (
        <EmptyState
          title="Advisor not yet assigned"
          description="Your department head will assign a faculty advisor once your project proposal is approved (BR-03)."
        />
      )}
    </div>
  );
}

export function StudentProposalPage() {
  const [project, setProject] = useState<ProjectDTO | null>(null);
  const [proposals, setProposals] = useState<ProposalDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [problemStatement, setProblemStatement] = useState('');
  const [objectives, setObjectives] = useState('');
  const [methodology, setMethodology] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      setLoading(true);
      const [pRes, prRes] = await Promise.all([
        apiClient.get<{ projects: ProjectDTO[] }>('/projects'),
        apiClient.get<{ proposals: ProposalDTO[] }>('/proposals'),
      ]);
      setProject(pRes.data.projects[0] ?? null);
      setProposals(prRes.data.proposals);
    } catch (err) {
      setBanner({ kind: 'error', text: extractApiError(err) });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!project) return;
    setSaving(true);
    setBanner(null);
    try {
      await apiClient.post('/proposals', {
        projectId: project.id,
        title: title.trim(),
        problemStatement: problemStatement.trim(),
        objectives: objectives.trim(),
        methodology: methodology.trim(),
      });
      setOpen(false);
      setTitle('');
      setProblemStatement('');
      setObjectives('');
      setMethodology('');
      setBanner({ kind: 'success', text: 'Proposal submitted for departmental review.' });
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
        title="Project Proposal & Submission History"
        subtitle="Complete version history including rejected proposals and revised resubmissions (BR-07)."
        action={
          project ? (
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Submit New / Revised Proposal</span>
            </button>
          ) : null
        }
      />

      {banner && (
        <AlertBanner kind={banner.kind} message={banner.text} onDismiss={() => setBanner(null)} />
      )}

      {loading ? (
        <LoadingRows rows={3} />
      ) : proposals.length === 0 ? (
        <EmptyState
          title="No proposals submitted yet"
          description="Submit your team's project title, problem statement, objectives, and methodology for departmental review."
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
          {proposals.map((pr) => (
            <div key={pr.id} className="p-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="font-mono-tabular font-semibold text-slate-800">
                    Proposal v{pr.versionNumber}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Submitted {formatDate(pr.submittedAt)}</span>
                  <span aria-hidden="true">·</span>
                  <span>by {pr.submittedByName}</span>
                </div>
                <StatusLabel status={pr.status} />
              </div>

              <h3 className="text-base font-semibold text-slate-900">{pr.title}</h3>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1 text-sm">
                <div>
                  <div className="text-xs font-medium text-slate-500">Problem Statement</div>
                  <p className="mt-1 text-slate-700 leading-relaxed">{pr.problemStatement}</p>
                </div>
                <div>
                  <div className="text-xs font-medium text-slate-500">Objectives</div>
                  <p className="mt-1 text-slate-700 leading-relaxed">{pr.objectives}</p>
                </div>
                <div>
                  <div className="text-xs font-medium text-slate-500">Methodology</div>
                  <p className="mt-1 text-slate-700 leading-relaxed">{pr.methodology}</p>
                </div>
              </div>

              {pr.reviewComments && (
                <div className="pt-3 border-t border-slate-100 text-xs text-slate-700">
                  <span className="font-semibold text-slate-900">Reviewer Comments: </span>
                  {pr.reviewComments}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal
        open={open}
        title="Submit Project Proposal"
        subtitle="If a previous proposal was rejected (BR-07), this submission creates a new tracked version while preserving history."
        onClose={() => setOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="prop-title" className="block text-sm font-medium text-slate-700">
              Proposed Project Title
            </label>
            <input
              id="prop-title"
              type="text"
              required
              minLength={6}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="prop-problem" className="block text-sm font-medium text-slate-700">
              Problem Statement
            </label>
            <textarea
              id="prop-problem"
              rows={3}
              required
              minLength={15}
              value={problemStatement}
              onChange={(e) => setProblemStatement(e.target.value)}
              className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="prop-obj" className="block text-sm font-medium text-slate-700">
              Project Objectives
            </label>
            <textarea
              id="prop-obj"
              rows={2}
              required
              minLength={10}
              value={objectives}
              onChange={(e) => setObjectives(e.target.value)}
              className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="prop-meth" className="block text-sm font-medium text-slate-700">
              Proposed Methodology
            </label>
            <textarea
              id="prop-meth"
              rows={2}
              required
              minLength={10}
              value={methodology}
              onChange={(e) => setMethodology(e.target.value)}
              className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md"
            >
              {saving ? 'Submitting...' : 'Submit Proposal'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function StudentDefensePage() {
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
        title="Defense Information"
        subtitle="Official defense schedule, mode, room allocation or online link. Examiner identity remains strictly hidden before defense (BR-06)."
      />

      {defenses.length === 0 ? (
        <EmptyState
          title="Defense not yet scheduled"
          description="Once your advisor marks your project Qualified for Defense (BR-08), the Department Head will allocate a defense date, time, and room or online meeting link."
        />
      ) : (
        <div className="space-y-4">
          {defenses.map((d) => (
            <div key={d.id} className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
                <div>
                  <div className="text-xs font-mono-tabular text-slate-500">{d.projectCode}</div>
                  <h2 className="mt-1 text-lg font-bold text-slate-900">{d.projectTitle}</h2>
                </div>
                <StatusLabel status={d.status} />
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                <div>
                  <dt className="text-xs text-slate-500">Defense Date</dt>
                  <dd className="mt-1 font-mono-tabular font-semibold text-slate-900">
                    {d.defenseDate}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Scheduled Time</dt>
                  <dd className="mt-1 font-mono-tabular font-semibold text-slate-900">
                    {d.startTime} – {d.endTime}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Defense Mode</dt>
                  <dd className="mt-1 font-medium text-slate-900">
                    {d.mode === 'IN_PERSON' ? 'In-Person (On Campus)' : 'Online Video Defense'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">
                    {d.mode === 'IN_PERSON' ? 'Allocated Room' : 'Online Meeting Link'}
                  </dt>
                  <dd className="mt-1 font-medium text-slate-900">
                    {d.mode === 'IN_PERSON'
                      ? `${d.roomCode ?? 'TBA'} · ${d.building ?? ''}`
                      : d.onlineMeetingLink ?? 'Link pending'}
                  </dd>
                </div>
              </dl>

              {d.notes && (
                <div className="text-sm text-slate-700 pt-3 border-t border-slate-100">
                  <span className="font-semibold text-slate-900">Instructions: </span>
                  {d.notes}
                </div>
              )}

              {/* BR-06 Explicit Anonymity Notice */}
              <div className="flex items-start gap-2.5 p-4 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-700">
                <Lock className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" aria-hidden="true" />
                <div>
                  <span className="font-semibold text-slate-900">Examiner Identity Protected (BR-06): </span>
                  {d.examinerVisibilityNotice ||
                    'Assigned examiners are confidential prior to the defense and cannot be viewed by student accounts.'}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
