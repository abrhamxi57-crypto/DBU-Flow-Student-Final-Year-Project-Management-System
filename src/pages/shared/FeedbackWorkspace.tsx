import React, { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiClient, extractApiError } from '../../services/apiClient';
import type { FeedbackDTO, ProjectDTO } from '../../types';
import { AlertBanner, EmptyState, formatDate, LoadingRows, Modal, PageHeader } from '../../components/ui';

export function FeedbackWorkspace() {
  const { user } = useAuth();
  const [items, setItems] = useState<FeedbackDTO[]>([]);
  const [projects, setProjects] = useState<ProjectDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const [open, setOpen] = useState(false);
  const [projectId, setProjectId] = useState('');
  const [category, setCategory] = useState('PROGRESS');
  const [content, setContent] = useState('');
  const [actionRequired, setActionRequired] = useState(false);
  const [saving, setSaving] = useState(false);

  const canCreate = user?.role !== 'STUDENT';

  const load = async () => {
    try {
      setLoading(true);
      const [fbRes, projRes] = await Promise.all([
        apiClient.get<{ feedback: FeedbackDTO[] }>('/feedback'),
        apiClient.get<{ projects: ProjectDTO[] }>('/projects'),
      ]);
      setItems(fbRes.data.feedback);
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
      await apiClient.post('/feedback', {
        projectId: Number(projectId),
        category,
        content: content.trim(),
        actionRequired,
      });
      setOpen(false);
      setContent('');
      setActionRequired(false);
      setBanner({ kind: 'success', text: 'Feedback recorded and team notified.' });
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
        title="Advisor & Review Feedback"
        subtitle="Chronological feedback record across proposals, deliverables, milestones, and defense preparation."
        action={
          canCreate && projects.length > 0 ? (
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Add Feedback</span>
            </button>
          ) : null
        }
      />

      {banner && (
        <AlertBanner kind={banner.kind} message={banner.text} onDismiss={() => setBanner(null)} />
      )}

      {loading ? (
        <LoadingRows rows={4} />
      ) : items.length === 0 ? (
        <EmptyState
          title="No feedback recorded"
          description="Written reviews and supervision comments will appear here once posted."
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
          {items.map((item) => (
            <div key={item.id} className="p-6 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono-tabular font-semibold text-slate-700">
                    {item.projectCode}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-slate-800">{item.authorName}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.authorRole.replace(/_/g, ' ')}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.category}</span>
                </div>
                <div className="flex items-center gap-3">
                  {item.actionRequired && (
                    <span className="font-semibold text-amber-700">Revision Requested</span>
                  )}
                  <span className="font-mono-tabular">{formatDate(item.createdAt)}</span>
                </div>
              </div>
              <div className="text-xs text-slate-500">{item.projectTitle}</div>
              <p className="text-sm text-slate-800 leading-relaxed pt-1">{item.content}</p>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={open}
        title="Submit Project Feedback"
        subtitle="Students in the team will receive an in-app notification."
        onClose={() => setOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="fb-project" className="block text-sm font-medium text-slate-700">
              Project
            </label>
            <select
              id="fb-project"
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
            <label htmlFor="fb-category" className="block text-sm font-medium text-slate-700">
              Category
            </label>
            <select
              id="fb-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="PROPOSAL">Proposal</option>
              <option value="DOCUMENT">Document</option>
              <option value="PROGRESS">Progress</option>
              <option value="DEFENSE">Defense</option>
              <option value="GENERAL">General</option>
            </select>
          </div>
          <div>
            <label htmlFor="fb-content" className="block text-sm font-medium text-slate-700">
              Feedback Comments
            </label>
            <textarea
              id="fb-content"
              rows={4}
              required
              minLength={5}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write detailed academic and technical feedback..."
              className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <label className="inline-flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={actionRequired}
              onChange={(e) => setActionRequired(e.target.checked)}
              className="rounded border-slate-300"
            />
            <span>Flag as Revision Required</span>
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
              {saving ? 'Submitting...' : 'Post Feedback'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
