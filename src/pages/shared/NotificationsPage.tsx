import React, { useEffect, useState } from 'react';
import { CheckCheck } from 'lucide-react';
import { apiClient, extractApiError } from '../../services/apiClient';
import type { NotificationDTO } from '../../types';
import { AlertBanner, EmptyState, formatDate, LoadingRows, PageHeader } from '../../components/ui';

export function NotificationsPage() {
  const [items, setItems] = useState<NotificationDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get<{ notifications: NotificationDTO[] }>('/notifications');
      setItems(res.data.notifications);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const markRead = async (id: number) => {
    try {
      await apiClient.put(`/notifications/${id}/read`);
      setItems((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    } catch (err) {
      setError(extractApiError(err));
    }
  };

  const markAllRead = async () => {
    try {
      await apiClient.put('/notifications/read-all');
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch (err) {
      setError(extractApiError(err));
    }
  };

  const unreadCount = items.filter((n) => !n.isRead).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        subtitle="Real-time academic workflow alerts covering proposals, advisor assignments, feedback, plagiarism results, defense schedules, and evaluations."
        action={
          unreadCount > 0 ? (
            <button
              type="button"
              onClick={markAllRead}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md whitespace-nowrap"
            >
              <CheckCheck className="w-4 h-4" aria-hidden="true" />
              <span>Mark All Read</span>
            </button>
          ) : null
        }
      />

      {error && <AlertBanner kind="error" message={error} onDismiss={() => setError(null)} />}

      {loading ? (
        <LoadingRows rows={5} />
      ) : items.length === 0 ? (
        <EmptyState
          title="No notifications yet"
          description="Updates on your capstone projects, documents, and defense schedule will appear here."
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
          {items.map((n) => (
            <div
              key={n.id}
              className={`px-6 py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4 ${
                n.isRead ? 'bg-white' : 'bg-blue-50/40'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="font-mono-tabular">{formatDate(n.createdAt)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{n.category.replace(/_/g, ' ')}</span>
                  {!n.isRead && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-blue-700">Unread</span>
                    </>
                  )}
                </div>
                <h3 className="mt-1 text-sm font-semibold text-slate-900">{n.title}</h3>
                <p className="mt-1 text-sm text-slate-600">{n.message}</p>
              </div>
              {!n.isRead && (
                <button
                  type="button"
                  onClick={() => markRead(n.id)}
                  className="shrink-0 text-xs font-medium text-blue-700 hover:text-blue-900 whitespace-nowrap"
                >
                  Mark as read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
