import React, { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiClient, extractApiError } from '../../services/apiClient';
import type { MeetingDTO, ProjectDTO } from '../../types';
import {
  AlertBanner,
  EmptyState,
  LoadingRows,
  Modal,
  PageHeader,
  StatusLabel,
} from '../../components/ui';

export function MeetingsWorkspace() {
  const { user } = useAuth();
  const [meetings, setMeetings] = useState<MeetingDTO[]>([]);
  const [projects, setProjects] = useState<ProjectDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ kind: 'success' | 'warning' | 'error'; text: string } | null>(null);

  const [open, setOpen] = useState(false);
  const [projectId, setProjectId] = useState('');
  const [meetingDate, setMeetingDate] = useState('2026-11-25');
  const [startTime, setStartTime] = useState('14:00');
  const [durationMinutes, setDurationMinutes] = useState('30');
  const [locationOrLink, setLocationOrLink] = useState('Turing Commons, Room 312');
  const [attendees, setAttendees] = useState('');
  const [notes, setNotes] = useState('');
  const [followUpActions, setFollowUpActions] = useState('');
  const [saving, setSaving] = useState(false);

  const canRecord = user?.role === 'ADVISOR' || user?.role === 'DEPARTMENT_HEAD';

  const load = async () => {
    try {
      setLoading(true);
      const [mRes, pRes] = await Promise.all([
        apiClient.get<{ meetings: MeetingDTO[] }>('/meetings'),
        apiClient.get<{ projects: ProjectDTO[] }>('/projects'),
      ]);
      setMeetings(mRes.data.meetings);
      setProjects(pRes.data.projects);
      if (pRes.data.projects.length > 0 && !projectId) {
        const first = pRes.data.projects[0];
        setProjectId(String(first.id));
        setAttendees(first.members.map((m) => m.fullName).join(', '));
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

  const handleProjectChange = (idStr: string) => {
    setProjectId(idStr);
    const proj = projects.find((p) => String(p.id) === idStr);
    if (proj) {
      setAttendees(proj.members.map((m) => m.fullName).join(', '));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setBanner(null);
    try {
      const res = await apiClient.post<{ warning?: string | null }>('/meetings', {
        projectId: Number(projectId),
        meetingDate,
        startTime,
        durationMinutes: Number(durationMinutes),
        locationOrLink: locationOrLink.trim(),
        attendees: attendees.trim(),
        notes: notes.trim(),
        followUpActions: followUpActions.trim(),
        status: 'COMPLETED',
      });
      setOpen(false);
      setNotes('');
      setFollowUpActions('');
      setBanner({
        kind: res.data.warning ? 'warning' : 'success',
        text: res.data.warning
          ? `Meeting recorded. Note: ${res.data.warning}`
          : 'Supervision meeting logged and team notified.',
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
        title="Supervision Meetings"
        subtitle="Weekly Monday–Friday supervision logs (standard 30-minute cadence, configurable per BR-05) with attendees, notes, and follow-up actions."
        action={
          canRecord && projects.length > 0 ? (
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Record Meeting</span>
            </button>
          ) : null
        }
      />

      {banner && (
        <AlertBanner kind={banner.kind} message={banner.text} onDismiss={() => setBanner(null)} />
      )}

      {loading ? (
        <LoadingRows rows={4} />
      ) : meetings.length === 0 ? (
        <EmptyState
          title="No supervision meetings logged"
          description="Weekly advisor-team supervision sessions will appear here once recorded."
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
          {meetings.map((m) => (
            <div key={m.id} className="p-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono-tabular font-semibold text-slate-800">
                    {m.meetingDate} · {m.startTime}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular">{m.durationMinutes} min</span>
                  <span aria-hidden="true">·</span>
                  <span>{m.projectCode}</span>
                  <span aria-hidden="true">·</span>
                  <span>Advisor: {m.advisorName}</span>
                </div>
                <StatusLabel status={m.status} />
              </div>

              <div className="text-sm font-semibold text-slate-900">{m.projectTitle}</div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1 text-sm">
                <div>
                  <div className="text-xs font-medium text-slate-500">Meeting Notes</div>
                  <p className="mt-1 text-slate-700 leading-relaxed">{m.notes}</p>
                </div>
                <div>
                  <div className="text-xs font-medium text-slate-500">Follow-Up Actions</div>
                  <p className="mt-1 text-slate-700 leading-relaxed">{m.followUpActions}</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100 text-xs text-slate-500">
                <span>Attendees: {m.attendees}</span>
                <span aria-hidden="true">·</span>
                <span>Venue / Link: {m.locationOrLink}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={open}
        title="Record Supervision Meeting"
        subtitle="BR-05: Monday–Friday scheduling. Standard expected duration is 30 minutes per week."
        onClose={() => setOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="mtg-project" className="block text-sm font-medium text-slate-700">
              Project Team
            </label>
            <select
              id="mtg-project"
              value={projectId}
              onChange={(e) => handleProjectChange(e.target.value)}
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
              <label htmlFor="mtg-date" className="block text-sm font-medium text-slate-700">
                Date (Mon–Fri)
              </label>
              <input
                id="mtg-date"
                type="date"
                required
                value={meetingDate}
                onChange={(e) => setMeetingDate(e.target.value)}
                className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-mono-tabular"
              />
            </div>
            <div>
              <label htmlFor="mtg-time" className="block text-sm font-medium text-slate-700">
                Start Time
              </label>
              <input
                id="mtg-time"
                type="time"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-mono-tabular"
              />
            </div>
            <div>
              <label htmlFor="mtg-duration" className="block text-sm font-medium text-slate-700">
                Duration (min)
              </label>
              <input
                id="mtg-duration"
                type="number"
                min={5}
                max={180}
                required
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
                className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-mono-tabular"
              />
            </div>
          </div>
          <div>
            <label htmlFor="mtg-location" className="block text-sm font-medium text-slate-700">
              Room or Online Meeting Link
            </label>
            <input
              id="mtg-location"
              type="text"
              required
              value={locationOrLink}
              onChange={(e) => setLocationOrLink(e.target.value)}
              className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="mtg-attendees" className="block text-sm font-medium text-slate-700">
              Participants Present
            </label>
            <input
              id="mtg-attendees"
              type="text"
              required
              value={attendees}
              onChange={(e) => setAttendees(e.target.value)}
              className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="mtg-notes" className="block text-sm font-medium text-slate-700">
              Discussion Notes
            </label>
            <textarea
              id="mtg-notes"
              rows={3}
              required
              minLength={5}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Key progress reviewed, technical blockers discussed..."
              className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="mtg-followup" className="block text-sm font-medium text-slate-700">
              Follow-Up Actions
            </label>
            <textarea
              id="mtg-followup"
              rows={2}
              required
              minLength={3}
              value={followUpActions}
              onChange={(e) => setFollowUpActions(e.target.value)}
              placeholder="Action items expected before next weekly meeting..."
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
              {saving ? 'Recording...' : 'Save Meeting Log'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
