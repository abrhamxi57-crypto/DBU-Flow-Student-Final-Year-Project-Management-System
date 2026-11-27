import React, { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { apiClient, extractApiError } from '../../services/apiClient';
import type { AuditLogDTO, Department, SystemSettingDTO } from '../../types';
import { AlertBanner, EmptyState, formatDate, LoadingRows, PageHeader } from '../../components/ui';
import { ALL_PROJECT_STATUSES, PROJECT_STATUS_LABELS } from '../../utils/domainRules';

const REPORT_TYPES = [
  { id: 'STUDENT_REPORT', label: 'Student Report' },
  { id: 'PROJECT_TEAM', label: 'Project Team Report' },
  { id: 'ADVISOR_WORKLOAD', label: 'Advisor Workload Report' },
  { id: 'PROJECT_PROGRESS', label: 'Project Progress Report' },
  { id: 'PROPOSAL_STATUS', label: 'Proposal Status Report' },
  { id: 'PLAGIARISM_REPORT', label: 'Plagiarism Report' },
  { id: 'DEFENSE_SCHEDULE', label: 'Defense Schedule Report' },
  { id: 'DEFENSE_RESULTS', label: 'Defense Results Report' },
  { id: 'PROJECT_COMPLETION', label: 'Project Completion Report' },
];

// ======================== REPORTS (9 TYPES + FILTERS + CSV) ========================
export function AdminReportsPage() {
  const [reportType, setReportType] = useState('PROJECT_PROGRESS');
  const [academicYear, setAcademicYear] = useState('2026-2027');
  const [departmentId, setDepartmentId] = useState('');
  const [projectStatus, setProjectStatus] = useState('');
  const [defenseStatus, setDefenseStatus] = useState('');
  const [departments, setDepartments] = useState<Department[]>([]);
  const [rows, setRows] = useState<Array<Record<string, unknown>>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiClient
      .get<{ departments: Department[] }>('/departments')
      .then((res) => setDepartments(res.data.departments))
      .catch(() => {});
  }, []);

  const fetchReport = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await apiClient.get<{ rows: Array<Record<string, unknown>> }>('/reports', {
        params: {
          type: reportType,
          academicYear: academicYear || undefined,
          departmentId: departmentId || undefined,
          projectStatus: projectStatus || undefined,
          defenseStatus: defenseStatus || undefined,
        },
      });
      setRows(res.data.rows);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [reportType, academicYear, departmentId, projectStatus, defenseStatus]);

  const exportCsv = () => {
    if (rows.length === 0) return;
    const headers = Object.keys(rows[0]);
    const csvLines = [
      headers.join(','),
      ...rows.map((r) =>
        headers
          .map((h) => `"${String(r[h] ?? '').replace(/"/g, '""')}"`)
          .join(',')
      ),
    ];
    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${reportType.toLowerCase()}_${academicYear || 'all'}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const columns = rows.length > 0 ? Object.keys(rows[0]) : [];

  const formatColumnHeader = (key: string) =>
    key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/_/g, ' ');

  const formatCellValue = (col: string, val: unknown): string => {
    if (val === null || val === undefined || val === '') return '—';
    const str = String(val);
    if (str in PROJECT_STATUS_LABELS) {
      return PROJECT_STATUS_LABELS[str as keyof typeof PROJECT_STATUS_LABELS];
    }
    if (/^[A-Z]+(?:_[A-Z]+)+$/.test(str) || ['QUALIFIED', 'PENDING', 'APPROVED', 'REJECTED', 'PASSED', 'FAILED', 'SCHEDULED', 'COMPLETED', 'ONLINE', 'PASS', 'FAIL'].includes(str)) {
      return str
        .split('_')
        .map((w) => w.charAt(0) + w.slice(1).toLowerCase())
        .join(' ');
    }
    return str;
  };

  const isMonospaceColumn = (col: string) =>
    /Code|ID|Id|Date|Time|Score|Progress|Hours|Members|Teams|Similarity|Count|Version/i.test(col);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Departmental Reports"
        subtitle="Generate and export institutional reports filtered by academic year, department, project status, or defense status."
        action={
          <button
            type="button"
            disabled={rows.length === 0}
            onClick={exportCsv}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-md whitespace-nowrap"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
        }
      />

      {error && <AlertBanner kind="error" message={error} />}

      {/* Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div>
          <label htmlFor="rep-type" className="block text-xs font-medium text-slate-600">
            Report Type
          </label>
          <select
            id="rep-type"
            value={reportType}
            onChange={(e) => setReportType(e.target.value)}
            className="mt-1 block w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm"
          >
            {REPORT_TYPES.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="rep-year" className="block text-xs font-medium text-slate-600">
            Academic Year
          </label>
          <select
            id="rep-year"
            value={academicYear}
            onChange={(e) => setAcademicYear(e.target.value)}
            className="mt-1 block w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm font-mono-tabular"
          >
            <option value="">All Years</option>
            <option value="2026-2027">2026-2027</option>
          </select>
        </div>

        <div>
          <label htmlFor="rep-dept" className="block text-xs font-medium text-slate-600">
            Department
          </label>
          <select
            id="rep-dept"
            value={departmentId}
            onChange={(e) => setDepartmentId(e.target.value)}
            className="mt-1 block w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm"
          >
            <option value="">All Departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="rep-pstat" className="block text-xs font-medium text-slate-600">
            Project Status
          </label>
          <select
            id="rep-pstat"
            value={projectStatus}
            onChange={(e) => setProjectStatus(e.target.value)}
            className="mt-1 block w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm"
          >
            <option value="">Any Status</option>
            {ALL_PROJECT_STATUSES.map((st) => (
              <option key={st} value={st}>
                {PROJECT_STATUS_LABELS[st]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="rep-dstat" className="block text-xs font-medium text-slate-600">
            Defense Status
          </label>
          <select
            id="rep-dstat"
            value={defenseStatus}
            onChange={(e) => setDefenseStatus(e.target.value)}
            className="mt-1 block w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm"
          >
            <option value="">Any Defense Status</option>
            <option value="SCHEDULED">Scheduled</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>
      </div>

      {loading ? (
        <LoadingRows rows={5} />
      ) : rows.length === 0 ? (
        <EmptyState
          title="No records match the selected filters"
          description="Try broadening your academic year, department, or status criteria."
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500 bg-slate-50">
                {columns.map((col) => (
                  <th key={col} className="py-3 px-4 font-medium whitespace-nowrap">
                    {formatColumnHeader(col)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {rows.map((row, idx) => (
                <tr key={idx} className="hover:bg-slate-50">
                  {columns.map((col) => (
                    <td
                      key={col}
                      className={`py-3 px-4 text-xs text-slate-800 ${
                        isMonospaceColumn(col) ? 'font-mono-tabular whitespace-nowrap' : ''
                      }`}
                    >
                      {formatCellValue(col, row[col])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ======================== AUDIT TRAIL (SECTION 19) ========================
export function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiClient
      .get<{ auditLogs: AuditLogDTO[] }>('/audit-logs')
      .then((res) => setLogs(res.data.auditLogs))
      .catch((err) => setError(extractApiError(err)))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Governance Audit Trail"
        subtitle="Immutable record of critical academic actions including proposal decisions, advisor assignments, examiner allocations, and evaluations."
      />

      {error && <AlertBanner kind="error" message={error} />}

      {loading ? (
        <LoadingRows rows={6} />
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500 bg-slate-50">
                <th className="py-3 px-4 font-medium">Date</th>
                <th className="py-3 px-4 font-medium">Actor</th>
                <th className="py-3 px-4 font-medium">Action</th>
                <th className="py-3 px-4 font-medium">Entity</th>
                <th className="py-3 px-4 font-medium">Change Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {logs.map((l) => (
                <tr key={l.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-mono-tabular text-xs text-slate-600 whitespace-nowrap">
                    {formatDate(l.createdAt)}
                  </td>
                  <td className="py-3 px-4 text-xs">
                    <div className="font-medium text-slate-900">{l.actorName}</div>
                    <div className="text-slate-500">{l.actorRole}</div>
                  </td>
                  <td className="py-3 px-4 font-mono-tabular text-xs font-semibold text-slate-800">
                    {l.action}
                  </td>
                  <td className="py-3 px-4 font-mono-tabular text-xs text-slate-600">
                    {l.entityType} #{l.entityId}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-700">
                    {l.previousValue && (
                      <span className="text-slate-500">From: {l.previousValue} → </span>
                    )}
                    <span>{l.newValue ?? '—'}</span>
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

// ======================== SETTINGS & STAKEHOLDER TODOS (SECTION 22) ========================
export function AdminSettingsPage() {
  const [settings, setSettings] = useState<SystemSettingDTO[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get<{ settings: SystemSettingDTO[] }>('/settings');
      setSettings(res.data.settings);
      const map: Record<string, string> = {};
      for (const s of res.data.settings) {
        map[s.settingKey] = s.settingValue;
      }
      setDrafts(map);
    } catch (err) {
      setBanner({ kind: 'error', text: extractApiError(err) });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async (settingKey: string) => {
    setSavingKey(settingKey);
    setBanner(null);
    try {
      await apiClient.put(`/settings/${settingKey}`, {
        settingValue: drafts[settingKey],
      });
      setBanner({ kind: 'success', text: `Policy setting "${settingKey}" updated and audited.` });
      await load();
    } catch (err) {
      setBanner({ kind: 'error', text: extractApiError(err) });
    } finally {
      setSavingKey(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Departmental Policy Settings & Stakeholder Clarification Registry"
        subtitle="Ambiguous preliminary requirements (Section 22) are modeled as configurable runtime policies rather than hardcoded assumptions."
      />

      {banner && (
        <AlertBanner kind={banner.kind} message={banner.text} onDismiss={() => setBanner(null)} />
      )}

      {loading ? (
        <LoadingRows rows={6} />
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
          {settings.map((s) => (
            <div key={s.id} className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
              <div className="lg:col-span-7">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span>{s.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular">{s.settingKey}</span>
                  {s.requiresStakeholderClarification && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-amber-700">
                        TODO — Requires stakeholder clarification
                      </span>
                    </>
                  )}
                </div>
                <div className="mt-1 text-sm font-semibold text-slate-900">{s.label}</div>
                <p className="mt-0.5 text-xs text-slate-600">{s.notes}</p>
              </div>
              <div className="lg:col-span-5 flex items-center gap-2">
                <input
                  type="text"
                  aria-label={s.label}
                  value={drafts[s.settingKey] ?? ''}
                  onChange={(e) =>
                    setDrafts((prev) => ({ ...prev, [s.settingKey]: e.target.value }))
                  }
                  className="flex-1 rounded-md border border-slate-300 px-3 py-1.5 text-sm font-mono-tabular"
                />
                <button
                  type="button"
                  disabled={savingKey === s.settingKey}
                  onClick={() => handleSave(s.settingKey)}
                  className="px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap"
                >
                  {savingKey === s.settingKey ? 'Saving...' : 'Save'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
