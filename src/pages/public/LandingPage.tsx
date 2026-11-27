import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Lock, ShieldCheck, Users } from 'lucide-react';
import { apiClient } from '../../services/apiClient';

interface OverviewData {
  institution: string;
  faculty: string;
  academicYear: string;
  metrics: {
    departments: number;
    activeTeams: number;
    capstoneProjects: number;
    facultyAdvisors: number;
  };
}

const LIFECYCLE_STAGES = [
  {
    num: '01',
    title: 'Team Formation & Proposal Review',
    desc: 'Undergraduate teams of 3–4 students register, submit project titles, and retain full version history if a proposal requires revision or resubmission.',
  },
  {
    num: '02',
    title: 'Departmental Advisor Assignment',
    desc: 'Department heads assign faculty advisors with transparent visibility into teaching credit hours, supervision load, and configurable capacity limits.',
  },
  {
    num: '03',
    title: 'Supervision, Documents & Plagiarism',
    desc: 'Weekly Monday–Friday meetings, version-controlled PDF/DOCX/PPTX submissions, advisor feedback, and originality check tracking.',
  },
  {
    num: '04',
    title: 'Qualification, Anonymous Examination & Defense',
    desc: 'Advisor defense qualification gates scheduling. Examiners remain strictly hidden from students prior to defense while conflict detection guards rooms and timeslots.',
  },
];

const ROLE_SUMMARIES = [
  {
    role: 'Undergraduate Students',
    summary: 'Manage your 3–4 member team, submit proposals and versioned documents, track advisor feedback, view plagiarism status, and check defense logistics.',
  },
  {
    role: 'Faculty Advisors',
    summary: 'Supervise assigned teams, record weekly meeting minutes and follow-ups, review deliverables, monitor similarity scores, and issue defense qualification decisions.',
  },
  {
    role: 'Department Head / Coordinator',
    summary: 'Oversee all teams, balance advisor credit-hour workload, assign confidential examiners, schedule conflict-free in-person or online defenses, and export reports.',
  },
  {
    role: 'Panel Examiners',
    summary: 'Access assigned project dossiers securely, inspect final dissertations and defense details, and submit structured rubric evaluations with complete confidentiality.',
  },
];

