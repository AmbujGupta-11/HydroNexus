import React, { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  ClipboardCheck,
  History,
  Sparkles,
  Upload,
  User,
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

export const MaintenanceDashboard: React.FC<{
  user: UserProfile;
  onLogout: () => void;
}> = ({ user, onLogout }) => {
  const [section, setSection] = useState('tasks');
  const [leaks, setLeaks] = useState<LeakRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [notesById, setNotesById] = useState<Record<number, string>>({});
  const [statusById, setStatusById] = useState<Record<number, LeakStatus>>({});
  const [photoById, setPhotoById] = useState<Record<number, File | null>>({});
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const [leaksRes, notifRes] = await Promise.all([
        apiFetch<{ leaks: LeakRecord[] }>('/api/leaks'),
        apiFetch<{ notifications: NotificationRecord[] }>('/api/notifications'),
      ]);
      setLeaks(leaksRes.leaks);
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

  const handleUpdateTask = async (leak: LeakRecord) => {
    setFeedback(null);
    setBusyId(leak.id);
    const nextStatus = statusById[leak.id] || leak.status;
    const notes = notesById[leak.id] ?? leak.repair_notes ?? '';
    const file = photoById[leak.id] || null;

    try {
      const formData = new FormData();
      formData.append('status', nextStatus);
      formData.append('repairNotes', notes);
      if (file) {
        formData.append('afterPhoto', file);
      }
      const res = await apiFetch<{ message: string }>(`/api/leaks/${leak.id}/status`, {
        method: 'PATCH',
        body: formData,
      });
      setFeedback({ type: 'ok', text: `Task #${leak.id}: ${res.message}` });
      setPhotoById((prev) => ({ ...prev, [leak.id]: null }));
      await loadData();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Status update failed.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const activeTasks = leaks.filter((l) => l.status !== 'Resolved');
  const completedTasks = leaks.filter((l) => l.status === 'Resolved');

  const navItems: NavItem[] = [
    { id: 'tasks', label: 'My Assigned Tasks', icon: <Wrench className="w-4 h-4" /> },
    { id: 'update', label: 'Update Status', icon: <ClipboardCheck className="w-4 h-4" /> },
    { id: 'history', label: 'Repair History', icon: <History className="w-4 h-4" /> },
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
          Loading assigned repair tasks...
        </div>
      ) : section === 'tasks' ? (
        <div className="space-y-5">
          <DashboardHero
            eyebrow={`${user.hostel} · Maintenance Staff`}
            depthTag="Sunlight → Midnight"
            title={`Assigned Repair Tasks (${activeTasks.length} open)`}
            description={`View active plumbing and fixture assignments in ${user.hostel}. Use Update Status to log progress, completion notes, or after-repair photos. (${completedTasks.length} tasks resolved)`}
            actions={
              <button
                type="button"
                onClick={() => setSection('history')}
                className="px-4 py-2 text-xs font-semibold bg-[#0B2545] hover:bg-[#13315C] text-[#F4F1DE] border border-[#8EE3EF]/30 rounded-lg cursor-pointer transition-colors"
              >
                View Repair History ({completedTasks.length})
              </button>
            }
          />

          {activeTasks.length === 0 ? (
            <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-8 text-center text-sm text-[#3B5A7A]">
              No open repair tasks are currently assigned to you.
            </div>
          ) : (
            <div className="space-y-4">
              {activeTasks.map((task) => (
                <div
                  key={task.id}
                  className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs text-[#5C7893]">
                      <span className="font-mono font-semibold text-[#0B2545]">
                        Task #{task.id}
                      </span>{' '}
                      · {task.hostel} · Reported by {task.reporter_name}
                    </span>
                    <StatusChip label={task.status} />
                  </div>

                  <div>
                    <h3 className="font-display text-base font-bold text-[#0B2545]">
                      {task.location}
                    </h3>
                    <p className="text-sm text-[#3B5A7A] mt-1">{task.description}</p>
                    {task.repair_notes && (
                      <p className="text-xs text-[#5C7893] mt-2">
                        Current notes: <span className="text-[#0B2545]">{task.repair_notes}</span>
                      </p>
                    )}
                  </div>

                  {task.photo_path && (
                    <div>
                      <p className="text-xs text-[#5C7893] mb-1">Submitted leak photo:</p>
                      <img
                        src={task.photo_path}
                        alt={`Leak at ${task.location}`}
                        className="w-44 h-28 object-cover rounded-lg border border-[rgba(11,37,69,0.14)]"
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      ) : section === 'update' ? (
        <div className="space-y-5">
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

          {activeTasks.length === 0 ? (
            <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-8 text-center text-sm text-[#3B5A7A]">
              No open repair tasks are currently assigned to update.
            </div>
          ) : (
            <div className="space-y-4">
              {activeTasks.map((task) => {
                const currentStatus = statusById[task.id] || task.status;
                return (
                  <div
                    key={task.id}
                    className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-6 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs text-[#5C7893]">
                        <span className="font-mono font-semibold text-[#0B2545]">
                          Task #{task.id}
                        </span>{' '}
                        · {task.hostel} · Reported by {task.reporter_name}
                      </span>
                      <StatusChip label={task.status} />
                    </div>

                    <div>
                      <h3 className="font-display text-base font-bold text-[#0B2545]">
                        {task.location}
                      </h3>
                      <p className="text-sm text-[#3B5A7A] mt-1">{task.description}</p>
                    </div>

                    {task.photo_path && (
                      <div>
                        <p className="text-xs text-[#5C7893] mb-1">Submitted leak photo:</p>
                        <img
                          src={task.photo_path}
                          alt={`Leak at ${task.location}`}
                          className="w-44 h-28 object-cover rounded-lg border border-[rgba(11,37,69,0.14)]"
                        />
                      </div>
                    )}

                    <div className="pt-4 border-t border-[rgba(11,37,69,0.14)] grid md:grid-cols-12 gap-4 items-end">
                      <div className="md:col-span-3">
                        <label className="block text-xs font-semibold text-[#5C7893] mb-1">
                          Update Status
                        </label>
                        <select
                          value={currentStatus}
                          onChange={(e) =>
                            setStatusById((prev) => ({
                              ...prev,
                              [task.id]: e.target.value as LeakStatus,
                            }))
                          }
                          className="w-full px-3 py-2 text-sm rounded-lg border border-[rgba(11,37,69,0.14)] bg-white text-[#0B2545] focus:outline-none focus:border-[#1D9FB8]"
                        >
                          <option value="Assigned">Assigned</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Resolved">Resolved</option>
                        </select>
                      </div>

                      <div className="md:col-span-5">
                        <label className="block text-xs font-semibold text-[#5C7893] mb-1">
                          Repair / Completion Notes
                        </label>
                        <input
                          type="text"
                          value={notesById[task.id] ?? task.repair_notes ?? ''}
                          onChange={(e) =>
                            setNotesById((prev) => ({
                              ...prev,
                              [task.id]: e.target.value,
                            }))
                          }
                          placeholder="Describe repair parts or completion details..."
                          className="w-full px-3 py-2 text-sm rounded-lg bg-white border border-[rgba(11,37,69,0.14)] text-[#0B2545] focus:outline-none focus:border-[#1D9FB8]"
                        />
                      </div>

                      <div className="md:col-span-2">
                        <label className="block text-xs font-semibold text-[#5C7893] mb-1">
                          After-Repair Photo
                        </label>
                        <label className="inline-flex items-center justify-center gap-1.5 w-full px-3 py-2 text-xs font-medium bg-[#E3F4F7] hover:bg-[#8EE3EF]/40 text-[#0B2545] border border-[rgba(11,37,69,0.14)] rounded-lg cursor-pointer truncate">
                          <Upload className="w-3.5 h-3.5 text-[#1D9FB8] shrink-0" aria-hidden="true" />
                          <span className="truncate">
                            {photoById[task.id]?.name || 'Optional'}
                          </span>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp,image/gif"
                            onChange={(e) => {
                              const file = e.target.files?.[0] || null;
                              if (!file) {
                                setPhotoById((prev) => ({ ...prev, [task.id]: null }));
                                return;
                              }
                              if (!file.type.startsWith('image/')) {
                                setFeedback({
                                  type: 'err',
                                  text: 'Only image files (JPG, PNG, WEBP, GIF) are allowed.',
                                });
                                e.target.value = '';
                                return;
                              }
                              if (file.size > 2 * 1024 * 1024) {
                                setFeedback({
                                  type: 'err',
                                  text: 'After-repair photo must be 2 MB or smaller.',
                                });
                                e.target.value = '';
                                return;
                              }
                              setFeedback(null);
                              setPhotoById((prev) => ({ ...prev, [task.id]: file }));
                            }}
                            className="sr-only"
                          />
                        </label>
                      </div>

                      <div className="md:col-span-2">
                        <button
                          type="button"
                          disabled={busyId === task.id}
                          onClick={() => handleUpdateTask(task)}
                          className="w-full py-2 px-3 text-xs font-semibold text-white bg-[#1D9FB8] hover:bg-[#17879E] disabled:opacity-60 rounded-lg cursor-pointer"
                        >
                          {busyId === task.id ? 'Saving...' : 'Save Update'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : section === 'history' ? (
        <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-6">
          <h2 className="font-display text-lg font-bold text-[#0B2545] mb-4">
            Completed Repair History ({completedTasks.length})
          </h2>
          {completedTasks.length === 0 ? (
            <p className="text-sm text-[#5C7893]">No resolved tasks recorded yet.</p>
          ) : (
            <div className="space-y-3">
              {completedTasks.map((task) => (
                <div
                  key={task.id}
                  className="p-4 rounded-lg border border-[rgba(11,37,69,0.14)] bg-[#DDF2EA]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#1C6B51] font-semibold">
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      <span>Resolved · Task #{task.id} · {task.hostel}</span>
                    </div>
                    <p className="font-display text-sm font-bold text-[#0B2545] mt-1">
                      {task.location}
                    </p>
                    <p className="text-xs text-[#3B5A7A] mt-1">
                      Notes: {task.repair_notes || 'Completed'}
                    </p>
                  </div>
                  {task.after_photo_path && (
                    <img
                      src={task.after_photo_path}
                      alt={`Completed repair at ${task.location}`}
                      className="w-28 h-20 object-cover rounded border border-[#1C6B51]/30 shrink-0"
                    />
                  )}
                </div>
              ))}
            </div>
          )}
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
