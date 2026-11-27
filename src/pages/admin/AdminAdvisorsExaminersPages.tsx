import React, { useEffect, useState } from 'react';
import { Lock, Plus } from 'lucide-react';
import { apiClient, extractApiError } from '../../services/apiClient';
import type { AdvisorWorkloadDTO, Department, ExaminerDTO, ProjectDTO } from '../../types';
import {
  AlertBanner,
  LoadingRows,
  Modal,
  PageHeader,
  StatusLabel,
} from '../../components/ui';

// ======================== ADVISORS & WORKLOAD (BR-04) ========================
export function AdminAdvisorsWorkloadPage() {
  const [advisors, setAdvisors] = useState<AdvisorWorkloadDTO[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [formula, setFormula] = useState({ creditHoursPerSupervisedTeam: 1.5, maxCombinedCreditHours: 15 });
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const [open, setOpen] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [staffNumber, setStaffNumber] = useState('');
  const [academicRank, setAcademicRank] = useState('Assistant Professor');
  const [specialization, setSpecialization] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [teachingCreditHours, setTeachingCreditHours] = useState('9');
  const [maxTeamCapacity, setMaxTeamCapacity] = useState('4');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      setLoading(true);
      const [aRes, dRes] = await Promise.all([
        apiClient.get<{
          advisors: AdvisorWorkloadDTO[];
          workloadFormulaConfig: { creditHoursPerSupervisedTeam: number; maxCombinedCreditHours: number };
        }>('/advisors/workload'),
        apiClient.get<{ departments: Department[] }>('/departments'),
      ]);
      setAdvisors(aRes.data.advisors);
      if (aRes.data.workloadFormulaConfig) setFormula(aRes.data.workloadFormulaConfig);
      setDepartments(dRes.data.departments);
      if (dRes.data.departments.length > 0 && !departmentId) {
        setDepartmentId(String(dRes.data.departments[0].id));
      }
    } catch (err) {
      setBanner({ kind: 'error', text: extractApiError(err) });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setBanner(null);
    try {
      await apiClient.post('/advisors', {
        fullName: fullName.trim(),
        email: email.trim(),
        staffNumber: staffNumber.trim(),
        academicRank: academicRank.trim(),
        specialization: specialization.trim(),
        departmentId: Number(departmentId),
        teachingCreditHours: Number(teachingCreditHours),
        maxTeamCapacity: Number(maxTeamCapacity),
      });
      setOpen(false);
      setFullName('');
      setEmail('');
      setStaffNumber('');
      setSpecialization('');
      setBanner({ kind: 'success', text: 'Faculty advisor added to roster.' });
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
        title="Advisors & Credit-Hour Workload (BR-04)"
        subtitle={`Configurable workload formula: Teaching Hours + (Supervised Teams × ${formula.creditHoursPerSupervisedTeam} credits), cap ${formula.maxCombinedCreditHours} credits (configurable in Settings).`}
        action={
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add Faculty Advisor</span>
          </button>
        }
      />

      {banner && (
        <AlertBanner kind={banner.kind} message={banner.text} onDismiss={() => setBanner(null)} />
      )}

      {loading ? (
        <LoadingRows rows={4} />
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500 bg-slate-50">
                <th className="py-3 px-4 font-medium">Advisor &amp; Rank</th>
                <th className="py-3 px-4 font-medium">Department &amp; Specialization</th>
                <th className="py-3 px-4 font-medium text-right">Teams / Cap</th>
                <th className="py-3 px-4 font-medium text-right">Teaching Credits</th>
                <th className="py-3 px-4 font-medium text-right">Total Credits</th>
                <th className="py-3 px-4 font-medium">Load Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {advisors.map((a) => (
                <tr key={a.id} className="hover:bg-slate-50">
                  <td className="py-3.5 px-4">
                    <div className="text-xs font-mono-tabular text-slate-500">{a.staffNumber}</div>
                    <div className="font-semibold text-slate-900">{a.fullName}</div>
                    <div className="text-xs text-slate-500">{a.academicRank}</div>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-700">
                    <div className="font-medium text-slate-900">{a.departmentName}</div>
                    <div className="text-slate-500">{a.specialization}</div>
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono-tabular font-semibold text-slate-900">
                    {a.activeTeamCount} / {a.maxTeamCapacity}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono-tabular text-slate-700">
                    {a.workload.teachingCreditHours.toFixed(1)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono-tabular font-semibold text-slate-900">
                    {a.workload.totalCreditHours.toFixed(1)}{' '}
                    <span className="text-xs text-slate-500">({a.workload.utilizationPercent}%)</span>
                  </td>
                  <td className="py-3.5 px-4">
                    <StatusLabel status={a.workload.isOverloaded ? 'OVERLOADED' : 'ACTIVE'} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={open} title="Add Faculty Advisor" onClose={() => setOpen(false)}>
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="adv-name" className="block text-sm font-medium text-slate-700">
                Full Name
              </label>
              <input
                id="adv-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="adv-staff" className="block text-sm font-medium text-slate-700">
                Staff Number
              </label>
              <input
                id="adv-staff"
                type="text"
                required
                placeholder="FAC-1150"
                value={staffNumber}
                onChange={(e) => setStaffNumber(e.target.value)}
                className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-mono-tabular"
              />
            </div>
          </div>
          <div>
            <label htmlFor="adv-email" className="block text-sm font-medium text-slate-700">
              University Email
            </label>
            <input
              id="adv-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="adv-dept" className="block text-sm font-medium text-slate-700">
                Department
              </label>
              <select
                id="adv-dept"
                value={departmentId}
                onChange={(e) => setDepartmentId(e.target.value)}
                className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              >
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="adv-rank" className="block text-sm font-medium text-slate-700">
                Academic Rank
              </label>
              <input
                id="adv-rank"
                type="text"
                required
                value={academicRank}
                onChange={(e) => setAcademicRank(e.target.value)}
                className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label htmlFor="adv-spec" className="block text-sm font-medium text-slate-700">
              Specialization
            </label>
            <input
              id="adv-spec"
              type="text"
              required
              value={specialization}
              onChange={(e) => setSpecialization(e.target.value)}
              className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="adv-hrs" className="block text-sm font-medium text-slate-700">
                Teaching Credit Hours
              </label>
              <input
                id="adv-hrs"
                type="number"
                step="0.5"
                min={0}
                max={24}
                required
                value={teachingCreditHours}
                onChange={(e) => setTeachingCreditHours(e.target.value)}
                className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-mono-tabular"
              />
            </div>
            <div>
              <label htmlFor="adv-cap" className="block text-sm font-medium text-slate-700">
                Max Team Capacity
              </label>
              <input
                id="adv-cap"
                type="number"
                min={1}
                max={10}
                required
                value={maxTeamCapacity}
                onChange={(e) => setMaxTeamCapacity(e.target.value)}
                className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-mono-tabular"
              />
            </div>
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
              {saving ? 'Saving...' : 'Add Advisor'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// ======================== ADVISOR ASSIGNMENTS (BR-03) ========================
export function AdminAdvisorAssignmentsPage() {
  const [projects, setProjects] = useState<ProjectDTO[]>([]);
  const [advisors, setAdvisors] = useState<AdvisorWorkloadDTO[]>([]);
  const [projectId, setProjectId] = useState('');
  const [advisorId, setAdvisorId] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [banner, setBanner] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      const [pRes, aRes] = await Promise.all([
        apiClient.get<{ projects: ProjectDTO[] }>('/projects'),
        apiClient.get<{ advisors: AdvisorWorkloadDTO[] }>('/advisors/workload'),
      ]);
      setProjects(pRes.data.projects);
      setAdvisors(aRes.data.advisors);
      if (pRes.data.projects.length > 0 && !projectId) {
        const unassigned = pRes.data.projects.find((p) => !p.advisor) ?? pRes.data.projects[0];
        setProjectId(String(unassigned.id));
      }
      if (aRes.data.advisors.length > 0 && !advisorId) {
        setAdvisorId(String(aRes.data.advisors[0].id));
      }
    } catch (err) {
      setBanner({ kind: 'error', text: extractApiError(err) });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setBanner(null);
    try {
      await apiClient.post('/advisor-assignments', {
        projectId: Number(projectId),
        advisorId: Number(advisorId),
        notes: notes.trim() || undefined,
      });
      setNotes('');
      setBanner({
        kind: 'success',
        text: 'Advisor assigned successfully. Both the student team and advisor have been notified.',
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
        title="Advisor Assignments (BR-03)"
        subtitle="Advisors are assigned solely by the department coordinator with live visibility into workload utilization."
      />

      {banner && (
        <AlertBanner kind={banner.kind} message={banner.text} onDismiss={() => setBanner(null)} />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleAssign}
          className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6 space-y-4 self-start"
        >
          <h2 className="text-base font-semibold text-slate-900">Assign / Reassign Advisor</h2>
          <div>
            <label htmlFor="assign-proj" className="block text-sm font-medium text-slate-700">
              Capstone Project
            </label>
            <select
              id="assign-proj"
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.projectCode} ({p.teamName}) — {p.advisor ? `Current: ${p.advisor.fullName}` : 'Unassigned'}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="assign-adv" className="block text-sm font-medium text-slate-700">
              Faculty Advisor
            </label>
            <select
              id="assign-adv"
              value={advisorId}
              onChange={(e) => setAdvisorId(e.target.value)}
              className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            >
              {advisors.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.fullName} — {a.activeTeamCount}/{a.maxTeamCapacity} teams ({a.workload.totalCreditHours} cr)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="assign-notes" className="block text-sm font-medium text-slate-700">
              Assignment Rationale (Optional)
            </label>
            <input
              id="assign-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Matched to cryptography specialization"
              className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md"
          >
            {saving ? 'Assigning...' : 'Confirm Advisor Assignment'}
          </button>
        </form>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 text-sm font-semibold text-slate-900">
            Current Project-Advisor Roster
          </div>
          {loading ? (
            <LoadingRows rows={4} />
          ) : (
            <div className="divide-y divide-slate-200">
              {projects.map((p) => (
                <div key={p.id} className="px-5 py-3.5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-xs font-mono-tabular text-slate-500">
                      {p.projectCode} · {p.teamName}
                    </div>
                    <div className="text-sm font-medium text-slate-900 truncate">{p.title}</div>
                  </div>
                  <div className="text-right shrink-0 text-xs">
                    {p.advisor ? (
                      <div className="font-semibold text-slate-900">{p.advisor.fullName}</div>
                    ) : (
                      <div className="font-semibold text-amber-700">Unassigned</div>
                    )}
                    <div className="text-slate-500">{p.departmentCode}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ======================== EXAMINERS & CONFIDENTIAL ASSIGNMENTS (BR-06) ========================
export function AdminExaminersPage() {
  const [examiners, setExaminers] = useState<ExaminerDTO[]>([]);
  const [projects, setProjects] = useState<ProjectDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  // Assign state
  const [projectId, setProjectId] = useState('');
  const [examinerId, setExaminerId] = useState('');
  const [saving, setSaving] = useState(false);

  // New examiner modal
  const [open, setOpen] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [staffNumber, setStaffNumber] = useState('');
  const [affiliation, setAffiliation] = useState('Meridian University');
  const [specialization, setSpecialization] = useState('');
  const [isExternal, setIsExternal] = useState(false);

  const load = async () => {
    try {
      setLoading(true);
      const [eRes, pRes] = await Promise.all([
        apiClient.get<{ examiners: ExaminerDTO[] }>('/examiners'),
        apiClient.get<{ projects: ProjectDTO[] }>('/projects'),
      ]);
      setExaminers(eRes.data.examiners);
      setProjects(pRes.data.projects);
      const qualified = pRes.data.projects.filter((p) => p.defenseQualificationStatus === 'QUALIFIED');
      if (qualified.length > 0 && !projectId) {
        setProjectId(String(qualified[0].id));
      }
      if (eRes.data.examiners.length > 0 && !examinerId) {
        setExaminerId(String(eRes.data.examiners[0].id));
      }
    } catch (err) {
      setBanner({ kind: 'error', text: extractApiError(err) });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setBanner(null);
    try {
      await apiClient.post('/examiners/assign', {
        projectId: Number(projectId),
        examinerId: Number(examinerId),
      });
      setBanner({
        kind: 'success',
        text: 'Examiner assigned confidentially (hidden from students per BR-06). Examiner notified.',
      });
      await load();
    } catch (err) {
      setBanner({ kind: 'error', text: extractApiError(err) });
    } finally {
      setSaving(false);
    }
  };

  const handleCreateExaminer = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiClient.post('/examiners', {
        fullName: fullName.trim(),
        email: email.trim(),
        staffNumber: staffNumber.trim(),
        affiliation: affiliation.trim(),
        specialization: specialization.trim(),
        isExternal,
      });
      setOpen(false);
      setFullName('');
      setEmail('');
      setStaffNumber('');
      setSpecialization('');
      setBanner({ kind: 'success', text: 'Examiner registered.' });
      await load();
    } catch (err) {
      setBanner({ kind: 'error', text: extractApiError(err) });
    } finally {
      setSaving(false);
    }
  };

  const qualifiedProjects = projects.filter((p) => p.defenseQualificationStatus === 'QUALIFIED');

  return (
    <div className="space-y-6">
      <PageHeader
        title="Examiners & Confidential Assignments (BR-06)"
        subtitle="Examiner identities are restricted to Department Head and Examiners and redacted from student views before defense."
        action={
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Register Examiner</span>
          </button>
        }
      />

      {banner && (
        <AlertBanner kind={banner.kind} message={banner.text} onDismiss={() => setBanner(null)} />
      )}

      <div className="flex items-start gap-2.5 p-4 bg-white border border-slate-200 rounded-lg text-xs text-slate-700">
        <Lock className="w-4 h-4 text-blue-700 mt-0.5 shrink-0" aria-hidden="true" />
        <div>
          <span className="font-semibold text-slate-900">Confidentiality Safeguard (BR-06): </span>
          Assigning an examiner notifies only the examiner and writes an anonymized audit entry.
          Students never receive examiner identities via API or notifications.
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleAssign}
          className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6 space-y-4 self-start"
        >
          <h2 className="text-base font-semibold text-slate-900">
            Assign Examiner to Qualified Project
          </h2>
          <div>
            <label htmlFor="ex-proj" className="block text-sm font-medium text-slate-700">
              Qualified Project (BR-08)
            </label>
            <select
              id="ex-proj"
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            >
              {qualifiedProjects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.projectCode} ({p.teamName}) — {p.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="ex-pick" className="block text-sm font-medium text-slate-700">
              Examiner
            </label>
            <select
              id="ex-pick"
              value={examinerId}
              onChange={(e) => setExaminerId(e.target.value)}
              className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            >
              {examiners.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.fullName} ({e.isExternal ? 'External' : 'Internal'}) — {e.assignedProjects.length} assigned
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            disabled={saving || qualifiedProjects.length === 0}
            className="w-full px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-md"
          >
            {saving ? 'Assigning...' : 'Assign Confidential Examiner'}
          </button>
        </form>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
          {loading ? (
            <LoadingRows rows={3} />
          ) : (
            examiners.map((e) => (
              <div key={e.id} className="p-5 space-y-2">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-xs font-mono-tabular text-slate-500">
                      {e.staffNumber} · {e.isExternal ? 'External Examiner' : 'Internal Panelist'}
                    </div>
                    <div className="text-base font-semibold text-slate-900">{e.fullName}</div>
                    <div className="text-xs text-slate-600">
                      {e.affiliation} · {e.specialization}
                    </div>
                  </div>
                  <span className="text-xs font-mono-tabular font-semibold text-slate-700">
                    {e.assignedProjects.length} project(s)
                  </span>
                </div>
                {e.assignedProjects.length > 0 && (
                  <div className="pt-2 border-t border-slate-100 text-xs text-slate-600 space-y-1">
                    {e.assignedProjects.map((ap) => (
                      <div key={ap.id}>
                        <span className="font-mono-tabular font-semibold text-slate-800">
                          {ap.projectCode}
                        </span>{' '}
                        — {ap.projectTitle}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      <Modal open={open} title="Register Examiner" onClose={() => setOpen(false)}>
        <form onSubmit={handleCreateExaminer} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="new-ex-name" className="block text-sm font-medium text-slate-700">
                Full Name
              </label>
              <input
                id="new-ex-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="new-ex-id" className="block text-sm font-medium text-slate-700">
                Examiner ID
              </label>
              <input
                id="new-ex-id"
                type="text"
                required
                placeholder="EXM-215"
                value={staffNumber}
                onChange={(e) => setStaffNumber(e.target.value)}
                className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-mono-tabular"
              />
            </div>
          </div>
          <div>
            <label htmlFor="new-ex-email" className="block text-sm font-medium text-slate-700">
              Email
            </label>
            <input
              id="new-ex-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="new-ex-aff" className="block text-sm font-medium text-slate-700">
              Institution / Affiliation
            </label>
            <input
              id="new-ex-aff"
              type="text"
              required
              value={affiliation}
              onChange={(e) => setAffiliation(e.target.value)}
              className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="new-ex-spec" className="block text-sm font-medium text-slate-700">
              Specialization
            </label>
            <input
              id="new-ex-spec"
              type="text"
              required
              value={specialization}
              onChange={(e) => setSpecialization(e.target.value)}
              className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <label className="inline-flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={isExternal}
              onChange={(e) => setIsExternal(e.target.checked)}
              className="rounded border-slate-300"
            />
            <span>External / Industry Panelist</span>
          </label>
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
              {saving ? 'Registering...' : 'Register Examiner'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
