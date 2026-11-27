import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { apiClient, extractApiError } from '../../services/apiClient';
import { AlertBanner, PageHeader } from '../../components/ui';

export function ProfilePage() {
  const { user, refreshProfile } = useAuth();
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [officeLocation, setOfficeLocation] = useState(user?.officeLocation ?? '');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  if (!user) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      await apiClient.put('/auth/profile', {
        phone: phone.trim() || null,
        officeLocation: officeLocation.trim() || null,
      });
      await refreshProfile();
      setMessage({ kind: 'success', text: 'Profile contact details updated.' });
    } catch (err) {
      setMessage({ kind: 'error', text: extractApiError(err) });
    } finally {
      setSaving(false);
    }
  };

  const roleDetails = user.roleDetails ?? {};

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader
        title="Account Profile"
        subtitle="Institutional identity, role assignment, and contact details."
      />

      {message && (
        <AlertBanner
          kind={message.kind}
          message={message.text}
          onDismiss={() => setMessage(null)}
        />
      )}

      <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
        <h2 className="text-base font-semibold text-slate-900">Academic Record</h2>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <dt className="text-xs text-slate-500">Full Name</dt>
            <dd className="mt-0.5 font-medium text-slate-900">{user.fullName}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">University Email</dt>
            <dd className="mt-0.5 font-mono-tabular text-slate-900">{user.email}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Assigned Role</dt>
            <dd className="mt-0.5 font-medium text-slate-900">{user.role.replace(/_/g, ' ')}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Department</dt>
            <dd className="mt-0.5 font-medium text-slate-900">
              {user.departmentName ?? 'School of Engineering & Computing'}
            </dd>
          </div>
          {typeof roleDetails.studentNumber === 'string' && (
            <div>
              <dt className="text-xs text-slate-500">Student Number</dt>
              <dd className="mt-0.5 font-mono-tabular text-slate-900">
                {roleDetails.studentNumber}
              </dd>
            </div>
          )}
          {typeof roleDetails.program === 'string' && (
            <div>
              <dt className="text-xs text-slate-500">Degree Program</dt>
              <dd className="mt-0.5 font-medium text-slate-900">{roleDetails.program}</dd>
            </div>
          )}
          {typeof roleDetails.staffNumber === 'string' && (
            <div>
              <dt className="text-xs text-slate-500">Staff / Examiner Number</dt>
              <dd className="mt-0.5 font-mono-tabular text-slate-900">
                {roleDetails.staffNumber}
              </dd>
            </div>
          )}
          {typeof roleDetails.specialization === 'string' && (
            <div>
              <dt className="text-xs text-slate-500">Specialization</dt>
              <dd className="mt-0.5 font-medium text-slate-900">{roleDetails.specialization}</dd>
            </div>
          )}
        </dl>
      </div>

      <form
        onSubmit={handleSave}
        className="bg-white border border-slate-200 rounded-lg p-6 space-y-4"
      >
        <h2 className="text-base font-semibold text-slate-900">Contact &amp; Office Details</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="profile-phone" className="block text-sm font-medium text-slate-700">
              Phone Number
            </label>
            <input
              id="profile-phone"
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+1 (555) 210-4000"
              className="mt-1.5 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="profile-office" className="block text-sm font-medium text-slate-700">
              Office / Campus Location
            </label>
            <input
              id="profile-office"
              type="text"
              value={officeLocation}
              onChange={(e) => setOfficeLocation(e.target.value)}
              placeholder="Turing Commons, Room 312"
              className="mt-1.5 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>
        <div className="pt-2">
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-md"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
