import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, LogIn } from 'lucide-react';
import { getRoleHomePath, useAuth } from '../../context/AuthContext';
import { AlertBanner } from '../../components/ui';

const DEMO_ACCOUNTS = [
  {
    roleLabel: 'Department Head / Coordinator',
    name: 'Dr. Evelyn Brooks',
    email: 'head@meridian.edu',
    pass: 'MeridianHead2026!',
    scope: 'Full departmental oversight, teams, workload, scheduling, reports & settings',
  },
  {
    roleLabel: 'Faculty Advisor',
    name: 'Dr. Marcus Chen',
    email: 'advisor.chen@meridian.edu',
    pass: 'MeridianAdv2026!',
    scope: 'Assigned teams, document review, meetings, plagiarism & defense qualification',
  },
  {
    roleLabel: 'Undergraduate Student',
    name: 'Maya Patel (Team Orion)',
    email: 'maya.patel@meridian.edu',
    pass: 'MeridianStu2026!',
    scope: '4-student team, rejected & approved proposal history, uploads, anonymous defense view',
  },
  {
    roleLabel: 'Panel Examiner',
    name: 'Dr. Amara Okafor',
    email: 'examiner.okafor@meridian.edu',
    pass: 'MeridianExam2026!',
    scope: 'Confidentially assigned projects, dissertation access & evaluation rubric',
  },
];

export function LoginPage() {
  const { loginWithPassword, loginWithGoogle } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Please enter both your university email and password.');
      return;
    }
    setSubmitting(true);
    try {
      const user = await loginWithPassword(email.trim(), password);
      navigate(getRoleHomePath(user.role), { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setGoogleSubmitting(true);
    try {
      const user = await loginWithGoogle();
      navigate(getRoleHomePath(user.role), { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google Sign-In failed.');
    } finally {
      setGoogleSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-6 py-14">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Login Form */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-7">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            <Lock className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
            <span>Role-Based University Authentication</span>
          </div>
          <h1 className="mt-2 font-display text-2xl font-bold text-slate-900">
            Sign in to Meridian Capstone
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Use your institutional credentials or Google University SSO to access your role portal.
          </p>

          {error && (
            <div className="mt-5">
              <AlertBanner kind="error" message={error} onDismiss={() => setError(null)} />
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <div>
              <label htmlFor="login-email" className="block text-sm font-medium text-slate-700">
                University Email
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@meridian.edu"
                className="mt-1.5 block w-full rounded-md border border-slate-300 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
              />
            </div>

            <div>
              <label htmlFor="login-password" className="block text-sm font-medium text-slate-700">
                Password
              </label>
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="mt-1.5 block w-full rounded-md border border-slate-300 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-md transition-colors"
            >
              <LogIn className="w-4 h-4" aria-hidden="true" />
              <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-slate-200">
            <button
              type="button"
              disabled={googleSubmitting}
              onClick={handleGoogleSignIn}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-60 rounded-md transition-colors"
            >
              <span>{googleSubmitting ? 'Connecting to Google...' : 'Continue with Google SSO'}</span>
            </button>
          </div>
        </div>

        {/* Seeded Test Accounts Reference */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-7">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Default University Test Accounts
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            Select any account below to fill the login form and inspect each role portal with live
            PostgreSQL data.
          </p>

          <div className="mt-5 divide-y divide-slate-200 border-t border-slate-200">
            {DEMO_ACCOUNTS.map((acct) => (
              <div key={acct.email} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-blue-700">{acct.roleLabel}</div>
                  <div className="text-sm font-semibold text-slate-900 mt-0.5">{acct.name}</div>
                  <div className="text-xs font-mono-tabular text-slate-600 mt-0.5">
                    {acct.email} · {acct.pass}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">{acct.scope}</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEmail(acct.email);
                    setPassword(acct.pass);
                    setError(null);
                  }}
                  className="shrink-0 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap"
                >
                  Use Account
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
