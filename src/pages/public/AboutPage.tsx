import React from 'react';
import { Link } from 'react-router-dom';

const BUSINESS_RULES = [
  {
    code: 'BR-01',
    title: 'Team Size Constraint',
    detail:
      'Every undergraduate final-year project team must contain at least 3 and at most 4 unique students. Teams outside this range are rejected at both UI and API layers.',
  },
  {
    code: 'BR-02',
    title: 'Undergraduate Capstone Scope',
    detail:
      'The platform exclusively administers team-based Undergraduate Final-Year Projects. Individual graduate thesis tracks are out of scope.',
  },
  {
    code: 'BR-03 & BR-04',
    title: 'Departmental Advisor Assignment & Workload',
    detail:
      'Only the Department Head/Coordinator may assign advisors. Workload combines lecture teaching credit hours with configurable per-team supervision credit equivalents.',
  },
  {
    code: 'BR-05',
    title: 'Weekly Supervision Meetings',
    detail:
      'Meetings are recorded Monday through Friday with an expected 30-minute weekly cadence. Duration flexibility is configurable by departmental policy.',
  },
  {
    code: 'BR-06',
    title: 'Examiner Confidentiality',
    detail:
      'Assigned examiners are strictly hidden from students prior to the defense. Students receive defense date, time, and room or meeting link while examiner fields are redacted server-side.',
  },
  {
    code: 'BR-07 & BR-08',
    title: 'Proposal Resubmission & Defense Qualification',
    detail:
      'Rejected proposals remain preserved in project history while teams submit a revised title. Advisors issue explicit PENDING, QUALIFIED, or NOT_QUALIFIED decisions gating defense scheduling.',
  },
  {
    code: 'BR-09 & BR-10',
    title: 'Plagiarism Module & Defense Modes',
    detail:
      'Originality results are logged through a pluggable interface ready for external Turnitin/iThenticate connectors. Defenses support IN_PERSON (allocated room) or ONLINE (meeting URL) modes with automated room and examiner conflict checks.',
  },
];

const STAKEHOLDER_TODOS = [
  'Exact university maximum plagiarism similarity percentage threshold',
  'Remediation workflow when an advisor marks a team NOT_QUALIFIED for defense',
  'Exact credit-hour equivalence formula for advisor supervision workload',
  'Formal examiner assignment authority (Department Head vs Examination Committee)',
  'Maximum projects an examiner may evaluate within a single academic term',
  'Standardized defense slot duration and maximum defenses per day',
  'Whether examiner names may be disclosed to students after defense completion',
  'Official rubric criteria weights (Technical / Documentation / Presentation)',
  'Retake or deferral policy when a team fails the final defense',
  'Policy for team membership modifications or title changes after approval',
  'Institutional standard video-conferencing platform for online defenses',
];

export function AboutPage() {
  return (
    <div className="max-w-5xl mx-auto px-6 py-14 space-y-14">
      <div className="border-b border-slate-200 pb-8">
        <div className="text-xs font-medium text-slate-500">
          Academic Governance Documentation · Meridian University
        </div>
        <h1 className="mt-3 font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
          About the Final-Year Project Supervision System
        </h1>
        <p className="mt-4 text-base text-slate-600 leading-relaxed max-w-3xl">
          Designed for the School of Engineering &amp; Computing, Meridian Capstone replaces manual
          spreadsheets and fragmented email threads with a single auditable, role-isolated system of
          record for undergraduate final-year project supervision.
        </p>
      </div>

      <section id="governance" className="space-y-6">
        <h2 className="font-display text-2xl font-bold text-slate-900">
          Enforced Institutional Business Rules
        </h2>
        <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
          {BUSINESS_RULES.map((rule) => (
            <div key={rule.code} className="p-6 grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-3">
                <div className="font-mono-tabular text-xs font-semibold text-blue-700">
                  {rule.code}
                </div>
                <div className="mt-1 text-sm font-semibold text-slate-900">{rule.title}</div>
              </div>
              <div className="md:col-span-9 text-sm text-slate-600 leading-relaxed">
                {rule.detail}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-2xl font-bold text-slate-900">
          Configurable Policies Pending Stakeholder Confirmation
        </h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          Rather than hard-coding unconfirmed academic policies, the following items are stored as
          runtime-configurable settings in the Department Head Settings panel and explicitly tagged{' '}
          <span className="font-mono-tabular text-xs font-semibold text-amber-800">
            TODO — Requires stakeholder clarification
          </span>
          :
        </p>
        <div className="bg-white border border-slate-200 rounded-lg p-6">
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2.5 text-sm text-slate-700 list-disc pl-5">
            {STAKEHOLDER_TODOS.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </section>

      <div className="flex items-center justify-between pt-6 border-t border-slate-200">
        <Link to="/" className="text-sm font-medium text-slate-600 hover:text-slate-900">
          ← Back to Overview
        </Link>
        <Link
          to="/login"
          className="px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors"
        >
          Sign In to Portal
        </Link>
      </div>
    </div>
  );
}
