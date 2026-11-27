import React from 'react';
import { AlertCircle, CheckCircle2, Clock, Info, X, XCircle } from 'lucide-react';
import { PROJECT_STATUS_LABELS, type ProjectStatus } from '../utils/domainRules';

// Clean unboxed semantic status label (strictly zero pill enclosures or pulsing dots)
export function StatusLabel({ status }: { status: string }) {
  const normalized = status.toUpperCase();
  const display =
    (PROJECT_STATUS_LABELS as Record<string, string>)[normalized] ||
    normalized
      .split('_')
      .map((w) => w.charAt(0) + w.slice(1).toLowerCase())
      .join(' ');

  let colorClass = 'text-slate-700';
  let Icon = Clock;

  if (
    [
      'APPROVED',
      'PROPOSAL_APPROVED',
      'QUALIFIED',
      'QUALIFIED_FOR_DEFENSE',
      'PASSED',
      'PASS',
      'COMPLETED',
      'DEFENSE_COMPLETED',
      'ACTIVE',
    ].includes(normalized)
  ) {
    colorClass = 'text-emerald-700';
    Icon = CheckCircle2;
  } else if (
    [
      'REJECTED',
      'PROPOSAL_REJECTED',
      'NOT_QUALIFIED',
      'FAILED',
      'FAIL',
      'CANCELLED',
      'OVERLOADED',
    ].includes(normalized)
  ) {
    colorClass = 'text-red-700';
    Icon = XCircle;
  } else if (
    [
      'UNDER_REVIEW',
      'PROPOSAL_UNDER_REVIEW',
      'REVISION_REQUIRED',
      'REVIEW_REQUIRED',
      'PENDING',
      'AWAITING_DEFENSE_QUALIFICATION',
      'PASS_WITH_MINOR_REVISIONS',
      'PASS_WITH_MAJOR_REVISIONS',
      'RESCHEDULED',
    ].includes(normalized)
  ) {
    colorClass = 'text-amber-700';
    Icon = AlertCircle;
  } else if (
    ['DEFENSE_SCHEDULED', 'SCHEDULED', 'ADVISOR_ASSIGNED', 'IN_PROGRESS', 'SUBMITTED', 'PROPOSAL_SUBMITTED'].includes(
      normalized
    )
  ) {
    colorClass = 'text-blue-700';
    Icon = Info;
  }

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${colorClass}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{display}</span>
    </span>
  );
}

export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 text-balance">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-600 max-w-3xl">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0 flex items-center gap-2">{action}</div>}
    </div>
  );
}

export function StatMetric({
  label,
  value,
  note,
  tone = 'default',
}: {
  label: string;
  value: string | number;
  note?: string;
  tone?: 'default' | 'positive' | 'warning' | 'danger' | 'accent';
}) {
  const valueTone =
    tone === 'positive'
      ? 'text-emerald-700'
      : tone === 'warning'
      ? 'text-amber-700'
      : tone === 'danger'
      ? 'text-red-700'
      : tone === 'accent'
      ? 'text-blue-700'
      : 'text-slate-900';

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-5">
      <div className="text-xs font-medium text-slate-500">{label}</div>
      <div className={`mt-2 text-2xl font-bold font-mono-tabular tracking-tight ${valueTone}`}>
        {value}
      </div>
      {note && <div className="mt-1.5 text-xs text-slate-500">{note}</div>}
    </div>
  );
}

export function AlertBanner({
  kind = 'info',
  message,
  onDismiss,
}: {
  kind?: 'info' | 'success' | 'warning' | 'error';
  message: string;
  onDismiss?: () => void;
}) {
  const styles =
    kind === 'success'
      ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
      : kind === 'warning'
      ? 'bg-amber-50/70 border-amber-200 text-amber-900'
      : kind === 'error'
      ? 'bg-red-50/70 border-red-200 text-red-900'
      : 'bg-slate-50 border-slate-200 text-slate-800';

  const Icon =
    kind === 'success'
      ? CheckCircle2
      : kind === 'error'
      ? XCircle
      : kind === 'warning'
      ? AlertCircle
      : Info;

  return (
    <div
      role={kind === 'error' ? 'alert' : 'status'}
      className={`flex items-start justify-between gap-3 px-4 py-3 text-sm border rounded-lg ${styles}`}
    >
      <div className="flex items-start gap-2.5">
        <Icon className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
        <span>{message}</span>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="text-current opacity-60 hover:opacity-100 p-0.5"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="bg-white border border-slate-200 rounded-lg px-6 py-12 text-center">
      <h3 className="text-base font-semibold text-slate-900">{title}</h3>
      <p className="mt-1.5 text-sm text-slate-600 max-w-md mx-auto">{description}</p>
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}

export function LoadingRows({ rows = 4 }: { rows?: number }) {
  return (
    <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="px-5 py-4 flex items-center justify-between gap-4">
          <div className="h-4 bg-slate-200/70 rounded w-1/3" />
          <div className="h-4 bg-slate-100 rounded w-1/4" />
          <div className="h-4 bg-slate-100 rounded w-1/6" />
        </div>
      ))}
    </div>
  );
}

export function Modal({
  open,
  title,
  subtitle,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-lg w-full max-w-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-slate-200">
          <div>
            <h2 id="modal-title" className="text-lg font-semibold text-slate-900">
              {title}
            </h2>
            {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${title} dialog`}
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  return iso.slice(0, 10);
}

export function formatProjectStatus(status: ProjectStatus | string): string {
  return (PROJECT_STATUS_LABELS as Record<string, string>)[status] ?? status;
}
