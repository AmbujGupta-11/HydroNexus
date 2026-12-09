import React, { useCallback, useEffect, useState } from 'react';
import {
  Award,
  BarChart3,
  Bell,
  BookOpen,
  HelpCircle,
  LayoutDashboard,
  Megaphone,
  Settings,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
  Wrench,
} from 'lucide-react';
import type {
  CampaignRecord,
  LeakRecord,
  LeakStatus,
  MainRole,
  NotificationRecord,
  QuizQuestionRecord,
  RewardRuleRecord,
  SubRole,
  TipCategory,
  TipRecord,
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

interface AdminStats {
  totalUsers: number;
  activeUsers: number;
  totalLeaks: number;
  pendingLeaks: number;
  resolvedLeaks: number;
  totalPledges: number;
  completedPledges: number;
  totalCampaigns: number;
  totalTips: number;
  totalQuestions: number;
}

export const AdminDashboard: React.FC<{
  user: UserProfile;
  hostels: string[];
  departments: string[];
  clubs: string[];
  onLogout: () => void;
}> = ({ user, hostels, departments, clubs, onLogout }) => {
  const [section, setSection] = useState('overview');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [leaks, setLeaks] = useState<LeakRecord[]>([]);
  const [staff, setStaff] = useState<Array<{ id: number; full_name: string; college_id: string }>>([]);
  const [tips, setTips] = useState<TipRecord[]>([]);
  const [questions, setQuestions] = useState<QuizQuestionRecord[]>([]);
  const [campaigns, setCampaigns] = useState<CampaignRecord[]>([]);
  const [rewardRules, setRewardRules] = useState<RewardRuleRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [hostelSummary, setHostelSummary] = useState<
    Array<{
      hostel: string;
      total_pledges: number;
      completed_pledges: number;
      total_leaks: number;
      resolved_leaks: number;
    }>
  >([]);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [loading, setLoading] = useState(true);

  const [newUserName, setNewUserName] = useState('');
  const [newUserId, setNewUserId] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserPass, setNewUserPass] = useState('Campus@123');
  const [newUserSubRole, setNewUserSubRole] = useState<SubRole>('Student');
  const [newUserHostel, setNewUserHostel] = useState(
    hostels.find((h) => h === "Boy's Hostel F-Block") || hostels[0] || ''
  );
  const [newUserDept, setNewUserDept] = useState(departments[0] || '');
  const [newUserClub, setNewUserClub] = useState(clubs[0] || '');

  const [tipTitle, setTipTitle] = useState('');
  const [tipAction, setTipAction] = useState('');
  const [tipSource, setTipSource] = useState('EPA WaterSense');
  const [tipCategory, setTipCategory] = useState<TipCategory>('tap');
  const [tipHostel, setTipHostel] = useState(
    hostels.find((h) => h === "Boy's Hostel F-Block") || hostels[0] || ''
  );

  const [qText, setQText] = useState('');
  const [optA, setOptA] = useState('');
  const [optB, setOptB] = useState('');
  const [optC, setOptC] = useState('');
  const [optD, setOptD] = useState('');
  const [correctChoice, setCorrectChoice] = useState<'A' | 'B' | 'C' | 'D'>('A');
  const [qExplanation, setQExplanation] = useState('');

  const [announcement, setAnnouncement] = useState('');

  const loadData = useCallback(async () => {
    try {
      const [
        ovRes,
        usersRes,
        leaksRes,
        staffRes,
        tipsRes,
        quizRes,
        campRes,
        rewardsRes,
        summaryRes,
        notifRes,
      ] = await Promise.all([
        apiFetch<{ stats: AdminStats }>('/api/admin/overview'),
        apiFetch<{ users: UserProfile[] }>('/api/admin/users'),
        apiFetch<{ leaks: LeakRecord[] }>('/api/leaks'),
        apiFetch<{ staff: Array<{ id: number; full_name: string; college_id: string }> }>(
          '/api/maintenance-staff'
        ),
        apiFetch<{ tips: TipRecord[] }>('/api/tips'),
        apiFetch<{ questions: QuizQuestionRecord[] }>('/api/quiz'),
        apiFetch<{ campaigns: CampaignRecord[] }>('/api/campaigns'),
        apiFetch<{ rules: RewardRuleRecord[] }>('/api/rewards'),
        apiFetch<{
          hostelSummary: Array<{
            hostel: string;
            total_pledges: number;
            completed_pledges: number;
            total_leaks: number;
            resolved_leaks: number;
          }>;
        }>('/api/department-summary'),
        apiFetch<{ notifications: NotificationRecord[] }>('/api/notifications'),
      ]);
      setStats(ovRes.stats);
      setUsers(usersRes.users);
      setLeaks(leaksRes.leaks);
      setStaff(staffRes.staff);
      setTips(tipsRes.tips);
      setQuestions(quizRes.questions);
      setCampaigns(campRes.campaigns);
      setRewardRules(rewardsRes.rules);
      setHostelSummary(summaryRes.hostelSummary);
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

  const mapSubRoleToMain = (sr: SubRole): MainRole => {
    if (sr === 'Student' || sr === 'Faculty') return 'Hostel Resident';
    if (sr === 'Warden' || sr === 'Maintenance') return 'Warden and Maintenance';
    if (sr === 'Volunteer') return 'Campus Sustainability Volunteer';
    return 'Administrator';
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      const res = await apiFetch<{ message: string }>('/api/admin/users', {
        method: 'POST',
        body: JSON.stringify({
          fullName: newUserName,
          collegeId: newUserId,
          email: newUserEmail,
          password: newUserPass,
          role: mapSubRoleToMain(newUserSubRole),
          subRole: newUserSubRole,
          hostel:
            newUserSubRole === 'Student' ||
            newUserSubRole === 'Warden' ||
            newUserSubRole === 'Maintenance'
              ? newUserHostel
              : null,
          department: newUserSubRole === 'Faculty' ? newUserDept : null,
          clubName: newUserSubRole === 'Volunteer' ? newUserClub : null,
        }),
      });
      setNewUserName('');
      setNewUserId('');
      setNewUserEmail('');
      setFeedback({ type: 'ok', text: res.message });
      await loadData();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to add user.',
      });
    }
  };

  const handleToggleUser = async (id: number) => {
    setFeedback(null);
    try {
      const res = await apiFetch<{ message: string }>(`/api/admin/users/${id}/toggle`, {
        method: 'PATCH',
      });
      setFeedback({ type: 'ok', text: res.message });
      await loadData();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to update user.',
      });
    }
  };

  const handleAddTip = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      const res = await apiFetch<{ message: string }>('/api/admin/tips', {
        method: 'POST',
        body: JSON.stringify({
          title: tipTitle,
          action: tipAction,
          source: tipSource,
          category: tipCategory,
          hostelArea: tipHostel,
        }),
      });
      setTipTitle('');
      setTipAction('');
      setFeedback({ type: 'ok', text: res.message });
      await loadData();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to add tip.',
      });
    }
  };

  const handleDeleteTip = async (id: number) => {
    await apiFetch(`/api/admin/tips/${id}`, { method: 'DELETE' });
    await loadData();
  };

  const handleAddQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      const res = await apiFetch<{ message: string }>('/api/admin/quiz', {
        method: 'POST',
        body: JSON.stringify({
          question: qText,
          optionA: optA,
          optionB: optB,
          optionC: optC,
          optionD: optD,
          correctChoice,
          explanation: qExplanation,
        }),
      });
      setQText('');
      setOptA('');
      setOptB('');
      setOptC('');
      setOptD('');
      setQExplanation('');
      setFeedback({ type: 'ok', text: res.message });
      await loadData();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to add question.',
      });
    }
  };

  const handleDeleteQuestion = async (id: number) => {
    await apiFetch(`/api/admin/quiz/${id}`, { method: 'DELETE' });
    await loadData();
  };

  const handleCampaignStatus = async (
    id: number,
    status: 'Active' | 'Completed' | 'Pending Approval'
  ) => {
    const res = await apiFetch<{ message: string }>(`/api/admin/campaigns/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    setFeedback({ type: 'ok', text: res.message });
    await loadData();
  };

  const handleAssignLeak = async (leakId: number, workerId: number) => {
    const res = await apiFetch<{ message: string }>(`/api/leaks/${leakId}/assign`, {
      method: 'PATCH',
      body: JSON.stringify({ assignedTo: workerId }),
    });
    setFeedback({ type: 'ok', text: res.message });
    await loadData();
  };

  const handleUpdateLeakStatus = async (leakId: number, status: LeakStatus) => {
    const res = await apiFetch<{ message: string }>(`/api/leaks/${leakId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    setFeedback({ type: 'ok', text: res.message });
    await loadData();
  };

  const handleUpdateRule = async (id: number, points: number) => {
    const res = await apiFetch<{ message: string }>(`/api/admin/reward-rules/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ points }),
    });
    setFeedback({ type: 'ok', text: res.message });
    await loadData();
  };

  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      const res = await apiFetch<{ message: string; recipients: number }>(
        '/api/admin/announcements',
        {
          method: 'POST',
          body: JSON.stringify({ message: announcement }),
        }
      );
      setAnnouncement('');
      setFeedback({
        type: 'ok',
        text: `${res.message} Delivered to ${res.recipients} active accounts.`,
      });
      await loadData();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to send announcement.',
      });
    }
  };

  const navItems: NavItem[] = [
    { id: 'overview', label: 'Admin Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'users', label: 'User Management', icon: <Users className="w-4 h-4" /> },
    { id: 'roles', label: 'Role Management', icon: <ShieldCheck className="w-4 h-4" /> },
    { id: 'leaks', label: 'Leak Management', icon: <Wrench className="w-4 h-4" /> },
    { id: 'content', label: 'Content Management', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'quiz', label: 'Quiz Management', icon: <HelpCircle className="w-4 h-4" /> },
    { id: 'campaigns', label: 'Campaign Management', icon: <Megaphone className="w-4 h-4" /> },
    { id: 'rewards', label: 'Rewards Management', icon: <Award className="w-4 h-4" /> },
    { id: 'analytics', label: 'Analytics & Reports', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'ai-assistant', label: 'AI Assistant', icon: <Sparkles className="w-4 h-4" /> },
    { id: 'notifications', label: 'Announcements', icon: <Bell className="w-4 h-4" /> },
    { id: 'settings', label: 'Profile & Settings', icon: <Settings className="w-4 h-4" /> },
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
          Loading Administrator console...
        </div>
      ) : (
        <div className="space-y-6">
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

          {section === 'overview' && stats && (
            <div className="space-y-6">
              <DashboardHero
                eyebrow="GLA University · Platform Control"
                depthTag="Sunlight → Midnight"
                title="Administrator Overview"
                description="Full oversight of campus users, leak repairs, educational tips, quiz assessments, and official sustainability campaigns."
                actions={
                  <>
                    <button
                      type="button"
                      onClick={() => setSection('leaks')}
                      className="px-4 py-2 text-xs font-semibold bg-[#1D9FB8] hover:bg-[#17879E] text-white rounded-lg cursor-pointer transition-colors"
                    >
                      Manage Leaks ({stats.pendingLeaks} pending)
                    </button>
                    <button
                      type="button"
                      onClick={() => setSection('campaigns')}
                      className="px-4 py-2 text-xs font-semibold bg-[#0B2545] hover:bg-[#13315C] text-[#F4F1DE] border border-[#8EE3EF]/30 rounded-lg cursor-pointer transition-colors"
                    >
                      Campaign Approvals
                    </button>
                  </>
                }
              />

              <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-5">
                  <p className="text-xs text-[#5C7893]">Seeded Users</p>
                  <p className="font-mono text-2xl font-bold text-[#0B2545] tabular-nums mt-1">
                    {stats.activeUsers}/{stats.totalUsers}
                  </p>
                </div>
                <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-5">
                  <p className="text-xs text-[#5C7893]">Total Leaks</p>
                  <p className="font-mono text-2xl font-bold text-[#0B2545] tabular-nums mt-1">
                    {stats.totalLeaks}
                  </p>
                  <div className="mt-2">
                    <StatusChip label={`${stats.pendingLeaks} pending`} tone="open" />
                  </div>
                </div>
                <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-5">
                  <p className="text-xs text-[#5C7893]">Pledges</p>
                  <p className="font-mono text-2xl font-bold text-[#1C6B51] tabular-nums mt-1">
                    {stats.completedPledges}/{stats.totalPledges}
                  </p>
                </div>
                <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-5">
                  <p className="text-xs text-[#5C7893]">Tips &amp; Quiz</p>
                  <p className="font-mono text-2xl font-bold text-[#1D9FB8] tabular-nums mt-1">
                    {stats.totalTips} / {stats.totalQuestions}
                  </p>
                </div>
                <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-5">
                  <p className="text-xs text-[#5C7893]">Campaigns</p>
                  <p className="font-mono text-2xl font-bold text-[#0B2545] tabular-nums mt-1">
                    {stats.totalCampaigns}
                  </p>
                </div>
              </div>
            </div>
          )}

          {section === 'users' && (
            <div className="space-y-6">
              <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-6">
                <h2 className="font-display text-lg font-bold text-[#0B2545]">
                  Add New GLA University Member
                </h2>
                <form onSubmit={handleAddUser} className="mt-4 grid sm:grid-cols-3 gap-4">
                  <input
                    type="text"
                    value={newUserName}
                    onChange={(e) => setNewUserName(e.target.value)}
                    placeholder="Full Name"
                    className="px-3 py-2 text-sm rounded-lg bg-white border border-[rgba(11,37,69,0.14)] text-[#0B2545] focus:outline-none focus:border-[#1D9FB8]"
                  />
                  <input
                    type="text"
                    value={newUserId}
                    onChange={(e) => setNewUserId(e.target.value)}
                    placeholder="College ID"
                    className="px-3 py-2 text-sm rounded-lg bg-white border border-[rgba(11,37,69,0.14)] font-mono text-[#0B2545] focus:outline-none focus:border-[#1D9FB8]"
                  />
                  <input
                    type="email"
                    value={newUserEmail}
                    onChange={(e) => setNewUserEmail(e.target.value)}
                    placeholder="name@gla.ac.in"
                    className="px-3 py-2 text-sm rounded-lg bg-white border border-[rgba(11,37,69,0.14)] text-[#0B2545] focus:outline-none focus:border-[#1D9FB8]"
                  />
                  <select
                    value={newUserSubRole}
                    onChange={(e) => setNewUserSubRole(e.target.value as SubRole)}
                    className="px-3 py-2 text-sm rounded-lg border border-[rgba(11,37,69,0.14)] bg-white text-[#0B2545] focus:outline-none focus:border-[#1D9FB8]"
                  >
                    <option value="Student">Student</option>
                    <option value="Faculty">Faculty</option>
                    <option value="Warden">Warden</option>
                    <option value="Maintenance">Maintenance</option>
                    <option value="Volunteer">Volunteer</option>
                    <option value="Admin">Admin</option>
                  </select>
                  {(newUserSubRole === 'Student' ||
                    newUserSubRole === 'Warden' ||
                    newUserSubRole === 'Maintenance') && (
                    <select
                      value={newUserHostel}
                      onChange={(e) => setNewUserHostel(e.target.value)}
                      className="px-3 py-2 text-sm rounded-lg border border-[rgba(11,37,69,0.14)] bg-white text-[#0B2545] focus:outline-none focus:border-[#1D9FB8]"
                    >
                      {hostels.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  )}
                  {newUserSubRole === 'Faculty' && (
                    <select
                      value={newUserDept}
                      onChange={(e) => setNewUserDept(e.target.value)}
                      className="px-3 py-2 text-sm rounded-lg border border-[rgba(11,37,69,0.14)] bg-white text-[#0B2545] focus:outline-none focus:border-[#1D9FB8]"
                    >
                      {departments.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  )}
                  {newUserSubRole === 'Volunteer' && (
                    <select
                      value={newUserClub}
                      onChange={(e) => setNewUserClub(e.target.value)}
                      className="px-3 py-2 text-sm rounded-lg border border-[rgba(11,37,69,0.14)] bg-white text-[#0B2545] focus:outline-none focus:border-[#1D9FB8]"
                    >
                      {clubs.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  )}
                  <input
                    type="text"
                    value={newUserPass}
                    onChange={(e) => setNewUserPass(e.target.value)}
                    placeholder="Temp password (min 8 chars)"
                    className="px-3 py-2 text-sm rounded-lg bg-white border border-[rgba(11,37,69,0.14)] font-mono text-[#0B2545] focus:outline-none focus:border-[#1D9FB8]"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 text-sm font-semibold text-white bg-[#1D9FB8] hover:bg-[#17879E] rounded-lg cursor-pointer"
                  >
                    Create Member Account
                  </button>
                </form>
              </div>

              <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-6">
                <h3 className="font-display text-base font-bold text-[#0B2545] mb-4">
                  Seeded &amp; Registered Users ({users.length})
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-[rgba(11,37,69,0.14)] text-[#5C7893]">
                        <th className="py-2 pr-3 font-medium">Name</th>
                        <th className="py-2 pr-3 font-medium">ID</th>
                        <th className="py-2 pr-3 font-medium">Email</th>
                        <th className="py-2 pr-3 font-medium">Role</th>
                        <th className="py-2 pr-3 font-medium">Assignment</th>
                        <th className="py-2 pr-3 font-medium">Status</th>
                        <th className="py-2 text-right font-medium">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[rgba(11,37,69,0.14)]">
                      {users.map((u) => (
                        <tr key={u.id}>
                          <td className="py-2.5 pr-3 font-medium text-[#0B2545]">
                            {u.full_name}
                          </td>
                          <td className="py-2.5 pr-3 font-mono text-[#3B5A7A]">{u.college_id}</td>
                          <td className="py-2.5 pr-3 text-[#5C7893]">{u.email}</td>
                          <td className="py-2.5 pr-3 font-semibold text-[#0B2545]">{u.sub_role}</td>
                          <td className="py-2.5 pr-3 text-[#3B5A7A]">
                            {u.hostel || u.department || u.club_name || 'Campus'}
                          </td>
                          <td className="py-2.5 pr-3">
                            <StatusChip
                              label={u.is_active ? 'Active' : 'Deactivated'}
                              tone={u.is_active ? 'done' : 'open'}
                            />
                          </td>
                          <td className="py-2.5 text-right">
                            {u.id !== user.id && (
                              <button
                                type="button"
                                onClick={() => handleToggleUser(u.id)}
                                className="px-2.5 py-1 rounded bg-[#0B2545] hover:bg-[#13315C] text-[#F4F1DE] cursor-pointer"
                              >
                                {u.is_active ? 'Deactivate' : 'Activate'}
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {section === 'roles' && (
            <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-6">
              <h2 className="font-display text-lg font-bold text-[#0B2545] mb-4">
                Role Permissions Matrix
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[rgba(11,37,69,0.14)] text-[#5C7893]">
                      <th className="py-2 pr-3 font-medium">Action</th>
                      <th className="py-2 pr-3 font-medium">Student</th>
                      <th className="py-2 pr-3 font-medium">Faculty</th>
                      <th className="py-2 pr-3 font-medium">Warden</th>
                      <th className="py-2 pr-3 font-medium">Maintenance</th>
                      <th className="py-2 pr-3 font-medium">Volunteer</th>
                      <th className="py-2 font-medium">Admin</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[rgba(11,37,69,0.14)]">
                    {[
                      ['Read tips & take quizzes', 'Yes', 'Yes', 'No', 'No', 'Yes', 'Yes'],
                      ['Take & complete pledges', 'Own', 'No', 'No', 'No', 'Own', 'Yes'],
                      ['Join campus campaigns', 'Yes', 'Yes', 'No', 'No', 'Yes', 'Yes'],
                      ['Submit a leak report', 'Yes', 'Yes', 'Yes', 'No', 'Yes', 'Yes'],
                      ['View leak reports', 'Own', 'Own', 'Hostel', 'Assigned', 'Own', 'All'],
                      ['Assign a repair', 'No', 'No', 'Hostel', 'No', 'No', 'Yes'],
                      ['Update repair status', 'No', 'No', 'No', 'Assigned', 'No', 'Yes'],
                      ['AI Assistant & Leak Photo Check', 'Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'Yes'],
                      ['Create campaigns', 'No', 'No', 'No', 'No', 'Yes', 'Yes'],
                      ['Approve campus campaigns', 'No', 'No', 'No', 'No', 'Needs Admin', 'Yes'],
                      ['Manage tips, quiz & users', 'No', 'No', 'No', 'No', 'No', 'Yes'],
                    ].map((row) => (
                      <tr key={row[0]}>
                        <td className="py-2.5 pr-3 font-medium text-[#0B2545]">{row[0]}</td>
                        {row.slice(1).map((cell, i) => (
                          <td key={i} className="py-2.5 pr-3 text-[#3B5A7A]">
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {section === 'leaks' && (
            <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-6">
              <h2 className="font-display text-lg font-bold text-[#0B2545] mb-4">
                All Campus Leak Reports ({leaks.length})
              </h2>
              <div className="space-y-4">
                {leaks.map((l) => (
                  <div
                    key={l.id}
                    className="p-4 rounded-lg border border-[rgba(11,37,69,0.14)] bg-[#E3F4F7]/30 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-[#5C7893]">
                        <span className="font-mono font-semibold text-[#0B2545]">#{l.id}</span> ·{' '}
                        {l.hostel} · Reporter: {l.reporter_name}
                      </span>
                      <StatusChip label={l.status} />
                    </div>
                    <p className="font-display text-sm font-bold text-[#0B2545]">{l.location}</p>
                    <p className="text-sm text-[#3B5A7A]">{l.description}</p>
                    {l.repair_notes && (
                      <p className="text-xs text-[#3B5A7A]">
                        Repair notes: <span className="font-medium text-[#0B2545]">{l.repair_notes}</span>
                      </p>
                    )}
                    {(l.photo_path || l.after_photo_path) && (
                      <div className="flex flex-wrap gap-4">
                        {l.photo_path && (
                          <div>
                            <p className="text-[11px] text-[#5C7893] mb-1">Reported photo</p>
                            <img
                              src={l.photo_path}
                              alt={`Leak at ${l.location}`}
                              className="w-32 h-22 object-cover rounded border border-[rgba(11,37,69,0.14)]"
                            />
                          </div>
                        )}
                        {l.after_photo_path && (
                          <div>
                            <p className="text-[11px] text-[#1C6B51] mb-1">After-repair photo</p>
                            <img
                              src={l.after_photo_path}
                              alt={`Resolved repair at ${l.location}`}
                              className="w-32 h-22 object-cover rounded border border-[#1C6B51]/30"
                            />
                          </div>
                        )}
                      </div>
                    )}
                    <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[rgba(11,37,69,0.14)]">
                      <select
                        value={l.assigned_to || ''}
                        onChange={(e) => {
                          if (e.target.value) handleAssignLeak(l.id, Number(e.target.value));
                        }}
                        className="px-3 py-1.5 text-xs rounded border border-[rgba(11,37,69,0.14)] bg-white text-[#0B2545]"
                      >
                        <option value="">Assign maintenance worker...</option>
                        {staff.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.full_name} ({s.college_id})
                          </option>
                        ))}
                      </select>

                      <select
                        value={l.status}
                        onChange={(e) =>
                          handleUpdateLeakStatus(l.id, e.target.value as LeakStatus)
                        }
                        className="px-3 py-1.5 text-xs rounded border border-[rgba(11,37,69,0.14)] bg-white text-[#0B2545]"
                      >
                        <option value="Pending">Pending</option>
                        <option value="Assigned">Assigned</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Resolved">Resolved</option>
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {section === 'content' && (
            <div className="space-y-6">
              <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-6">
                <h2 className="font-display text-lg font-bold text-[#0B2545]">
                  Add Water-Saving Tip
                </h2>
                <form onSubmit={handleAddTip} className="mt-4 space-y-3">
                  <div className="grid sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      value={tipTitle}
                      onChange={(e) => setTipTitle(e.target.value)}
                      placeholder="Tip title"
                      className="px-3 py-2 text-sm rounded-lg bg-white border border-[rgba(11,37,69,0.14)] text-[#0B2545]"
                    />
                    <select
                      value={tipCategory}
                      onChange={(e) => setTipCategory(e.target.value as TipCategory)}
                      className="px-3 py-2 text-sm rounded-lg border border-[rgba(11,37,69,0.14)] bg-white text-[#0B2545]"
                    >
                      <option value="tap">tap</option>
                      <option value="shower">shower</option>
                      <option value="flush">flush</option>
                      <option value="laundry">laundry</option>
                      <option value="garden">garden</option>
                    </select>
                    <select
                      value={tipHostel}
                      onChange={(e) => setTipHostel(e.target.value)}
                      className="px-3 py-2 text-sm rounded-lg border border-[rgba(11,37,69,0.14)] bg-white text-[#0B2545]"
                    >
                      {hostels.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>
                  <input
                    type="text"
                    value={tipSource}
                    onChange={(e) => setTipSource(e.target.value)}
                    placeholder="Source (e.g. EPA WaterSense)"
                    className="w-full px-3 py-2 text-sm rounded-lg bg-white border border-[rgba(11,37,69,0.14)] text-[#0B2545]"
                  />
                  <textarea
                    rows={2}
                    value={tipAction}
                    onChange={(e) => setTipAction(e.target.value)}
                    placeholder="Actionable instruction for hostel residents..."
                    className="w-full px-3 py-2 text-sm rounded-lg bg-white border border-[rgba(11,37,69,0.14)] text-[#0B2545]"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 text-sm font-semibold text-white bg-[#1D9FB8] hover:bg-[#17879E] rounded-lg cursor-pointer"
                  >
                    Publish Tip
                  </button>
                </form>
              </div>

              <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-6">
                <h3 className="font-display text-base font-bold text-[#0B2545] mb-3">
                  Seeded &amp; Published Tips ({tips.length})
                </h3>
                <div className="divide-y divide-[rgba(11,37,69,0.14)]">
                  {tips.map((t) => (
                    <div key={t.id} className="py-3 flex items-start justify-between gap-4">
                      <div>
                        <span className="inline-block px-2 py-0.5 rounded bg-[#E3F4F7] text-[#0B2545] text-xs font-semibold capitalize">
                          {t.category} · {t.hostel_area}
                        </span>
                        <p className="text-sm font-semibold text-[#0B2545] mt-1">{t.title}</p>
                        <p className="text-xs text-[#3B5A7A] mt-0.5">{t.action}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteTip(t.id)}
                        aria-label={`Delete tip ${t.title}`}
                        className="p-1.5 text-[#5C7893] hover:text-[#A2462C] cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {section === 'quiz' && (
            <div className="space-y-6">
              <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-6">
                <h2 className="font-display text-lg font-bold text-[#0B2545]">
                  Add Quiz Question
                </h2>
                <form onSubmit={handleAddQuestion} className="mt-4 space-y-3">
                  <input
                    type="text"
                    value={qText}
                    onChange={(e) => setQText(e.target.value)}
                    placeholder="Question text"
                    className="w-full px-3 py-2 text-sm rounded-lg bg-white border border-[rgba(11,37,69,0.14)] text-[#0B2545]"
                  />
                  <div className="grid sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={optA}
                      onChange={(e) => setOptA(e.target.value)}
                      placeholder="Option A"
                      className="px-3 py-2 text-sm rounded-lg bg-white border border-[rgba(11,37,69,0.14)] text-[#0B2545]"
                    />
                    <input
                      type="text"
                      value={optB}
                      onChange={(e) => setOptB(e.target.value)}
                      placeholder="Option B"
                      className="px-3 py-2 text-sm rounded-lg bg-white border border-[rgba(11,37,69,0.14)] text-[#0B2545]"
                    />
                    <input
                      type="text"
                      value={optC}
                      onChange={(e) => setOptC(e.target.value)}
                      placeholder="Option C"
                      className="px-3 py-2 text-sm rounded-lg bg-white border border-[rgba(11,37,69,0.14)] text-[#0B2545]"
                    />
                    <input
                      type="text"
                      value={optD}
                      onChange={(e) => setOptD(e.target.value)}
                      placeholder="Option D"
                      className="px-3 py-2 text-sm rounded-lg bg-white border border-[rgba(11,37,69,0.14)] text-[#0B2545]"
                    />
                  </div>
                  <div className="grid sm:grid-cols-4 gap-3">
                    <select
                      value={correctChoice}
                      onChange={(e) =>
                        setCorrectChoice(e.target.value as 'A' | 'B' | 'C' | 'D')
                      }
                      className="px-3 py-2 text-sm rounded-lg border border-[rgba(11,37,69,0.14)] bg-white text-[#0B2545]"
                    >
                      <option value="A">Correct: A</option>
                      <option value="B">Correct: B</option>
                      <option value="C">Correct: C</option>
                      <option value="D">Correct: D</option>
                    </select>
                    <input
                      type="text"
                      value={qExplanation}
                      onChange={(e) => setQExplanation(e.target.value)}
                      placeholder="Explanation shown after answering"
                      className="sm:col-span-3 px-3 py-2 text-sm rounded-lg bg-white border border-[rgba(11,37,69,0.14)] text-[#0B2545]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2 text-sm font-semibold text-white bg-[#1D9FB8] hover:bg-[#17879E] rounded-lg cursor-pointer"
                  >
                    Add Question
                  </button>
                </form>
              </div>

              <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-6">
                <h3 className="font-display text-base font-bold text-[#0B2545] mb-3">
                  Active Quiz Bank ({questions.length})
                </h3>
                <div className="divide-y divide-[rgba(11,37,69,0.14)]">
                  {questions.map((q, idx) => (
                    <div key={q.id} className="py-3 flex items-start justify-between gap-4">
                      <div>
                        <p className="text-sm font-semibold text-[#0B2545]">
                          {idx + 1}. {q.question}
                        </p>
                        <p className="text-xs text-[#3B5A7A] mt-1">
                          Correct:{' '}
                          <span className="font-mono font-bold text-[#1C6B51]">
                            {q.correct_choice}
                          </span>{' '}
                          · {q.explanation}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteQuestion(q.id)}
                        aria-label={`Delete question ${idx + 1}`}
                        className="p-1.5 text-[#5C7893] hover:text-[#A2462C] cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {section === 'campaigns' && (
            <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-[#0B2545]">
                Campus Campaign Authorization ({campaigns.length})
              </h2>
              {campaigns.map((c) => (
                <div
                  key={c.id}
                  className="p-4 rounded-lg border border-[rgba(11,37,69,0.14)] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <span className="inline-block px-2 py-0.5 rounded bg-[#E3F4F7] text-[#0B2545] text-xs font-semibold">
                      {c.campaign_type} · Submitted by {c.creator_name} ({c.club_name || 'Campus'})
                    </span>
                    <h3 className="font-display text-sm font-bold text-[#0B2545] mt-1.5">
                      {c.title}
                    </h3>
                    <p className="text-xs text-[#3B5A7A] mt-1">{c.description}</p>
                    <p className="text-xs text-[#5C7893] font-mono tabular-nums mt-1.5">
                      Target: {c.target_hostel} · {c.start_date} to {c.end_date} ·{' '}
                      <span className="font-semibold text-[#1D9FB8]">{c.participants_count} joined</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <StatusChip label={c.status} />
                    {c.status !== 'Active' && (
                      <button
                        type="button"
                        onClick={() => handleCampaignStatus(c.id, 'Active')}
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-[#1D9FB8] hover:bg-[#17879E] rounded-lg cursor-pointer"
                      >
                        Approve
                      </button>
                    )}
                    {c.status === 'Active' && (
                      <button
                        type="button"
                        onClick={() => handleCampaignStatus(c.id, 'Completed')}
                        className="px-3 py-1.5 text-xs font-semibold text-[#F4F1DE] bg-[#0B2545] hover:bg-[#13315C] rounded-lg cursor-pointer"
                      >
                        Mark Completed
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {section === 'rewards' && (
            <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-6">
              <h2 className="font-display text-lg font-bold text-[#0B2545] mb-4">
                Rewards &amp; Point Rules
              </h2>
              <div className="space-y-3 max-w-lg">
                {rewardRules.map((r) => (
                  <div
                    key={r.id}
                    className="p-4 rounded-lg border border-[rgba(11,37,69,0.14)] flex items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#0B2545]">{r.label}</p>
                      <p className="text-xs font-mono text-[#5C7893]">{r.action_key}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={1}
                        max={500}
                        defaultValue={r.points}
                        onBlur={(e) => handleUpdateRule(r.id, Number(e.target.value))}
                        className="w-20 px-2.5 py-1.5 text-sm font-mono rounded bg-white border border-[rgba(11,37,69,0.14)] text-right text-[#0B2545]"
                      />
                      <span className="text-xs text-[#5C7893]">pts</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {section === 'analytics' && (
            <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-6">
              <h2 className="font-display text-lg font-bold text-[#0B2545] mb-4">
                Campus-Wide Hostel Conservation Analytics
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-[rgba(11,37,69,0.14)] text-xs text-[#5C7893]">
                      <th className="py-2 pr-3 font-medium">Hostel / Block</th>
                      <th className="py-2 pr-3 font-medium text-right">Leaks Reported</th>
                      <th className="py-2 pr-3 font-medium text-right">Resolved</th>
                      <th className="py-2 pr-3 font-medium text-right">Pledges</th>
                      <th className="py-2 font-medium text-right">Completed</th>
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
          )}

          {section === 'ai-assistant' && (
            <AiAssistantSection userRole={user.sub_role} />
          )}

          {section === 'notifications' && (
            <div className="space-y-6">
              <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-6 space-y-4">
                <h2 className="font-display text-lg font-bold text-[#0B2545]">
                  Publish Official Campus Announcement
                </h2>
                <form onSubmit={handleBroadcast} className="space-y-3 max-w-2xl">
                  <textarea
                    rows={3}
                    value={announcement}
                    onChange={(e) => setAnnouncement(e.target.value)}
                    placeholder="Broadcast a campus-wide water conservation notice to all active residents, wardens, and staff..."
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-white border border-[rgba(11,37,69,0.14)] text-[#0B2545] focus:outline-none focus:border-[#1D9FB8]"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 text-sm font-semibold text-white bg-[#1D9FB8] hover:bg-[#17879E] rounded-lg cursor-pointer"
                  >
                    Send to All Active Users
                  </button>
                </form>
              </div>
              <NotificationsPanel
                notifications={notifications}
                onMarkAllRead={handleMarkAllRead}
              />
            </div>
          )}

          {section === 'settings' && (
            <ProfilePanel user={user} onPasswordChanged={() => loadData()} />
          )}
        </div>
      )}
    </DashboardShell>
  );
};
