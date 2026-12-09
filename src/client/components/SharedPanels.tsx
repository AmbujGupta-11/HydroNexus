import React, { useState } from 'react';
import { Bell, Check, KeyRound, UserCheck } from 'lucide-react';
import type { NotificationRecord, UserProfile } from '../../shared/types';
import { apiFetch } from '../api';

export type ChipTone = 'open' | 'progress' | 'done' | 'mist';

export const StatusChip: React.FC<{ label: string; tone?: ChipTone }> = ({
  label,
  tone,
}) => {
  const resolvedTone: ChipTone =
    tone ||
    (label === 'Resolved' ||
    label === 'Completed' ||
    label === 'Active' ||
    label === 'Joined' ||
    label === 'Unlocked'
      ? 'done'
      : label === 'Assigned' ||
          label === 'In Progress' ||
          label === 'Pending Approval'
        ? 'progress'
        : label === 'Pending' || label === 'Deactivated'
          ? 'open'
          : 'mist');

  const classes =
    resolvedTone === 'done'
      ? 'bg-[#DDF2EA] text-[#1C6B51]'
      : resolvedTone === 'progress'
        ? 'bg-[#FFF1D2] text-[#8A5E0B]'
        : resolvedTone === 'open'
          ? 'bg-[#FCE6DF] text-[#A2462C]'
          : 'bg-[#E3F4F7] text-[#0B2545]';

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold whitespace-nowrap ${classes}`}
    >
      {label}
    </span>
  );
};

export const DashboardHero: React.FC<{
  eyebrow: string;
  title: string;
  description: string;
  depthTag?: string;
  actions?: React.ReactNode;
}> = ({ eyebrow, title, description, depthTag, actions }) => {
  return (
    <section className="relative rounded-xl overflow-hidden bg-[#13315C] text-[#F4F1DE] border border-[rgba(11,37,69,0.14)]">
      <img
        src="/assets/aistudio/image_032f5473.png"
        alt="Sunlit ocean surface fading into deep underwater midnight blue with rising bubbles"
        className="absolute inset-0 w-full h-full object-cover object-top"
      />
      {/* Hero gradient: sunlit surface fading down into Deep #13315C Midnight zone */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-[#0B2545]/35 via-[#13315C]/70 to-[#13315C]"
      />

      {/* Subtle Foam bubble accents */}
      <div aria-hidden="true" className="absolute right-6 top-6 flex items-center gap-2 opacity-75">
        <span className="w-2.5 h-2.5 rounded-full border border-[#8EE3EF]/70 bg-[#8EE3EF]/15" />
        <span className="w-1.5 h-1.5 rounded-full bg-[#8EE3EF]/60" />
        <span className="w-3.5 h-3.5 rounded-full border border-[#8EE3EF]/50 bg-[#8EE3EF]/10" />
      </div>

      <div className="relative z-10 p-6 sm:p-7 flex flex-col justify-between gap-5">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold tracking-wide text-[#8EE3EF]">{eyebrow}</p>
            {depthTag && (
              <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-md bg-[#0B2545]/75 text-[#8EE3EF] border border-[#8EE3EF]/30">
                {depthTag}
              </span>
            )}
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F4F1DE] mt-1.5">
            {title}
          </h2>
          <p className="text-sm text-[#F4F1DE]/90 mt-2 max-w-2xl leading-relaxed">
            {description}
          </p>
        </div>
        {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
      </div>
    </section>
  );
};

export const NotificationsPanel: React.FC<{
  notifications: NotificationRecord[];
  onMarkAllRead: () => void;
}> = ({ notifications, onMarkAllRead }) => {
  const unread = notifications.filter((n) => !n.is_read).length;

  return (
    <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[rgba(11,37,69,0.14)]">
        <div className="flex items-center gap-2.5">
          <Bell className="w-5 h-5 text-[#1D9FB8]" aria-hidden="true" />
          <h2 className="font-display text-lg font-bold text-[#0B2545]">
            Notifications ({unread} unread)
          </h2>
        </div>
        {unread > 0 && (
          <button
            type="button"
            onClick={onMarkAllRead}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#0B2545] bg-[#E3F4F7] hover:bg-[#8EE3EF]/40 rounded-lg cursor-pointer"
          >
            <Check className="w-3.5 h-3.5 text-[#1D9FB8]" aria-hidden="true" />
            <span>Mark all read</span>
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <p className="text-sm text-[#5C7893] mt-4">You have no notifications yet.</p>
      ) : (
        <div className="mt-2 divide-y divide-[rgba(11,37,69,0.14)]">
          {notifications.map((n) => (
            <div key={n.id} className="py-3.5 flex items-start justify-between gap-4">
              <div>
                <p
                  className={`text-sm ${
                    n.is_read ? 'text-[#3B5A7A]' : 'text-[#0B2545] font-semibold'
                  }`}
                >
                  {n.message}
                </p>
                <p className="text-xs text-[#5C7893] font-mono tabular-nums mt-1">
                  {n.created_at}
                </p>
              </div>
              {!n.is_read && <StatusChip label="Unread" tone="progress" />}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const ProfilePanel: React.FC<{
  user: UserProfile;
  onPasswordChanged?: () => void;
}> = ({ user, onPasswordChanged }) => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!currentPassword || newPassword.length < 8) {
      setFeedback({
        type: 'err',
        text: 'Enter your current password and a new password of at least 8 characters.',
      });
      return;
    }
    setSaving(true);
    try {
      const res = await apiFetch<{ message: string }>('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword('');
      setNewPassword('');
      setFeedback({ type: 'ok', text: res.message });
      onPasswordChanged?.();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to update password.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid lg:grid-cols-12 gap-6">
      <div className="lg:col-span-6 bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-6">
        <div className="flex items-center gap-2.5 pb-4 border-b border-[rgba(11,37,69,0.14)]">
          <UserCheck className="w-5 h-5 text-[#1D9FB8]" aria-hidden="true" />
          <h2 className="font-display text-lg font-bold text-[#0B2545]">Account Details</h2>
        </div>

        <dl className="mt-4 space-y-3 text-sm">
          <div className="flex justify-between gap-4 py-1.5 border-b border-[rgba(11,37,69,0.14)]">
            <dt className="text-[#5C7893]">Full Name</dt>
            <dd className="font-semibold text-[#0B2545]">{user.full_name}</dd>
          </div>
          <div className="flex justify-between gap-4 py-1.5 border-b border-[rgba(11,37,69,0.14)]">
            <dt className="text-[#5C7893]">College / Staff ID</dt>
            <dd className="font-mono font-semibold text-[#0B2545]">{user.college_id}</dd>
          </div>
          <div className="flex justify-between gap-4 py-1.5 border-b border-[rgba(11,37,69,0.14)]">
            <dt className="text-[#5C7893]">University Email</dt>
            <dd className="text-[#0B2545]">{user.email}</dd>
          </div>
          <div className="flex justify-between gap-4 py-1.5 border-b border-[rgba(11,37,69,0.14)]">
            <dt className="text-[#5C7893]">Category / Sub-role</dt>
            <dd className="font-semibold text-[#1D9FB8]">
              {user.role} · {user.sub_role}
            </dd>
          </div>
          {user.hostel && (
            <div className="flex justify-between gap-4 py-1.5 border-b border-[rgba(11,37,69,0.14)]">
              <dt className="text-[#5C7893]">Assigned Hostel</dt>
              <dd className="text-[#0B2545]">{user.hostel}</dd>
            </div>
          )}
          {user.department && (
            <div className="flex justify-between gap-4 py-1.5 border-b border-[rgba(11,37,69,0.14)]">
              <dt className="text-[#5C7893]">Department</dt>
              <dd className="text-[#0B2545]">{user.department}</dd>
            </div>
          )}
          {user.club_name && (
            <div className="flex justify-between gap-4 py-1.5 border-b border-[rgba(11,37,69,0.14)]">
              <dt className="text-[#5C7893]">Sustainability Club</dt>
              <dd className="text-[#0B2545]">{user.club_name}</dd>
            </div>
          )}
        </dl>
      </div>

      <div className="lg:col-span-6 bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-6">
        <div className="flex items-center gap-2.5 pb-4 border-b border-[rgba(11,37,69,0.14)]">
          <KeyRound className="w-5 h-5 text-[#1D9FB8]" aria-hidden="true" />
          <h2 className="font-display text-lg font-bold text-[#0B2545]">
            Update Password
          </h2>
        </div>

        {user.must_change_password && (
          <p className="mt-3 text-xs text-[#8A5E0B] bg-[#FFF1D2] rounded-lg p-3">
            You are currently using your initial seeded temporary password. You may update
            it here anytime.
          </p>
        )}

        <form onSubmit={handleChangePassword} className="mt-4 space-y-4">
          {feedback && (
            <div
              role="status"
              className={`p-3 rounded-lg text-xs ${
                feedback.type === 'ok'
                  ? 'bg-[#DDF2EA] text-[#1C6B51]'
                  : 'bg-[#FCE6DF] text-[#A2462C]'
              }`}
            >
              {feedback.text}
            </div>
          )}

          <div>
            <label
              htmlFor="curr-pass"
              className="block text-sm font-medium text-[#0B2545] mb-1"
            >
              Current Password
            </label>
            <input
              id="curr-pass"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-3.5 py-2 text-sm rounded-lg bg-white border border-[rgba(11,37,69,0.14)] focus:outline-none focus:border-[#1D9FB8]"
            />
          </div>

          <div>
            <label
              htmlFor="new-pass"
              className="block text-sm font-medium text-[#0B2545] mb-1"
            >
              New Password (min 8 chars)
            </label>
            <input
              id="new-pass"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-3.5 py-2 text-sm rounded-lg bg-white border border-[rgba(11,37,69,0.14)] focus:outline-none focus:border-[#1D9FB8]"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 text-sm font-semibold text-white bg-[#1D9FB8] hover:bg-[#17879E] disabled:opacity-60 rounded-lg cursor-pointer"
          >
            {saving ? 'Updating...' : 'Save New Password'}
          </button>
        </form>
      </div>
    </div>
  );
};
