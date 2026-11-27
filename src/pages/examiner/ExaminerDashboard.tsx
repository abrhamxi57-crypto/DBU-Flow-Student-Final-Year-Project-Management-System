import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { apiClient, extractApiError } from '../../services/apiClient';
import type { DefenseDTO, EvaluationDTO, ProjectDTO } from '../../types';
import {
  AlertBanner,
  EmptyState,
  LoadingRows,
  PageHeader,
  StatMetric,
  StatusLabel,
} from '../../components/ui';

export function ExaminerDashboard() {
  const [projects, setProjects] = useState<ProjectDTO[]>([]);
  const [defenses, setDefenses] = useState<DefenseDTO[]>([]);
  const [evaluations, setEvaluations] = useState<EvaluationDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiClient.get<{ projects: ProjectDTO[] }>('/projects'),
      apiClient.get<{ defenses: DefenseDTO[] }>('/defenses'),
      apiClient.get<{ evaluations: EvaluationDTO[] }>('/evaluations'),
    ])
      .then(([pRes, dRes, eRes]) => {
        if (!active) return;
        setProjects(pRes.data.projects);
        setDefenses(dRes.data.defenses);
        setEvaluations(eRes.data.evaluations);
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
        <PageHeader title="Examiner Dashboard" />
        <LoadingRows rows={4} />
      </div>
    );
  }

  if (error) return <AlertBanner kind="error" message={error} />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Examiner Examination Dashboard"
        subtitle="Confidential examination portal for reviewing assigned capstone dissertations, defense sessions, and submitting rubric scores."
        action={
          <Link
            to="/examiner/evaluate"
            className="px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap"
          >
            Submit Evaluation
          </Link>
        }
      />

      <div className="flex items-start gap-2.5 p-4 bg-white border border-slate-200 rounded-lg text-xs text-slate-700">
        <Lock className="w-4 h-4 text-blue-700 mt-0.5 shrink-0" aria-hidden="true" />
        <div>
          <span className="font-semibold text-slate-900">Confidentiality Notice (BR-06): </span>
          Your identity as assigned examiner is hidden from students across all student endpoints
          prior to defense.
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatMetric label="Assigned Projects" value={projects.length} tone="accent" />
        <StatMetric label="Scheduled Defenses" value={defenses.length} />
        <StatMetric label="Evaluations Recorded" value={evaluations.length} tone="positive" />
      </div>

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">Assigned Capstone Projects</h2>
          <Link to="/examiner/projects" className="text-xs font-semibold text-blue-700 hover:underline">
            View dossiers →
          </Link>
        </div>

        {projects.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No projects assigned yet"
              description="Projects assigned to you for defense examination will appear here."
            />
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {projects.map((p) => (
              <div key={p.id} className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-mono-tabular text-slate-500">
                    {p.projectCode} · {p.teamName} · {p.departmentName}
                  </div>
                  <div className="mt-0.5 text-sm font-semibold text-slate-900">{p.title}</div>
                </div>
                <div className="flex items-center gap-4 shrink-0">
                  <StatusLabel status={p.status} />
                  <Link
                    to="/examiner/evaluate"
                    className="text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap"
                  >
                    Evaluate →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