export function LandingPage() {
  const [overview, setOverview] = useState<OverviewData | null>(null);

  useEffect(() => {
    let active = true;
    apiClient
      .get<OverviewData>('/public/overview')
      .then((res) => {
        if (active) setOverview(res.data);
      })
      .catch(() => {
        // Fallback handled gracefully
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      {/* Hero Section */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-center">
              <div className="text-xs font-medium text-slate-500">
                Meridian University · School of Engineering &amp; Computing · Academic Year{' '}
                <span className="font-mono-tabular">{overview?.academicYear ?? '2026-2027'}</span>
              </div>
              <h1 className="mt-4 font-display text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.1] text-balance">
                Student Final-Year Project Supervision Management System
              </h1>
              <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
                A unified university governance platform managing undergraduate capstone teams from
                3–4 student team formation and proposal review through weekly supervision,
                plagiarism verification, confidential examiner assignment, and final defense
                evaluation.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap"
                >
                  <span>Sign In to University Portal</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/about"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap"
                >
                  <span>Academic Policies &amp; Scope</span>
                </Link>
              </div>
            </div>

            {/* Architectural Institutional Diagram Visual (Resilient SVG/Surface Panel) */}
            <div className="lg:col-span-5 flex flex-col justify-between bg-slate-900 text-slate-100 rounded-lg p-7 border border-slate-800">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 pb-4 border-b border-slate-800">
                  <span>Institutional Governance Controls</span>
                  <span className="font-mono-tabular text-slate-300">BR-01 — BR-10</span>
                </div>

                <div className="mt-6 space-y-5">
                  <div className="flex items-start gap-3">
                    <Users className="w-4 h-4 text-blue-400 mt-0.5 shrink-0" aria-hidden="true" />
                    <div>
                      <div className="text-sm font-semibold text-white">
                        Verified 3–4 Student Capstone Teams
                      </div>
                      <p className="mt-0.5 text-xs text-slate-400 leading-relaxed">
                        Enforced server-side for undergraduate final-year projects; individual
                        thesis tracks are excluded by policy.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Lock className="w-4 h-4 text-blue-400 mt-0.5 shrink-0" aria-hidden="true" />
                    <div>
                      <div className="text-sm font-semibold text-white">
                        Pre-Defense Examiner Anonymity
                      </div>
                      <p className="mt-0.5 text-xs text-slate-400 leading-relaxed">
                        Students see defense date, time, and room or meeting link while examiner
                        identities are redacted at the API layer.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <ShieldCheck className="w-4 h-4 text-blue-400 mt-0.5 shrink-0" aria-hidden="true" />
                    <div>
                      <div className="text-sm font-semibold text-white">
                        Conflict-Free Defense Scheduling
                      </div>
                      <p className="mt-0.5 text-xs text-slate-400 leading-relaxed">
                        Automatically blocks overlapping room bookings and double-booked examiners
                        across in-person and online modes.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="w-4 h-4 text-blue-400 mt-0.5 shrink-0" aria-hidden="true" />
                    <div>
                      <div className="text-sm font-semibold text-white">
                        Immutable Audit Trail &amp; Role Isolation
                      </div>
                      <p className="mt-0.5 text-xs text-slate-400 leading-relaxed">
                        Every proposal decision, advisor assignment, qualification update, and
                        evaluation is logged with actor attribution.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-8 pt-4 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                <span>Role-Based Access Control</span>
                <span className="font-mono-tabular text-slate-300">4 Academic Portals</span>
              </div>
            </div>
          </div>

          {/* Full-width 4-column Institutional KPI Strip */}
          <div className="mt-12 pt-8 border-t border-slate-200 grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <div className="text-xs text-slate-500">Participating Departments</div>
              <div className="mt-1.5 text-2xl font-bold font-mono-tabular text-slate-900">
                {overview ? overview.metrics.departments : 3}
              </div>
              <div className="mt-0.5 text-xs text-slate-500">CS · SE · ECE</div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Registered Capstone Teams</div>
              <div className="mt-1.5 text-2xl font-bold font-mono-tabular text-slate-900">
                {overview ? overview.metrics.activeTeams : 4}
              </div>
              <div className="mt-0.5 text-xs text-slate-500">Strictly 3–4 students per team</div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Active Final-Year Projects</div>
              <div className="mt-1.5 text-2xl font-bold font-mono-tabular text-slate-900">
                {overview ? overview.metrics.capstoneProjects : 4}
              </div>
              <div className="mt-0.5 text-xs text-slate-500">Tracked across 16 lifecycle states</div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Supervising Faculty Advisors</div>
              <div className="mt-1.5 text-2xl font-bold font-mono-tabular text-slate-900">
                {overview ? overview.metrics.facultyAdvisors : 3}
              </div>
              <div className="mt-0.5 text-xs text-slate-500">Credit-hour balanced workload</div>
            </div>
          </div>
        </div>
      </section>

      {/* Workflow Section */}
      <section id="workflow" className="max-w-7xl mx-auto px-6 py-16">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            End-to-End Capstone Supervision Lifecycle
          </h2>
          <p className="mt-2 text-sm sm:text-base text-slate-600">
            Every transition from initial team formation to archived final evaluation is governed by
            explicit departmental rules and traceable status history.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
          {LIFECYCLE_STAGES.map((stage) => (
            <div key={stage.num} className="bg-white border border-slate-200 rounded-lg p-6">
              <div className="font-mono-tabular text-xs font-semibold text-blue-700">
                {stage.num}.
              </div>
              <h3 className="mt-2 font-display text-lg font-semibold text-slate-900">
                {stage.title}
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">{stage.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Role-Based Access Section */}
      <section className="bg-white border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                Four Dedicated Academic Portals
              </h2>
              <p className="mt-2 text-sm sm:text-base text-slate-600">
                Authenticated users are automatically routed to their role workspace with strict
                server-side authorization boundaries.
              </p>
            </div>
            <Link
              to="/login"
              className="text-sm font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap"
            >
              Sign in with your university account →
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {ROLE_SUMMARIES.map((item) => (
              <div key={item.role} className="border border-slate-200 rounded-lg p-5 bg-slate-50/50">
                <h3 className="font-display text-base font-semibold text-slate-900">{item.role}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.summary}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
