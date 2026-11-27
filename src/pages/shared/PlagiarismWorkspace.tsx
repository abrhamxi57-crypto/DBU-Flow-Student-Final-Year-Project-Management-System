import React, { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiClient, extractApiError } from '../../services/apiClient';
import type { PlagiarismCheckDTO, ProjectDTO } from '../../types';
import {
  AlertBanner,
  EmptyState,
  LoadingRows,
  Modal,
  PageHeader,
  StatusLabel,
} from '../../components/ui';

export function PlagiarismWorkspace() {
  const { user } = useAuth();
  const [checks, setChecks] = useState<PlagiarismCheckDTO[]>([]);
  const [projects, setProjects] = useState<ProjectDTO[]>([]);
  const [maxAllowed, setMaxAllowed] = useState(20);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const [open, setOpen] = useState(false);
  const [projectId, setProjectId] = useState('');
  const [documentLabel, setDocumentLabel] = useState('');
  const [checkDate, setCheckDate] = useState('2026-11-25');
  const [similarityPercent, setSimilarityPercent] = useState('12.5');
  const [reportReference, setReportReference] = useState('SIM-2026-0901');
  const [providerName, setProviderName] = useState('Turnitin Institutional Connector (Manual Log)');
  const [visibleToStudents, setVisibleToStudents] = useState(true);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const canRecord = user?.role === 'ADVISOR' || user?.role === 'DEPARTMENT_HEAD';

  const load = async () => {
    try {
      setLoading(true);
      const [plagRes, projRes] = await Promise.all([
        apiClient.get<{
          plagiarismChecks: PlagiarismCheckDTO[];
          thresholdConfig: { maxAllowedPercent: number };
        }>('/plagiarism-checks'),
        apiClient.get<{ projects: ProjectDTO[] }>('/projects'),
      ]);
      setChecks(plagRes.data.plagiarismChecks);
      setMaxAllowed(plagRes.data.thresholdConfig?.maxAllowedPercent ?? 20);
      setProjects(projRes.data.projects);
      if (projRes.data.projects.length > 0 && !projectId) {
        setProjectId(String(projRes.data.projects[0].id));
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setBanner(null);
    try {
      await apiClient.post('/plagiarism-checks', {
        projectId: Number(projectId),
        documentLabel: documentLabel.trim(),
        checkDate,
        similarityPercent: Number(similarityPercent),
        reportReference: reportReference.trim(),
        providerName: providerName.trim(),
        visibleToStudents,
        notes: notes.trim() || null,
      });
      setOpen(false);
      setDocumentLabel('');
      setNotes('');
      setBanner({ kind: 'success', text: 'Plagiarism check recorded.' });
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
        title="Plagiarism Checking Module"
        subtitle={`Pluggable originality verification log (BR-09). Provisional threshold: <= ${maxAllowed}% (configurable in Settings — TODO stakeholder confirmation).`}
        action={
          canRecord && projects.length > 0 ? (
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Record Plagiarism Result</span>
            </button>
          ) : null
        }
      />

      {banner && (
        <AlertBanner kind={banner.kind} message={banner.text} onDismiss={() => setBanner(null)} />
      )}

      {loading ? (
        <LoadingRows rows={4} />
      ) : checks.length === 0 ? (
        <EmptyState
          title="No plagiarism checks recorded"
          description="Similarity reports logged by advisors or departmental coordinators will appear here."
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500 bg-slate-50">
                <th className="py-3 px-4 font-medium">Project &amp; Document</th>
                <th className="py-3 px-4 font-medium">Check Date</th>
                <th className="py-3 px-4 font-medium text-right">Similarity</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium">Report Ref</th>
                <th className="py-3 px-4 font-medium">Checked By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {checks.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="py-3.5 px-4">
                    <div className="text-xs font-mono-tabular font-semibold text-slate-700">
                      {c.projectCode}
                    </div>
                    <div className="font-medium text-slate-900">{c.documentLabel}</div>
                    {c.notes && <div className="text-xs text-slate-500 mt-0.5">{c.notes}</div>}
                  </td>
                  <td className="py-3.5 px-4 font-mono-tabular text-xs text-slate-700">
                    {c.checkDate}
                  </td>
                  <td className="py-3.5 px-4 font-mono-tabular font-semibold text-right text-slate-900">
                    {c.similarityPercent.toFixed(1)}%
                  </td>
                  <td className="py-3.5 px-4">
                    <StatusLabel status={c.status} />
                  </td>
                  <td className="py-3.5 px-4 font-mono-tabular text-xs text-slate-700">
                    <div>{c.reportReference}</div>
                    <div className="text-slate-500 font-sans">{c.providerName}</div>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-600">
                    <div>{c.checkedByName}</div>
                    <div className="text-slate-400">
                      {c.visibleToStudents ? 'Visible to team' : 'Staff only'}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={open}
        title="Record Plagiarism Check Result"
        subtitle="BR-09 manual entry interface ready for external similarity provider integration."
        onClose={() => setOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="plag-project" className="block text-sm font-medium text-slate-700">
              Project
            </label>
            <select
              id="plag-project"
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.projectCode} — {p.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="plag-doc" className="block text-sm font-medium text-slate-700">
              Checked Document Filename / Label
            </label>
            <input
              id="plag-doc"
              type="text"
              required
              value={documentLabel}
              onChange={(e) => setDocumentLabel(e.target.value)}
              placeholder="e.g., Solis_Final_Report_v2.pdf"
              className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="plag-date" className="block text-sm font-medium text-slate-700">
                Check Date
              </label>
              <input
                id="plag-date"
                type="date"
                required
                value={checkDate}
                onChange={(e) => setCheckDate(e.target.value)}
                className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-mono-tabular"
              />
            </div>
            <div>
              <label htmlFor="plag-pct" className="block text-sm font-medium text-slate-700">
                Similarity Percentage (%)
              </label>
              <input
                id="plag-pct"
                type="number"
                step="0.1"
                min={0}
                max={100}
                required
                value={similarityPercent}
                onChange={(e) => setSimilarityPercent(e.target.value)}
                className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-mono-tabular"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="plag-ref" className="block text-sm font-medium text-slate-700">
                Report Reference ID
              </label>
              <input
                id="plag-ref"
                type="text"
                required
                value={reportReference}
                onChange={(e) => setReportReference(e.target.value)}
                className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-mono-tabular"
              />
            </div>
            <div>
              <label htmlFor="plag-provider" className="block text-sm font-medium text-slate-700">
                Checking Provider / Service
              </label>
              <input
                id="plag-provider"
                type="text"
                required
                value={providerName}
                onChange={(e) => setProviderName(e.target.value)}
                className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label htmlFor="plag-notes" className="block text-sm font-medium text-slate-700">
              Notes
            </label>
            <textarea
              id="plag-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional assessment remarks..."
              className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <label className="inline-flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={visibleToStudents}
              onChange={(e) => setVisibleToStudents(e.target.checked)}
              className="rounded border-slate-300"
            />
            <span>Permit student team to view this plagiarism result</span>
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
              {saving ? 'Recording...' : 'Save Check Result'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
