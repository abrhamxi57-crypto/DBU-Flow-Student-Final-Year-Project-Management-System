import React from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { useAuth, getRoleHomePath } from '../context/AuthContext';

export function PublicLayout() {
  const { user } = useAuth();
  const location = useLocation();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <Link
            to="/"
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Meridian Capstone
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <Link
              to="/"
              className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 ${
                location.pathname === '/' ? 'text-slate-900 underline underline-offset-8' : ''
              }`}
            >
              Overview
            </Link>
            <Link
              to="/#workflow"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Lifecycle
            </Link>
            <Link
              to="/about"
              className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 ${
                location.pathname === '/about' ? 'text-slate-900 underline underline-offset-8' : ''
              }`}
            >
              About
            </Link>
            <Link
              to="/about#governance"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Governance
            </Link>
          </nav>

          <div className="flex items-center shrink-0">
            {user ? (
              <Link
                to={getRoleHomePath(user.role)}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                Open Portal
              </Link>
            ) : (
              <Link
                to="/login"
                className="px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="bg-white border-t border-slate-200 mt-16">
        <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
          <div>
            Meridian University · School of Engineering &amp; Computing · Undergraduate Final-Year Project Supervision System
          </div>
          <div className="flex items-center gap-6">
            <Link to="/about" className="hover:text-slate-900 whitespace-nowrap">
              Academic Policy &amp; Scope
            </Link>
            <Link to="/login" className="hover:text-slate-900 whitespace-nowrap">
              Portal Access
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
