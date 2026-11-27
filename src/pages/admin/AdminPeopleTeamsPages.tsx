import React, { useEffect, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { apiClient, extractApiError } from '../../services/apiClient';
import type { Department, ProjectDTO, StudentRecord, TeamDTO } from '../../types';
import {
  AlertBanner,
  EmptyState,
  LoadingRows,
  Modal,
  PageHeader,
  StatusLabel,
} from '../../components/ui';
import { ALL_PROJECT_STATUSES, PROJECT_STATUS_LABELS, type ProjectStatus } from '../../utils/domainRules';

// ======================== STUDENTS PAGE ========================
export function AdminStudentsPage() {
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const [open, setOpen] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [studentNumber, setStudentNumber] = useState('');
  const [program, setProgram] = useState('B.Sc. Computer Science');
  const [departmentId, setDepartmentId] = useState('');
  const [gpa, setGpa] = useState('3.50');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      setLoading(true);
      const [sRes, dRes] = await Promise.all([
        apiClient.get<{ students: StudentRecord[] }>('/students'),
        apiClient.get<{ departments: Department[] }>('/departments'),
      ]);
      setStudents(sRes.data.students);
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

  const filtered = students.filter((s) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      s.fullName.toLowerCase().includes(q) ||
      s.studentNumber.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q) ||
      (s.teamName?.toLowerCase().includes(q) ?? false)
    );
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setBanner(null);
    try {
      await apiClient.post('/students', {
        fullName: fullName.trim(),
        email: email.trim(),
        studentNumber: studentNumber.trim(),
        academicYear: '2026-2027',
        program: program.trim(),
        departmentId: Number(departmentId),
        gpa: Number(gpa),
      });
      setOpen(false);
      setFullName('');
      setEmail('');
      setStudentNumber('');
      setBanner({ kind: 'success', text: 'Undergraduate student registered.' });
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
        title="Undergraduate Students"
        subtitle="Manage final-year student roster, academic standing, and capstone team assignments."
        action={
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Register Student</span>
          </button>
        }
      />

      {banner && (
        <AlertBanner kind={banner.kind} message={banner.text} onDismiss={() => setBanner(null)} />
      )}

      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search students"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, ID, email, or team..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
          />
        </div>
        <span className="text-xs font-mono-tabular text-slate-500">
          {filtered.length} of {students.length} students
        </span>
      </div>

      {loading ? (
        <LoadingRows rows={6} />
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500 bg-slate-50">
                <th className="py-3 px-4 font-medium">Student ID</th>
                <th className="py-3 px-4 font-medium">Name &amp; Email</th>
                <th className="py-3 px-4 font-medium">Department / Program</th>
                <th className="py-3 px-4 font-medium text-right">GPA</th>
                <th className="py-3 px-4 font-medium">Assigned Team</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filtered.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-mono-tabular text-xs font-semibold text-slate-800">
                    {s.studentNumber}
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-medium text-slate-900">{s.fullName}</div>
                    <div className="text-xs font-mono-tabular text-slate-500">{s.email}</div>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-700">
                    <div>{s.departmentName}</div>
                    <div className="text-slate-500">{s.program}</div>
                  </td>
                  <td className="py-3 px-4 text-right font-mono-tabular text-xs font-semibold text-slate-900">
                    {s.gpa.toFixed(2)}
                  </td>
                  <td className="py-3 px-4 text-xs">
                    {s.teamName ? (
                      <span className="font-medium text-slate-900">
                        {s.teamCode} · {s.teamName}
                      </span>
                    ) : (
                      <span className="text-amber-700 font-medium">Unassigned</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={open}
        title="Register Final-Year Student"
        subtitle="Creates a student portal account with bcrypt-hashed initial credentials."
        onClose={() => setOpen(false)}
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="stu-name" className="block text-sm font-medium text-slate-700">
                Full Name
              </label>
              <input
                id="stu-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="stu-num" className="block text-sm font-medium text-slate-700">
                Student Number
              </label>
              <input
                id="stu-num"
                type="text"
                required
                placeholder="UG-2023-0601"
                value={studentNumber}
                onChange={(e) => setStudentNumber(e.target.value)}
                className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-mono-tabular"
              />
            </div>
          </div>
          <div>
            <label htmlFor="stu-email" className="block text-sm font-medium text-slate-700">
              University Email
            </label>
            <input
              id="stu-email"
              type="email"
              required
              placeholder="student@meridian.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="stu-dept" className="block text-sm font-medium text-slate-700">
                Department
              </label>
              <select
                id="stu-dept"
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
              <label htmlFor="stu-prog" className="block text-sm font-medium text-slate-700">
                Program
              </label>
              <input
                id="stu-prog"
                type="text"
                required
                value={program}
                onChange={(e) => setProgram(e.target.value)}
                className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="stu-gpa" className="block text-sm font-medium text-slate-700">
                GPA
              </label>
              <input
                id="stu-gpa"
                type="number"
                step="0.01"
                min={0}
                max={4}
                required
                value={gpa}
                onChange={(e) => setGpa(e.target.value)}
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
              {saving ? 'Registering...' : 'Register Student'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// ======================== TEAMS PAGE (BR-01: 3-4 STUDENTS) ========================
export function AdminTeamsPage() {
  const [teams, setTeams] = useState<TeamDTO[]>([]);
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const [open, setOpen] = useState(false);
  const [teamName, setTeamName] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [selectedStudentIds, setSelectedStudentIds] = useState<number[]>([]);
  const [initialTitle, setInitialTitle] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      setLoading(true);
      const [tRes, sRes, dRes] = await Promise.all([
        apiClient.get<{ teams: TeamDTO[] }>('/teams'),
        apiClient.get<{ students: StudentRecord[] }>('/students'),
        apiClient.get<{ departments: Department[] }>('/departments'),
      ]);
      setTeams(tRes.data.teams);
      setStudents(sRes.data.students);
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

  const unassignedStudents = students.filter((s) => !s.teamId);

  const toggleStudent = (id: number) => {
    setFormError(null);
    setSelectedStudentIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (selectedStudentIds.length < 3 || selectedStudentIds.length > 4) {
      setFormError(
        `BR-01 violation: Every final-year project team must contain 3 to 4 students (currently selected: ${selectedStudentIds.length}).`
      );
      return;
    }
    setSaving(true);
    try {
      await apiClient.post('/teams', {
        name: teamName.trim(),
        academicYear: '2026-2027',
        departmentId: Number(departmentId),
        studentIds: selectedStudentIds,
        initialProjectTitle: initialTitle.trim() || undefined,
      });
      setOpen(false);
      setTeamName('');
      setInitialTitle('');
      setSelectedStudentIds([]);
      setBanner({ kind: 'success', text: 'Project team formed and initialized.' });
      await load();
    } catch (err) {
      setFormError(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Project Teams"
        subtitle="BR-01 enforced: Every undergraduate final-year project team must contain strictly 3–4 students."
        action={
          <button
            type="button"
            onClick={() => {
              setFormError(null);
              setOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Create Project Team</span>
          </button>
        }
      />

      {banner && (
        <AlertBanner kind={banner.kind} message={banner.text} onDismiss={() => setBanner(null)} />
      )}

      {loading ? (
        <LoadingRows rows={4} />
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
          {teams.map((t) => (
            <div key={t.id} className="p-6 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono-tabular font-semibold text-slate-800">
                      {t.teamCode}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{t.departmentName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">{t.memberCount} students (BR-01 valid)</span>
                  </div>
                  <h3 className="mt-1 text-base font-bold text-slate-900">{t.name}</h3>
                  {t.project && (
                    <div className="mt-0.5 text-sm text-slate-700">
                      {t.project.projectCode}: {t.project.title}
                    </div>
                  )}
                </div>
                {t.project && <StatusLabel status={t.project.status} />}
              </div>

              <div className="flex flex-wrap gap-x-6 gap-y-1.5 pt-2 border-t border-slate-100 text-xs text-slate-600">
                {t.members.map((m) => (
                  <span key={m.studentId}>
                    <span className="font-medium text-slate-900">{m.fullName}</span> (
                    <span className="font-mono-tabular">{m.studentNumber}</span> · {m.roleInTeam})
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={open}
        title="Create Project Team (BR-01)"
        subtitle="Select strictly 3 to 4 unassigned undergraduate students to form a new capstone team."
        onClose={() => setOpen(false)}
      >
        <form onSubmit={handleCreateTeam} className="space-y-4">
          {formError && <AlertBanner kind="error" message={formError} />}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="team-name" className="block text-sm font-medium text-slate-700">
                Team Name
              </label>
              <input
                id="team-name"
                type="text"
                required
                placeholder="e.g., Team Horizon"
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="team-dept" className="block text-sm font-medium text-slate-700">
                Department
              </label>
              <select
                id="team-dept"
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
          </div>

          <div>
            <label htmlFor="team-proj-title" className="block text-sm font-medium text-slate-700">
              Preliminary Project Title (Optional)
            </label>
            <input
              id="team-proj-title"
              type="text"
              value={initialTitle}
              onChange={(e) => setInitialTitle(e.target.value)}
              placeholder="Optional working title prior to formal proposal..."
              className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-sm font-medium text-slate-700 mb-1.5">
              <span>Select Unassigned Students (3–4 required)</span>
              <span className="font-mono-tabular text-xs text-blue-700">
                Selected: {selectedStudentIds.length} / 3–4
              </span>
            </div>
            {unassignedStudents.length === 0 ? (
              <p className="text-xs text-amber-700">
                All registered students are already assigned to teams. Register new students first.
              </p>
            ) : (
              <div className="border border-slate-200 rounded-md divide-y divide-slate-100 max-h-52 overflow-y-auto">
                {unassignedStudents.map((s) => (
                  <label
                    key={s.id}
                    className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm hover:bg-slate-50 cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={selectedStudentIds.includes(s.id)}
                        onChange={() => toggleStudent(s.id)}
                        className="rounded border-slate-300"
                      />
                      <span className="font-medium text-slate-900">{s.fullName}</span>
                      <span className="font-mono-tabular text-xs text-slate-500">
                        {s.studentNumber}
                      </span>
                    </span>
                    <span className="text-xs text-slate-500">{s.departmentCode}</span>
                  </label>
                ))}
              </div>
            )}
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
              {saving ? 'Creating Team...' : 'Create Team'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// ======================== PROJECTS MANAGEMENT PAGE ========================
export function AdminProjectsPage() {
  const [projects, setProjects] = useState<ProjectDTO[]>([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const [editing, setEditing] = useState<ProjectDTO | null>(null);
  const [nextStatus, setNextStatus] = useState<ProjectStatus>('IN_PROGRESS');
  const [nextTitle, setNextTitle] = useState('');
  const [overrideTransition, setOverrideTransition] = useState(false);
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

  const filtered = projects.filter((p) => {
    if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      p.title.toLowerCase().includes(q) ||
      p.projectCode.toLowerCase().includes(q) ||
      p.teamName.toLowerCase().includes(q)
    );
  });

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setBanner(null);
    try {
      await apiClient.put(`/projects/${editing.id}/status`, {
        status: nextStatus,
        title: nextTitle.trim(),
        overrideTransition,
      });
      setEditing(null);
      setBanner({ kind: 'success', text: 'Project status and title updated.' });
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
        title="Final-Year Projects"
        subtitle="Manage project titles, enforce configurable 16-state workflow transitions, and monitor completion."
      />

      {banner && (
        <AlertBanner kind={banner.kind} message={banner.text} onDismiss={() => setBanner(null)} />
      )}

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search projects"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by project code, title, or team..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
          />
        </div>
        <select
          aria-label="Filter by project status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
        >
          <option value="ALL">All Statuses</option>
          {ALL_PROJECT_STATUSES.map((st) => (
            <option key={st} value={st}>
              {PROJECT_STATUS_LABELS[st]}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <LoadingRows rows={4} />
      ) : filtered.length === 0 ? (
        <EmptyState title="No matching projects" description="Adjust your search or status filter." />
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500 bg-slate-50">
                <th className="py-3 px-4 font-medium">Project &amp; Team</th>
                <th className="py-3 px-4 font-medium">Advisor</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium">Qualification</th>
                <th className="py-3 px-4 font-medium text-right">Progress</th>
                <th className="py-3 px-4 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="py-3.5 px-4">
                    <div className="text-xs font-mono-tabular font-semibold text-slate-600">
                      {p.projectCode} · {p.teamName} ({p.departmentCode})
                    </div>
                    <div className="font-medium text-slate-900 mt-0.5">{p.title}</div>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-700">
                    {p.advisor?.fullName ?? <span className="text-amber-700">Unassigned</span>}
                  </td>
                  <td className="py-3.5 px-4">
                    <StatusLabel status={p.status} />
                  </td>
                  <td className="py-3.5 px-4">
                    <StatusLabel status={p.defenseQualificationStatus} />
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono-tabular font-semibold text-slate-900">
                    {p.progressPercentage}%
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(p);
                        setNextStatus(p.status);
                        setNextTitle(p.title);
                        setOverrideTransition(false);
                      }}
                      className="text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap"
                    >
                      Manage
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={Boolean(editing)}
        title={`Manage ${editing?.projectCode ?? ''}`}
        subtitle="Update official title or advance project status along the workflow."
        onClose={() => setEditing(null)}
      >
        <form onSubmit={handleUpdate} className="space-y-4">
          <div>
            <label htmlFor="edit-proj-title" className="block text-sm font-medium text-slate-700">
              Official Project Title
            </label>
            <input
              id="edit-proj-title"
              type="text"
              required
              minLength={5}
              value={nextTitle}
              onChange={(e) => setNextTitle(e.target.value)}
              className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="edit-proj-status" className="block text-sm font-medium text-slate-700">
              Lifecycle Status
            </label>
            <select
              id="edit-proj-status"
              value={nextStatus}
              onChange={(e) => setNextStatus(e.target.value as ProjectStatus)}
              className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            >
              {ALL_PROJECT_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {PROJECT_STATUS_LABELS[st]}
                </option>
              ))}
            </select>
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-slate-600">
            <input
              type="checkbox"
              checked={overrideTransition}
              onChange={(e) => setOverrideTransition(e.target.checked)}
              className="rounded border-slate-300"
            />
            <span>Department Head administrative override (bypass strict state transition check)</span>
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md"
            >
              {saving ? 'Updating...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
