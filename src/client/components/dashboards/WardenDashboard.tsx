import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Bell,
  ClipboardList,
  LayoutDashboard,
  Sparkles,
  User,
  UserPlus,
  Users,
  Wrench,
} from 'lucide-react';
import type {
  LeakRecord,
  LeakStatus,
  NotificationRecord,
  UserProfile,
} from '../../../shared/types';
import { apiFetch } from '../../api';
import { DashboardShell, type NavItem } from '../DashboardShell';
import {
  DashboardHero,
  NotificationsPanel,
  ProfilePanel,
  StatusChip,
} from '../SharedPanels';
import { AiAssistantSection } from '../resident/ExtrasSections';

interface StaffOption {
  id: number;
  full_name: string;
  college_id: string;
  hostel: string | null;
}

interface HostelSummaryRow {
  hostel: string;
  total_pledges: number;
  completed_pledges: number;
  total_leaks: number;
  resolved_leaks: number;
}

export const WardenDashboard: React.FC<{
  user: UserProfile;
  onLogout: () => void;
}> = ({ user, onLogout }) => {
  const [section, setSection] = useState('overview');
  const [leaks, setLeaks] = useState<LeakRecord[]>([]);
  const [staff, setStaff] = useState<StaffOption[]>([]);
  const [hostelSummary, setHostelSummary] = useState<HostelSummaryRow[]>([]);
  const [studentEngagement, setStudentEngagement] = useState<
    Array<{
      id: number;
      full_name: string;
      college_id: string;
      hostel: string | null;
      pledges_count: number;
      completed_count: number;
    }>
  >([]);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState<'All' | LeakStatus>('All');
  const [assignSelections, setAssignSelections] = useState<Record<number, number>>({});
  const [assignNotes, setAssignNotes] = useState<Record<number, string>>({});
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const [leaksRes, staffRes, summaryRes, notifRes] = await Promise.all([
        apiFetch<{ leaks: LeakRecord[] }>('/api/leaks'),
        apiFetch<{ staff: StaffOption[] }>('/api/maintenance-staff'),
        apiFetch<{
          hostelSummary: HostelSummaryRow[];
          studentEngagement: Array<{
            id: number;
            full_name: string;
            college_id: string;
            hostel: string | null;
            pledges_count: number;
            completed_count: number;
          }>;
        }>('/api/department-summary'),
        apiFetch<{ notifications: NotificationRecord[] }>('/api/notifications'),
      ]);
      setLeaks(leaksRes.leaks);
      setStaff(staffRes.staff);
      setHostelSummary(summaryRes.hostelSummary);
      setStudentEngagement(summaryRes.studentEngagement);
      setNotifications(notifRes.notifications);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleMarkAllRead = async () => {
    await apiFetch('/api/notifications/read-all', { method: 'PATCH' });
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
  };

  const handleAssign = async (leakId: number) => {
    setFeedback(null);
    const defaultStaff = staff.find((s) => s.hostel === user.hostel) || staff[0];
    const workerId = assignSelections[leakId] || defaultStaff?.id;
    if (!workerId) {
      setFeedback({ type: 'err', text: 'Select a maintenance worker first.' });
      return;
    }
    try {
      const res = await apiFetch<{ message: string }>(`/api/leaks/${leakId}/assign`, {
        method: 'PATCH',
        body: JSON.stringify({
          assignedTo: workerId,
          repairNotes: assignNotes[leakId] || '',
        }),
      });
      setFeedback({ type: 'ok', text: res.message });
      await loadData();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Assignment failed.',
      });
    }
  };

  const pendingLeaks = leaks.filter((l) => l.status === 'Pending');
  const assignedLeaks = leaks.filter((l) => l.status === 'Assigned' || l.status === 'In Progress');
  const resolvedLeaks = leaks.filter((l) => l.status === 'Resolved');
  const filteredLeaks =
    statusFilter === 'All' ? leaks : leaks.filter((l) => l.status === statusFilter);

  const navItems: NavItem[] = [
    { id: 'overview', label: 'Hostel Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'leak-reports', label: 'Leak Reports', icon: <Wrench className="w-4 h-4" /> },
    { id: 'assign', label: 'Assign Maintenance', icon: <UserPlus className="w-4 h-4" /> },
    { id: 'tracking', label: 'Complaint Tracking', icon: <ClipboardList className="w-4 h-4" /> },
    { id: 'participation', label: 'Student Participation', icon: <Users className="w-4 h-4" /> },
    { id: 'analytics', label: 'Reports & Analytics', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'ai-assistant', label: 'AI Assistant', icon: <Sparkles className="w-4 h-4" /> },
    { id: 'notifications', label: 'Notifications', icon: <Bell className="w-4 h-4" /> },
    { id: 'profile', label: 'Profile', icon: <User className="w-4 h-4" /> },
  ];

  return (
    <DashboardShell
      user={user}
      navItems={navItems}
      activeSection={section}
      onSelectSection={setSection}
      notifications={notifications}
      onMarkAllRead={handleMarkAllRead}
      onLogout={onLogout}
    >
      {loading ? (
        <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-8 text-sm text-[#5C7893]">
          Loading Warden dashboard...
        </div>
      ) : section === 'overview' ? (
        <div className="space-y-6">
          <DashboardHero
            eyebrow={`Assigned Hostel: ${user.hostel} · Warden Workspace`}
            depthTag="Sunlight → Midnight"
            title="Warden Supervision Console"
            description="Review incoming hostel leak reports, assign repair tasks to maintenance staff, and track resolution progress across your hostel wing."
            actions={
              <>
                <button
                  type="button"
                  onClick={() => setSection('assign')}
                  className="px-4 py-2 text-xs font-semibold bg-[#1D9FB8] hover:bg-[#17879E] text-white rounded-lg cursor-pointer transition-colors"
                >
                  Assign Repairs ({pendingLeaks.length} pending)
                </button>
                <button
                  type="button"
                  onClick={() => setSection('tracking')}
                  className="px-4 py-2 text-xs font-semibold bg-[#0B2545] hover:bg-[#13315C] text-[#F4F1DE] border border-[#8EE3EF]/30 rounded-lg cursor-pointer transition-colors"
                >
                  Complaint Tracking
                </button>
              </>
            }
          />

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-5">
              <p className="text-xs text-[#5C7893]">Total Hostel Complaints</p>
              <p className="font-mono text-2xl font-bold text-[#0B2545] tabular-nums mt-1">
                {leaks.length}
              </p>
            </div>
            <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-5">
              <p className="text-xs text-[#5C7893]">Pending Assignment</p>
              <p className="font-mono text-2xl font-bold text-[#A2462C] tabular-nums mt-1">
                {pendingLeaks.length}
              </p>
              <div className="mt-2">
                <StatusChip label="Needs Review" tone="open" />
              </div>
            </div>
            <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-5">
              <p className="text-xs text-[#5C7893]">Assigned / In Progress</p>
              <p className="font-mono text-2xl font-bold text-[#8A5E0B] tabular-nums mt-1">
                {assignedLeaks.length}
              </p>
              <div className="mt-2">
                <StatusChip label="Active Repair" tone="progress" />
              </div>
            </div>
            <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-5">
              <p className="text-xs text-[#5C7893]">Resolved</p>
              <p className="font-mono text-2xl font-bold text-[#1C6B51] tabular-nums mt-1">
                {resolvedLeaks.length}
              </p>
              <div className="mt-2">
                <StatusChip label="Completed" tone="done" />
              </div>
            </div>
          </div>
        </div>
      ) : section === 'leak-reports' || section === 'assign' ? (
        <div className="space-y-4">
          {feedback && (
            <div
              role="status"
              className={`p-3.5 rounded-lg text-sm ${
                feedback.type === 'ok'
                  ? 'bg-[#DDF2EA] text-[#1C6B51]'
                  : 'bg-[#FCE6DF] text-[#A2462C]'
              }`}
            >
              {feedback.text}
            </div>
          )}

          <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-6">
            <h2 className="font-display text-lg font-bold text-[#0B2545]">
              {section === 'assign'
                ? `Assign Maintenance Tasks (${user.hostel})`
                : `Reported Leaks in ${user.hostel}`}
            </h2>
            <p className="text-xs text-[#5C7893] mt-1">
              Assign pending complaints to a Maintenance Worker to begin repair.
            </p>

            {leaks.length === 0 ? (
              <p className="text-sm text-[#5C7893] mt-4">
                No leak reports recorded for {user.hostel} yet.
              </p>
            ) : (
              <div className="mt-4 space-y-4">
                {(section === 'assign' ? leaks.filter((l) => l.status !== 'Resolved') : leaks).map(
                  (leak) => {
                    const defaultStaff =
                      staff.find((s) => s.hostel === user.hostel) || staff[0];
                    const chosenStaffId =
                      assignSelections[leak.id] || leak.assigned_to || defaultStaff?.id || 0;

                    return (
                      <div
                        key={leak.id}
                        className="p-4 rounded-lg border border-[rgba(11,37,69,0.14)] bg-[#E3F4F7]/30 space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs text-[#5C7893]">
                            <span className="font-mono font-semibold text-[#0B2545]">
                              #{leak.id}
                            </span>{' '}
                            · Reported by {leak.reporter_name} ({leak.reporter_college_id}) ·{' '}
                            <span className="font-mono tabular-nums">{leak.created_at}</span>
                          </span>
                          <StatusChip label={leak.status} />
                        </div>

                        <div>
                          <h3 className="font-display text-sm font-bold text-[#0B2545]">
                            {leak.location}
                          </h3>
                          <p className="text-sm text-[#3B5A7A] mt-1">{leak.description}</p>
                          {leak.assigned_to_name && (
                            <p className="text-xs text-[#5C7893] mt-2">
                              Assigned to:{' '}
                              <span className="font-semibold text-[#0B2545]">
                                {leak.assigned_to_name}
                              </span>
                            </p>
                          )}
                          {leak.repair_notes && (
                            <p className="text-xs text-[#3B5A7A] mt-1">
                              Repair notes: {leak.repair_notes}
                            </p>
                          )}
                        </div>

                        {(leak.photo_path || leak.after_photo_path) && (
                          <div className="flex flex-wrap gap-4">
                            {leak.photo_path && (
                              <div>
                                <p className="text-[11px] text-[#5C7893] mb-1">Reported photo</p>
                                <img
                                  src={leak.photo_path}
                                  alt={`Leak at ${leak.location}`}
                                  className="w-36 h-24 object-cover rounded border border-[rgba(11,37,69,0.14)]"
                                />
                              </div>
                            )}
                            {leak.after_photo_path && (
                              <div>
                                <p className="text-[11px] text-[#1C6B51] mb-1">After-repair photo</p>
                                <img
                                  src={leak.after_photo_path}
                                  alt={`Resolved repair at ${leak.location}`}
                                  className="w-36 h-24 object-cover rounded border border-[#1C6B51]/30"
                                />
                              </div>
                            )}
                          </div>
                        )}

                        {leak.status !== 'Resolved' && (
                          <div className="pt-3 border-t border-[rgba(11,37,69,0.14)] grid sm:grid-cols-12 gap-3 items-end">
                            <div className="sm:col-span-4">
                              <label className="block text-xs font-medium text-[#5C7893] mb-1">
                                Maintenance Worker
                              </label>
                              <select
                                value={chosenStaffId}
                                onChange={(e) =>
                                  setAssignSelections((prev) => ({
                                    ...prev,
                                    [leak.id]: Number(e.target.value),
                                  }))
                                }
                                className="w-full px-3 py-2 text-xs rounded-lg border border-[rgba(11,37,69,0.14)] bg-white text-[#0B2545] focus:outline-none focus:border-[#1D9FB8]"
                              >
                                {staff.map((s) => (
                                  <option key={s.id} value={s.id}>
                                    {s.full_name} ({s.college_id})
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div className="sm:col-span-5">
                              <label className="block text-xs font-medium text-[#5C7893] mb-1">
                                Assignment Note (optional)
                              </label>
                              <input
                                type="text"
                                value={assignNotes[leak.id] ?? ''}
                                onChange={(e) =>
                                  setAssignNotes((prev) => ({
                                    ...prev,
                                    [leak.id]: e.target.value,
                                  }))
                                }
                                placeholder="e.g. Check washbasin spindle washer"
                                className="w-full px-3 py-2 text-xs rounded-lg border border-[rgba(11,37,69,0.14)] bg-white text-[#0B2545] focus:outline-none focus:border-[#1D9FB8]"
                              />
                            </div>
                            <div className="sm:col-span-3">
                              <button
                                type="button"
                                onClick={() => handleAssign(leak.id)}
                                className="w-full py-2 px-3 text-xs font-semibold text-white bg-[#1D9FB8] hover:bg-[#17879E] rounded-lg cursor-pointer"
                              >
                                {leak.assigned_to ? 'Reassign Worker' : 'Assign Worker'}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  }
                )}
              </div>
            )}
          </div>
        </div>
      ) : section === 'tracking' ? (
        <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
            <h2 className="font-display text-lg font-bold text-[#0B2545]">
              Complaint Tracking
            </h2>
            <div className="flex flex-wrap gap-1 p-1 bg-[#E3F4F7] rounded-lg">
              {(['All', 'Pending', 'Assigned', 'In Progress', 'Resolved'] as const).map(
                (st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                      statusFilter === st
                        ? 'bg-[#1D9FB8] text-white'
                        : 'text-[#3B5A7A] hover:text-[#0B2545]'
                    }`}
                  >
                    {st}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[rgba(11,37,69,0.14)] text-[#5C7893]">
                  <th className="py-2 pr-3 font-medium">ID</th>
                  <th className="py-2 pr-3 font-medium">Location</th>
                  <th className="py-2 pr-3 font-medium">Reporter</th>
                  <th className="py-2 pr-3 font-medium">Assigned Staff</th>
                  <th className="py-2 pr-3 font-medium">Status</th>
                  <th className="py-2 font-medium text-right">Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(11,37,69,0.14)]">
                {filteredLeaks.map((l) => (
                  <tr key={l.id}>
                    <td className="py-2.5 pr-3 font-mono text-[#0B2545]">#{l.id}</td>
                    <td className="py-2.5 pr-3 font-medium text-[#0B2545]">{l.location}</td>
                    <td className="py-2.5 pr-3 text-[#3B5A7A]">{l.reporter_name}</td>
                    <td className="py-2.5 pr-3 text-[#3B5A7A]">
                      {l.assigned_to_name || 'Unassigned'}
                    </td>
                    <td className="py-2.5 pr-3">
                      <StatusChip label={l.status} />
                    </td>
                    <td className="py-2.5 text-right font-mono text-[#5C7893] tabular-nums">
                      {l.updated_at}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : section === 'participation' ? (
        <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-6">
          <h2 className="font-display text-lg font-bold text-[#0B2545] mb-4">
            Hostel Resident Conservation Participation ({user.hostel})
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-[rgba(11,37,69,0.14)] text-xs text-[#5C7893]">
                  <th className="py-2 pr-3 font-medium">Resident</th>
                  <th className="py-2 pr-3 font-medium">ID</th>
                  <th className="py-2 pr-3 font-medium text-right">Pledges Taken</th>
                  <th className="py-2 font-medium text-right">Completed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(11,37,69,0.14)]">
                {studentEngagement
                  .filter((s) => s.hostel === user.hostel)
                  .map((s) => (
                    <tr key={s.id}>
                      <td className="py-2.5 pr-3 font-medium text-[#0B2545]">{s.full_name}</td>
                      <td className="py-2.5 pr-3 font-mono text-xs text-[#3B5A7A]">{s.college_id}</td>
                      <td className="py-2.5 pr-3 text-right font-mono tabular-nums">
                        {s.pledges_count}
                      </td>
                      <td className="py-2.5 text-right font-mono tabular-nums text-[#1C6B51] font-semibold">
                        {s.completed_count}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : section === 'analytics' ? (
        <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-6">
          <h2 className="font-display text-lg font-bold text-[#0B2545] mb-4">
            Hostel-Wise Complaint &amp; Pledge Summary
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-[rgba(11,37,69,0.14)] text-xs text-[#5C7893]">
                  <th className="py-2 pr-3 font-medium">Hostel / Block</th>
                  <th className="py-2 pr-3 font-medium text-right">Total Leaks</th>
                  <th className="py-2 pr-3 font-medium text-right">Resolved Leaks</th>
                  <th className="py-2 pr-3 font-medium text-right">Total Pledges</th>
                  <th className="py-2 font-medium text-right">Completed Pledges</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(11,37,69,0.14)]">
                {hostelSummary.map((h) => (
                  <tr key={h.hostel}>
                    <td className="py-2.5 pr-3 font-medium text-[#0B2545]">{h.hostel}</td>
                    <td className="py-2.5 pr-3 text-right font-mono tabular-nums">
                      {h.total_leaks}
                    </td>
                    <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-[#1C6B51] font-semibold">
                      {h.resolved_leaks}
                    </td>
                    <td className="py-2.5 pr-3 text-right font-mono tabular-nums">
                      {h.total_pledges}
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums text-[#1D9FB8] font-semibold">
                      {h.completed_pledges}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : section === 'ai-assistant' ? (
        <AiAssistantSection userRole={user.sub_role} />
      ) : section === 'notifications' ? (
        <NotificationsPanel
          notifications={notifications}
          onMarkAllRead={handleMarkAllRead}
        />
      ) : (
        <ProfilePanel user={user} onPasswordChanged={() => loadData()} />
      )}
    </DashboardShell>
  );
};
