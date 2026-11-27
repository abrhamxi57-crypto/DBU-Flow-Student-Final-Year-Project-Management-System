import React, { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { apiClient, extractApiError } from '../../services/apiClient';
import type { ProgressDTO, ProjectDTO } from '../../types';
import { AlertBanner, EmptyState, formatDate, LoadingRows, Modal, PageHeader, StatusLabel } from '../../components/ui';

export function ProgressWorkspace() {
  const [records, setRecords] = useState<ProgressDTO[]>([]);
  const [projects, setProjects] = useState<ProjectDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const [open, setOpen] = useState(false);
  const [projectId, setProjectId] = useState('');
  const [milestoneTitle, setMilestoneTitle] = useState('');
  const [completionPercent, setCompletionPercent] = useState('80');
  const [summary, setSummary] = useState('');
  const [blockers, setBlockers] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      setLoading(true);
      const [prRes, projRes] = await Promise.all([
        apiClient.get<{ progressRecords: ProgressDTO[] }>('/progress'),
        apiClient.get<{ projects: ProjectDTO[] }>('/projects'),
      ]);
      setRecords(prRes.data.progressRecords);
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
      await apiClient.post('/progress', {
        projectId: Number(projectId),
        milestoneTitle: milestoneTitle.trim(),
        completionPercent: Number(completionPercent),
        summary: summary.trim(),
        blockers: blockers.trim() || null,
      });
      setOpen(false);
      setMilestoneTitle('');
      setSummary('');
      setBlockers('');
      setBanner({ kind: 'success', text: 'Progress milestone logged and project completion updated.' });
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
        title="Project Progress Monitoring"
        subtitle="Milestone completion tracking across supervised final-year projects."
        action={
          projects.length > 0 ? (
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Log Progress Update</span>
            </button>
          ) : null
        }
      />

      {banner && (
        <AlertBanner kind={banner.kind} message={banner.text} onDismiss={() => setBanner(null)} />
      )}

      {!loading && projects.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
          {projects.map((p) => (
            <div key={p.id} className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="font-mono-tabular font-semibold text-slate-700">
                    {p.projectCode}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{p.teamName}</span>
                  <span aria-hidden="true">·</span>
                  <StatusLabel status={p.status} />
                </div>
                <div className="mt-1 text-sm font-semibold text-slate-900 truncate">{p.title}</div>
              </div>
              <div className="w-full sm:w-56 shrink-0">
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-slate-500">Overall Completion</span>
                  <span className="font-mono-tabular font-semibold text-slate-900">
                    {p.progressPercentage}%
                  </span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-700 transition-all"
                    style={{ width: `${Math.min(100, Math.max(0, p.progressPercentage))}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {loading ? (
        <LoadingRows rows={4} />
      ) : records.length === 0 ? (
        <EmptyState
          title="No progress milestones logged yet"
          description="Record milestone updates to maintain a structured progress timeline for defense qualification."
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
          {records.map((r) => (
            <div key={r.id} className="p-6 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <div className="flex items-center gap-2">
                  <span className="font-mono-tabular font-semibold text-slate-700">
                    {r.projectCode}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Recorded by {r.recordedByName}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular">{formatDate(r.recordedAt)}</span>
                </div>
                <span className="font-mono-tabular font-semibold text-blue-700">
                  {r.completionPercent}% complete
                </span>
              </div>
              <h3 className="text-sm font-semibold text-slate-900">{r.milestoneTitle}</h3>
              <p className="text-sm text-slate-700 leading-relaxed">{r.summary}</p>
              {r.blockers && (
                <div className="text-xs text-amber-800 pt-1">Blockers: {r.blockers}</div>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal
        open={open}
        title="Log Progress Milestone"
        subtitle="Updates the project completion percentage and appends to the supervision timeline."
        onClose={() => setOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="prog-proj" className="block text-sm font-medium text-slate-700">
              Project
            </label>
            <select
              id="prog-proj"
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
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label htmlFor="prog-title" className="block text-sm font-medium text-slate-700">
                Milestone Title
              </label>
              <input
                id="prog-title"
                type="text"
                required
                value={milestoneTitle}
                onChange={(e) => setMilestoneTitle(e.target.value)}
                placeholder="e.g., Integration Testing & Chapter 4 Draft"
                className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="prog-pct" className="block text-sm font-medium text-slate-700">
                Completion (%)
              </label>
              <input
                id="prog-pct"
                type="number"
                min={0}
                max={100}
                required
                value={completionPercent}
                onChange={(e) => setCompletionPercent(e.target.value)}
                className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-mono-tabular"
              />
            </div>
          </div>
          <div>
            <label htmlFor="prog-summary" className="block text-sm font-medium text-slate-700">
              Summary of Work Completed
            </label>
            <textarea
              id="prog-summary"
              rows={3}
              required
              minLength={5}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="prog-blockers" className="block text-sm font-medium text-slate-700">
              Blockers / Risks (Optional)
            </label>
            <input
              id="prog-blockers"
              type="text"
              value={blockers}
              onChange={(e) => setBlockers(e.target.value)}
              placeholder="None or describe open dependency..."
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
              {saving ? 'Saving...' : 'Save Progress'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
