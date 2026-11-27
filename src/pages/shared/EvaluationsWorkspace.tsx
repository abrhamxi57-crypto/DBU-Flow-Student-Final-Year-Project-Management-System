import React, { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiClient, extractApiError } from '../../services/apiClient';
import type { EvaluationDTO, ProjectDTO } from '../../types';
import {
  AlertBanner,
  EmptyState,
  formatDate,
  LoadingRows,
  Modal,
  PageHeader,
  StatusLabel,
} from '../../components/ui';

export function EvaluationsWorkspace({
  defaultOpenForm = false,
  title = 'Evaluations & Final Results',
}: {
  defaultOpenForm?: boolean;
  title?: string;
}) {
  const { user } = useAuth();
  const [evaluations, setEvaluations] = useState<EvaluationDTO[]>([]);
  const [projects, setProjects] = useState<ProjectDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const [open, setOpen] = useState(defaultOpenForm);
  const [projectId, setProjectId] = useState('');
  const [technicalScore, setTechnicalScore] = useState('88');
  const [documentationScore, setDocumentationScore] = useState('86');
  const [presentationScore, setPresentationScore] = useState('90');
  const [recommendation, setRecommendation] = useState('PASS');
  const [comments, setComments] = useState('');
  const [saving, setSaving] = useState(false);

  const canEvaluate = user?.role !== 'STUDENT';

  const load = async () => {
    try {
      setLoading(true);
      const [evRes, projRes] = await Promise.all([
        apiClient.get<{ evaluations: EvaluationDTO[] }>('/evaluations'),
        apiClient.get<{ projects: ProjectDTO[] }>('/projects'),
      ]);
      setEvaluations(evRes.data.evaluations);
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
      const res = await apiClient.post<{ letterGrade: string }>('/evaluations', {
        projectId: Number(projectId),
        technicalScore: Number(technicalScore),
        documentationScore: Number(documentationScore),
        presentationScore: Number(presentationScore),
        recommendation,
        comments: comments.trim(),
      });
      setOpen(false);
      setComments('');
      setBanner({
        kind: 'success',
        text: `Evaluation submitted (Weighted Grade: ${res.data.letterGrade}). Audit log updated.`,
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
        subtitle="Structured rubric assessment (45% Technical · 30% Documentation · 25% Presentation — configurable in Settings pending stakeholder confirmation)."
        action={
          canEvaluate && projects.length > 0 ? (
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Submit Evaluation</span>
            </button>
          ) : null
        }
      />

      {banner && (
        <AlertBanner kind={banner.kind} message={banner.text} onDismiss={() => setBanner(null)} />
      )}

      {loading ? (
        <LoadingRows rows={4} />
      ) : evaluations.length === 0 ? (
        <EmptyState
          title="No evaluations recorded yet"
          description="Advisor and examiner rubric evaluations will appear here once submitted."
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
          {evaluations.map((ev) => (
            <div key={ev.id} className="p-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono-tabular font-semibold text-slate-700">
                      {ev.projectCode}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-slate-800">{ev.evaluatorName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{ev.evaluatorRole.replace(/_/g, ' ')}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">{formatDate(ev.submittedAt)}</span>
                  </div>
                  <h3 className="mt-1 text-base font-semibold text-slate-900">{ev.projectTitle}</h3>
                </div>
                <div className="text-right">
                  <div className="text-xl font-bold font-mono-tabular text-slate-900">
                    {ev.totalScore.toFixed(2)} / 100
                  </div>
                  <StatusLabel status={ev.recommendation} />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4 py-3 border-y border-slate-100 text-xs">
                <div>
                  <span className="text-slate-500">Technical Execution</span>
                  <div className="mt-0.5 font-mono-tabular font-semibold text-slate-900">
                    {ev.technicalScore} / 100
                  </div>
                </div>
                <div>
                  <span className="text-slate-500">Documentation</span>
                  <div className="mt-0.5 font-mono-tabular font-semibold text-slate-900">
                    {ev.documentationScore} / 100
                  </div>
                </div>
                <div>
                  <span className="text-slate-500">Defense Presentation</span>
                  <div className="mt-0.5 font-mono-tabular font-semibold text-slate-900">
                    {ev.presentationScore} / 100
                  </div>
                </div>
              </div>

              <p className="text-sm text-slate-700 leading-relaxed">{ev.comments}</p>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={open}
        title="Submit Rubric Evaluation"
        subtitle="Scores are weighted automatically per departmental policy."
        onClose={() => setOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="eval-proj" className="block text-sm font-medium text-slate-700">
              Project
            </label>
            <select
              id="eval-proj"
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.projectCode} ({p.teamName}) — {p.title}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="eval-tech" className="block text-sm font-medium text-slate-700">
                Technical (0–100)
              </label>
              <input
                id="eval-tech"
                type="number"
                min={0}
                max={100}
                step="0.5"
                required
                value={technicalScore}
                onChange={(e) => setTechnicalScore(e.target.value)}
                className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-mono-tabular"
              />
            </div>
            <div>
              <label htmlFor="eval-doc" className="block text-sm font-medium text-slate-700">
                Documentation (0–100)
              </label>
              <input
                id="eval-doc"
                type="number"
                min={0}
                max={100}
                step="0.5"
                required
                value={documentationScore}
                onChange={(e) => setDocumentationScore(e.target.value)}
                className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-mono-tabular"
              />
            </div>
            <div>
              <label htmlFor="eval-pres" className="block text-sm font-medium text-slate-700">
                Presentation (0–100)
              </label>
              <input
                id="eval-pres"
                type="number"
                min={0}
                max={100}
                step="0.5"
                required
                value={presentationScore}
                onChange={(e) => setPresentationScore(e.target.value)}
                className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-mono-tabular"
              />
            </div>
          </div>
          <div>
            <label htmlFor="eval-rec" className="block text-sm font-medium text-slate-700">
              Recommendation
            </label>
            <select
              id="eval-rec"
              value={recommendation}
              onChange={(e) => setRecommendation(e.target.value)}
              className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="PASS">Pass</option>
              <option value="PASS_WITH_MINOR_REVISIONS">Pass with Minor Revisions</option>
              <option value="PASS_WITH_MAJOR_REVISIONS">Pass with Major Revisions</option>
              <option value="FAIL">Fail</option>
            </select>
          </div>
          <div>
            <label htmlFor="eval-comments" className="block text-sm font-medium text-slate-700">
              Evaluation Comments &amp; Justification
            </label>
            <textarea
              id="eval-comments"
              rows={4}
              required
              minLength={10}
              value={comments}
              onChange={(e) => setComments(e.target.value)}
              placeholder="Summarize technical merit, methodology quality, and defense Q&A performance..."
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
              {saving ? 'Submitting...' : 'Submit Evaluation'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
