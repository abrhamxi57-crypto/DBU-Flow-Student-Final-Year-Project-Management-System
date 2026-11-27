import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiClient, extractApiError } from '../../services/apiClient';
import type { DefenseDTO, FeedbackDTO, MeetingDTO, ProjectDTO, ProposalDTO } from '../../types';
import {
  AlertBanner,
  EmptyState,
  formatDate,
  LoadingRows,
  PageHeader,
  StatMetric,
  StatusLabel,
} from '../../components/ui';

export function StudentDashboard() {
  const [project, setProject] = useState<ProjectDTO | null>(null);
  const [proposals, setProposals] = useState<ProposalDTO[]>([]);
  const [meetings, setMeetings] = useState<MeetingDTO[]>([]);
  const [feedback, setFeedback] = useState<FeedbackDTO[]>([]);
  const [defenses, setDefenses] = useState<DefenseDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiClient.get<{ projects: ProjectDTO[] }>('/projects'),
      apiClient.get<{ proposals: ProposalDTO[] }>('/proposals'),
      apiClient.get<{ meetings: MeetingDTO[] }>('/meetings'),
      apiClient.get<{ feedback: FeedbackDTO[] }>('/feedback'),
      apiClient.get<{ defenses: DefenseDTO[] }>('/defenses'),
    ])
      .then(([pRes, prRes, mRes, fRes, dRes]) => {
        if (!active) return;
        setProject(pRes.data.projects[0] ?? null);
        setProposals(prRes.data.proposals);
        setMeetings(mRes.data.meetings);
        setFeedback(fRes.data.feedback);
        setDefenses(dRes.data.defenses);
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
        <PageHeader title="Student Dashboard" />
        <LoadingRows rows={5} />
      </div>
    );
  }

  if (error) {
    return <AlertBanner kind="error" message={error} />;
  }

  if (!project) {
    return (
      <div className="space-y-6">
        <PageHeader title="Student Dashboard" />
        <EmptyState
          title="No project team assigned yet"
          description="Your department head will group you into a 3–4 student undergraduate final-year project team (BR-01). Check back soon."
        />
      </div>
    );
  }

  const latestProposal = proposals[0] ?? null;
  const upcomingDefense = defenses[0] ?? null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Student Capstone Dashboard"
        subtitle={`${project.projectCode} · ${project.teamName} (${project.members.length} members) · ${project.departmentName}`}
        action={
          <Link
            to="/student/documents"
            className="px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap"
          >
            Submit Document
          </Link>
        }
      />

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatMetric
          label="Project Progress"
          value={`${project.progressPercentage}%`}
          note={project.status.replace(/_/g, ' ')}
          tone="accent"
        />
        <StatMetric
          label="Defense Qualification"
          value={project.defenseQualificationStatus.replace(/_/g, ' ')}
          note={project.advisor ? `Advisor: ${project.advisor.fullName}` : 'Advisor pending'}
          tone={
            project.defenseQualificationStatus === 'QUALIFIED'
              ? 'positive'
              : project.defenseQualificationStatus === 'NOT_QUALIFIED'
              ? 'danger'
              : 'warning'
          }
        />
        <StatMetric
          label="Supervision Meetings"
          value={meetings.length}
          note="Weekly Mon–Fri logs"
        />
        <StatMetric
          label="Final Result"
          value={project.finalGrade ? `${project.finalScore} (${project.finalGrade})` : 'Pending'}
          note={upcomingDefense ? `Defense: ${upcomingDefense.defenseDate}` : 'Not yet scheduled'}
        />
      </div>

      {/* Project Summary + Defense Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-base font-semibold text-slate-900">Active Final-Year Project</h2>
            <StatusLabel status={project.status} />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900">{project.title}</h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">{project.abstract}</p>
          </div>
          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span>Domain: {project.domain}</span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span className="font-mono-tabular">Academic Year: {project.academicYear}</span>
            </div>
            <Link
              to="/student/project"
              className="text-blue-700 font-semibold hover:underline whitespace-nowrap"
            >
              View full project dossier →
            </Link>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Defense Schedule</h2>
            <Link to="/student/defense" className="text-xs font-semibold text-blue-700 hover:underline">
              Details →
            </Link>
          </div>

          {upcomingDefense ? (
            <dl className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-slate-500">Date</dt>
                <dd className="font-mono-tabular font-semibold text-slate-900">
                  {upcomingDefense.defenseDate}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Time</dt>
                <dd className="font-mono-tabular font-semibold text-slate-900">
                  {upcomingDefense.startTime} – {upcomingDefense.endTime}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Mode</dt>
                <dd className="font-medium text-slate-900">
                  {upcomingDefense.mode === 'IN_PERSON' ? 'In-Person' : 'Online'}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Venue / Link</dt>
                <dd className="font-medium text-slate-900 text-right">
                  {upcomingDefense.mode === 'IN_PERSON'
                    ? `${upcomingDefense.roomCode} (${upcomingDefense.building})`
                    : upcomingDefense.onlineMeetingLink}
                </dd>
              </div>
              <div className="pt-3 border-t border-slate-100 text-xs text-slate-500">
                Examiner Assignment:{' '}
                <span className="font-medium text-slate-700">
                  Confidential — Hidden prior to defense (BR-06)
                </span>
              </div>
            </dl>
          ) : (
            <p className="text-sm text-slate-600">
              Your defense has not been scheduled yet. Your advisor must first mark the project
              Qualified for Defense (BR-08).
            </p>
          )}
        </div>
      </div>

      {/* Proposal & Recent Feedback */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Latest Proposal Status</h2>
            <Link to="/student/proposal" className="text-xs font-semibold text-blue-700 hover:underline">
              Proposal &amp; History ({proposals.length}) →
            </Link>
          </div>
          {latestProposal ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-mono-tabular">Version v{latestProposal.versionNumber}</span>
                <StatusLabel status={latestProposal.status} />
              </div>
              <div className="text-sm font-semibold text-slate-900">{latestProposal.title}</div>
              {latestProposal.reviewComments && (
                <p className="text-xs text-slate-600 leading-relaxed">
                  Review note: {latestProposal.reviewComments}
                </p>
              )}
            </div>
          ) : (
            <p className="text-sm text-slate-600">No proposal submitted yet.</p>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Recent Feedback</h2>
            <Link to="/student/feedback" className="text-xs font-semibold text-blue-700 hover:underline">
              View all ({feedback.length}) →
            </Link>
          </div>
          {feedback.length === 0 ? (
            <p className="text-sm text-slate-600">No advisor feedback recorded yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {feedback.slice(0, 2).map((f) => (
                <div key={f.id} className="py-2.5 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="font-medium text-slate-700">{f.authorName}</span>
                    <span className="font-mono-tabular">{formatDate(f.createdAt)}</span>
                  </div>
                  <p className="mt-1 text-sm text-slate-700 line-clamp-2">{f.content}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
