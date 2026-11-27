import React, { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { apiClient, extractApiError } from '../../services/apiClient';
import type { DefenseDTO, DefenseRoomDTO, ExaminerDTO, ProjectDTO } from '../../types';
import {
  AlertBanner,
  EmptyState,
  LoadingRows,
  Modal,
  PageHeader,
  StatusLabel,
} from '../../components/ui';

// ======================== DEFENSE SCHEDULING (BR-08, BR-10, SEC 18) ========================
export function AdminDefensesPage() {
  const [defenses, setDefenses] = useState<DefenseDTO[]>([]);
  const [projects, setProjects] = useState<ProjectDTO[]>([]);
  const [rooms, setRooms] = useState<DefenseRoomDTO[]>([]);
  const [examiners, setExaminers] = useState<ExaminerDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const [open, setOpen] = useState(false);
  const [projectId, setProjectId] = useState('');
  const [defenseDate, setDefenseDate] = useState('2026-12-10');
  const [startTime, setStartTime] = useState('11:00');
  const [endTime, setEndTime] = useState('12:00');
  const [mode, setMode] = useState<'IN_PERSON' | 'ONLINE'>('IN_PERSON');
  const [roomId, setRoomId] = useState('');
  const [onlineMeetingLink, setOnlineMeetingLink] = useState('https://meet.meridian.edu/defense-room');
  const [examinerId, setExaminerId] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      setLoading(true);
      const [dRes, pRes, rRes, eRes] = await Promise.all([
        apiClient.get<{ defenses: DefenseDTO[] }>('/defenses'),
        apiClient.get<{ projects: ProjectDTO[] }>('/projects'),
        apiClient.get<{ rooms: DefenseRoomDTO[] }>('/rooms'),
        apiClient.get<{ examiners: ExaminerDTO[] }>('/examiners'),
      ]);
      setDefenses(dRes.data.defenses);
      setProjects(pRes.data.projects);
      setRooms(rRes.data.rooms);
      setExaminers(eRes.data.examiners);

      const qual = pRes.data.projects.filter((p) => p.defenseQualificationStatus === 'QUALIFIED');
      if (qual.length > 0 && !projectId) {
        const unscheduled = qual.find((p) => p.status !== 'DEFENSE_SCHEDULED') ?? qual[0];
        setProjectId(String(unscheduled.id));
      }
      if (rRes.data.rooms.length > 0 && !roomId) {
        setRoomId(String(rRes.data.rooms[0].id));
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

  const handleSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      await apiClient.post('/defenses', {
        projectId: Number(projectId),
        defenseDate,
        startTime,
        endTime,
        mode,
        roomId: mode === 'IN_PERSON' ? Number(roomId) : null,
        onlineMeetingLink: mode === 'ONLINE' ? onlineMeetingLink.trim() : null,
        examinerId: examinerId ? Number(examinerId) : null,
        notes: notes.trim() || null,
      });
      setOpen(false);
      setNotes('');
      setBanner({
        kind: 'success',
        text: 'Defense scheduled without room or examiner conflicts. Team notified.',
      });
      await load();
    } catch (err) {
      setFormError(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleMarkCompleted = async (id: number) => {
    try {
      await apiClient.put(`/defenses/${id}/status`, { status: 'COMPLETED' });
      setBanner({ kind: 'success', text: 'Defense marked as COMPLETED.' });
      await load();
    } catch (err) {
      setBanner({ kind: 'error', text: extractApiError(err) });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Defense Scheduling & Mode Allocation"
        subtitle="Enforces advisor qualification (BR-08), IN_PERSON room vs ONLINE meeting link (BR-10), and overlapping room/examiner conflict detection."
        action={
          <button
            type="button"
            onClick={() => {
              setFormError(null);
              setOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Schedule Defense</span>
          </button>
        }
      />

      {banner && (
        <AlertBanner kind={banner.kind} message={banner.text} onDismiss={() => setBanner(null)} />
      )}

      {loading ? (
        <LoadingRows rows={4} />
      ) : defenses.length === 0 ? (
        <EmptyState
          title="No defenses scheduled yet"
          description="Schedule qualified final-year projects for in-person or online defense."
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500 bg-slate-50">
                <th className="py-3 px-4 font-medium">Project &amp; Team</th>
                <th className="py-3 px-4 font-medium">Date &amp; Time</th>
                <th className="py-3 px-4 font-medium">Mode &amp; Venue</th>
                <th className="py-3 px-4 font-medium">Assigned Examiner (Confidential)</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {defenses.map((d) => (
                <tr key={d.id} className="hover:bg-slate-50">
                  <td className="py-3.5 px-4">
                    <div className="text-xs font-mono-tabular font-semibold text-slate-600">
                      {d.projectCode} · {d.teamName}
                    </div>
                    <div className="font-medium text-slate-900">{d.projectTitle}</div>
                  </td>
                  <td className="py-3.5 px-4 font-mono-tabular text-xs text-slate-800 whitespace-nowrap">
                    <div>{d.defenseDate}</div>
                    <div className="text-slate-600">
                      {d.startTime} – {d.endTime}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-700">
                    <div className="font-semibold text-slate-900">
                      {d.mode === 'IN_PERSON' ? 'In-Person' : 'Online'}
                    </div>
                    <div>
                      {d.mode === 'IN_PERSON'
                        ? `${d.roomCode ?? 'TBA'} (${d.building ?? ''})`
                        : d.onlineMeetingLink}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-700">
                    {d.examiners.length > 0
                      ? d.examiners.map((e) => e.fullName).join(', ')
                      : 'Unassigned'}
                  </td>
                  <td className="py-3.5 px-4">
                    <StatusLabel status={d.status} />
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    {d.status === 'SCHEDULED' && (
                      <button
                        type="button"
                        onClick={() => handleMarkCompleted(d.id)}
                        className="text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap"
                      >
                        Mark Completed
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={open}
        title="Schedule Capstone Defense"
        subtitle="Automatically checks for overlapping room bookings and simultaneous examiner assignments."
        onClose={() => setOpen(false)}
      >
        <form onSubmit={handleSchedule} className="space-y-4">
          {formError && <AlertBanner kind="error" message={formError} />}

          <div>
            <label htmlFor="def-proj" className="block text-sm font-medium text-slate-700">
              Project (Must be QUALIFIED per BR-08)
            </label>
            <select
              id="def-proj"
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.projectCode} ({p.teamName}) — [{p.defenseQualificationStatus}] {p.title}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="def-date" className="block text-sm font-medium text-slate-700">
                Defense Date
              </label>
              <input
                id="def-date"
                type="date"
                required
                value={defenseDate}
                onChange={(e) => setDefenseDate(e.target.value)}
                className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-mono-tabular"
              />
            </div>
            <div>
              <label htmlFor="def-start" className="block text-sm font-medium text-slate-700">
                Start Time
              </label>
              <input
                id="def-start"
                type="time"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-mono-tabular"
              />
            </div>
            <div>
              <label htmlFor="def-end" className="block text-sm font-medium text-slate-700">
                End Time
              </label>
              <input
                id="def-end"
                type="time"
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-mono-tabular"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Defense Mode (BR-10)
            </label>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md w-fit">
              <button
                type="button"
                onClick={() => setMode('IN_PERSON')}
                className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors ${
                  mode === 'IN_PERSON'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                In-Person (Room Required)
              </button>
              <button
                type="button"
                onClick={() => setMode('ONLINE')}
                className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors ${
                  mode === 'ONLINE'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Online (Meeting Link)
              </button>
            </div>
          </div>

          {mode === 'IN_PERSON' ? (
            <div>
              <label htmlFor="def-room" className="block text-sm font-medium text-slate-700">
                Allocated Defense Room
              </label>
              <select
                id="def-room"
                value={roomId}
                onChange={(e) => setRoomId(e.target.value)}
                className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              >
                {rooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.roomCode} — {r.building} (Cap {r.capacity})
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div>
              <label htmlFor="def-link" className="block text-sm font-medium text-slate-700">
                Online Meeting URL
              </label>
              <input
                id="def-link"
                type="url"
                required
                value={onlineMeetingLink}
                onChange={(e) => setOnlineMeetingLink(e.target.value)}
                placeholder="https://meet.meridian.edu/defense-session"
                className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-mono-tabular"
              />
            </div>
          )}

          <div>
            <label htmlFor="def-examiner" className="block text-sm font-medium text-slate-700">
              Assign Examiner (Optional — Confidential per BR-06)
            </label>
            <select
              id="def-examiner"
              value={examinerId}
              onChange={(e) => setExaminerId(e.target.value)}
              className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="">Use existing project examiner assignment</option>
              {examiners.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.fullName} ({e.affiliation})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="def-notes" className="block text-sm font-medium text-slate-700">
              Schedule Notes (Optional)
            </label>
            <input
              id="def-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Bring live prototype demo hardware 15 min prior"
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
              {saving ? 'Scheduling...' : 'Confirm Defense Slot'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// ======================== DEFENSE ROOMS PAGE ========================
export function AdminRoomsPage() {
  const [rooms, setRooms] = useState<DefenseRoomDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const [open, setOpen] = useState(false);
  const [roomCode, setRoomCode] = useState('');
  const [building, setBuilding] = useState('');
  const [capacity, setCapacity] = useState('24');
  const [equipment, setEquipment] = useState('4K Projector, Audio System, Whiteboard');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get<{ rooms: DefenseRoomDTO[] }>('/rooms');
      setRooms(res.data.rooms);
    } catch (err) {
      setBanner({ kind: 'error', text: extractApiError(err) });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiClient.post('/rooms', {
        roomCode: roomCode.trim(),
        building: building.trim(),
        capacity: Number(capacity),
        equipment: equipment.trim(),
      });
      setOpen(false);
      setRoomCode('');
      setBuilding('');
      setBanner({ kind: 'success', text: 'Defense room added.' });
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
        title="Defense Rooms"
        subtitle="Campus seminar rooms and auditoriums available for in-person final-year project defenses (BR-10)."
        action={
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add Room</span>
          </button>
        }
      />

      {banner && (
        <AlertBanner kind={banner.kind} message={banner.text} onDismiss={() => setBanner(null)} />
      )}

      {loading ? (
        <LoadingRows rows={3} />
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500 bg-slate-50">
                <th className="py-3 px-4 font-medium">Room Code</th>
                <th className="py-3 px-4 font-medium">Building</th>
                <th className="py-3 px-4 font-medium text-right">Capacity</th>
                <th className="py-3 px-4 font-medium">Equipment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {rooms.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="py-3.5 px-4 font-mono-tabular font-semibold text-slate-900">
                    {r.roomCode}
                  </td>
                  <td className="py-3.5 px-4 text-slate-800">{r.building}</td>
                  <td className="py-3.5 px-4 text-right font-mono-tabular text-slate-800">
                    {r.capacity} seats
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-600">{r.equipment}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={open} title="Add Defense Room" onClose={() => setOpen(false)}>
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="rm-code" className="block text-sm font-medium text-slate-700">
                Room Code
              </label>
              <input
                id="rm-code"
                type="text"
                required
                placeholder="ENG-405"
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value)}
                className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-mono-tabular"
              />
            </div>
            <div>
              <label htmlFor="rm-cap" className="block text-sm font-medium text-slate-700">
                Seating Capacity
              </label>
              <input
                id="rm-cap"
                type="number"
                min={4}
                max={300}
                required
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-mono-tabular"
              />
            </div>
          </div>
          <div>
            <label htmlFor="rm-bldg" className="block text-sm font-medium text-slate-700">
              Building Name
            </label>
            <input
              id="rm-bldg"
              type="text"
              required
              placeholder="Engineering Hall"
              value={building}
              onChange={(e) => setBuilding(e.target.value)}
              className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="rm-eq" className="block text-sm font-medium text-slate-700">
              AV Equipment
            </label>
            <input
              id="rm-eq"
              type="text"
              required
              value={equipment}
              onChange={(e) => setEquipment(e.target.value)}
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
              {saving ? 'Adding...' : 'Add Room'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
