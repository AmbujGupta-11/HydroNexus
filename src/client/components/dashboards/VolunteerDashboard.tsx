import React, { useCallback, useEffect, useState } from 'react';
import {
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  FileText,
  Flame,
  HelpCircle,
  LayoutDashboard,
  Megaphone,
  Sparkles,
  User,
  Users,
  Wrench,
} from 'lucide-react';
import type {
  CampaignRecord,
  LeakRecord,
  NotificationRecord,
  PledgeRecord,
  QuizAnswerRecord,
  QuizQuestionRecord,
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
import { LearnSection } from '../resident/LearnSection';
import { QuizSection } from '../resident/QuizSection';
import { PledgesSection } from '../resident/PledgesSection';
import { ReportLeakSection } from '../resident/ReportLeakSection';
import { AiAssistantSection } from '../resident/ExtrasSections';

interface LeaderboardRow {
  id: number;
  full_name: string;
  sub_role: string;
  hostel: string | null;
  club_name: string | null;
  total_points: number;
}

export const VolunteerDashboard: React.FC<{
  user: UserProfile;
  hostels: string[];
  onLogout: () => void;
}> = ({ user, hostels, onLogout }) => {
  const [section, setSection] = useState('overview');
  const [campaigns, setCampaigns] = useState<CampaignRecord[]>([]);
  const [tips, setTips] = useState<TipRecord[]>([]);
  const [questions, setQuestions] = useState<QuizQuestionRecord[]>([]);
  const [quizHistory, setQuizHistory] = useState<QuizAnswerRecord[]>([]);
  const [pledges, setPledges] = useState<PledgeRecord[]>([]);
  const [availableTips, setAvailableTips] = useState<TipRecord[]>([]);
  const [leaks, setLeaks] = useState<LeakRecord[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardRow[]>([]);
  const [hostelSummary, setHostelSummary] = useState<
    Array<{
      hostel: string;
      total_pledges: number;
      completed_pledges: number;
      total_leaks: number;
      resolved_leaks: number;
    }>
  >([]);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [campaignType, setCampaignType] = useState<'Campaign' | 'Daily Challenge' | 'Awareness Event'>('Campaign');
  const [targetHostel, setTargetHostel] = useState('All Hostels');
  const [startDate, setStartDate] = useState('2026-12-10');
  const [endDate, setEndDate] = useState('2026-12-20');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [
        campRes,
        tipsRes,
        quizRes,
        pledgeRes,
        leaksRes,
        rewardsRes,
        summaryRes,
        notifRes,
      ] = await Promise.all([
        apiFetch<{ campaigns: CampaignRecord[] }>('/api/campaigns'),
        apiFetch<{ tips: TipRecord[] }>('/api/tips'),
        apiFetch<{ questions: QuizQuestionRecord[]; history: QuizAnswerRecord[] }>('/api/quiz'),
        apiFetch<{ pledges: PledgeRecord[]; availableTips: TipRecord[] }>('/api/pledges'),
        apiFetch<{ leaks: LeakRecord[] }>('/api/leaks'),
        apiFetch<{ leaderboard: LeaderboardRow[] }>('/api/rewards'),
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
      setCampaigns(campRes.campaigns);
      setTips(tipsRes.tips);
      setQuestions(quizRes.questions);
      setQuizHistory(quizRes.history);
      setPledges(pledgeRes.pledges);
      setAvailableTips(pledgeRes.availableTips);
      setLeaks(leaksRes.leaks);
      setLeaderboard(rewardsRes.leaderboard);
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

  const handleCreateCampaign = async (
    e: React.FormEvent,
    overrideType?: 'Campaign' | 'Daily Challenge' | 'Awareness Event'
  ) => {
    e.preventDefault();
    setFeedback(null);
    try {
      const res = await apiFetch<{ message: string }>('/api/campaigns', {
        method: 'POST',
        body: JSON.stringify({
          title,
          description,
          campaignType: overrideType || campaignType,
          targetHostel,
          startDate,
          endDate,
        }),
      });
      setTitle('');
      setDescription('');
      setFeedback({ type: 'ok', text: res.message });
      await loadData();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to submit campaign.',
      });
    }
  };

  const activePledgeTipIds = new Set(
    pledges.filter((p) => !p.completed).map((p) => p.tip_id)
  );

  const navItems: NavItem[] = [
    { id: 'overview', label: 'Volunteer Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'campaigns', label: 'Campaign Management', icon: <Megaphone className="w-4 h-4" /> },
    { id: 'challenges', label: 'Daily Challenges', icon: <Flame className="w-4 h-4" /> },
    { id: 'events', label: 'Awareness Events', icon: <Calendar className="w-4 h-4" /> },
    { id: 'participation', label: 'Participation Tracking', icon: <Users className="w-4 h-4" /> },
    { id: 'leaderboard', label: 'Leaderboard', icon: <Award className="w-4 h-4" /> },
    { id: 'resources', label: 'Resource Centre', icon: <FileText className="w-4 h-4" /> },
    { id: 'impact', label: 'Impact Reports', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'learn', label: 'Learn', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'quiz', label: 'Quiz', icon: <HelpCircle className="w-4 h-4" /> },
    { id: 'pledges', label: 'My Pledges', icon: <CheckCircle2 className="w-4 h-4" /> },
    { id: 'report-leak', label: 'Report a Leak', icon: <Wrench className="w-4 h-4" /> },
    { id: 'ai-assistant', label: 'AI Assistant', icon: <Sparkles className="w-4 h-4" /> },
    { id: 'notifications', label: 'Notifications', icon: <Bell className="w-4 h-4" /> },
    { id: 'profile', label: 'Profile', icon: <User className="w-4 h-4" /> },
  ];

  const totalParticipants = campaigns.reduce((sum, c) => sum + c.participants_count, 0);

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
          Loading Volunteer dashboard...
        </div>
      ) : section === 'overview' ? (
        <div className="space-y-6">
          <DashboardHero
            eyebrow={`${user.club_name || 'Campus Sustainability Club'} · Volunteer Workspace`}
            depthTag="Sunlight → Midnight"
            title={`Welcome, ${user.full_name}`}
            description="Coordinate water conservation drives, publish daily challenges, and track resident participation. Official campus-wide campaigns require administrator approval before going live."
            actions={
              <>
                <button
                  type="button"
                  onClick={() => setSection('campaigns')}
                  className="px-4 py-2 text-xs font-semibold bg-[#1D9FB8] hover:bg-[#17879E] text-white rounded-lg cursor-pointer transition-colors"
                >
                  Create Campaign
                </button>
                <button
                  type="button"
                  onClick={() => setSection('leaderboard')}
                  className="px-4 py-2 text-xs font-semibold bg-[#0B2545] hover:bg-[#13315C] text-[#F4F1DE] border border-[#8EE3EF]/30 rounded-lg cursor-pointer transition-colors"
                >
                  Campus Leaderboard
                </button>
              </>
            }
          />

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-5">
              <p className="text-xs text-[#5C7893]">Total Campaigns</p>
              <p className="font-mono text-2xl font-bold text-[#0B2545] tabular-nums mt-1">
                {campaigns.length}
              </p>
            </div>
            <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-5">
              <p className="text-xs text-[#5C7893]">Active Drives</p>
              <p className="font-mono text-2xl font-bold text-[#1C6B51] tabular-nums mt-1">
                {campaigns.filter((c) => c.status === 'Active').length}
              </p>
              <div className="mt-2">
                <StatusChip label="Live" tone="done" />
              </div>
            </div>
            <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-5">
              <p className="text-xs text-[#5C7893]">Pending Approval</p>
              <p className="font-mono text-2xl font-bold text-[#8A5E0B] tabular-nums mt-1">
                {campaigns.filter((c) => c.status === 'Pending Approval').length}
              </p>
              <div className="mt-2">
                <StatusChip label="In Review" tone="progress" />
              </div>
            </div>
            <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-5">
              <p className="text-xs text-[#5C7893]">Total Registrations</p>
              <p className="font-mono text-2xl font-bold text-[#1D9FB8] tabular-nums mt-1">
                {totalParticipants}
              </p>
            </div>
          </div>
        </div>
      ) : section === 'campaigns' || section === 'challenges' || section === 'events' ? (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-6">
            <h2 className="font-display text-lg font-bold text-[#0B2545]">
              {section === 'challenges'
                ? 'Publish a Daily Water-Saving Challenge'
                : section === 'events'
                  ? 'Propose an Awareness Event / Seminar'
                  : 'Create Awareness Campaign'}
            </h2>
            <p className="text-xs text-[#5C7893] mt-1">
              Submissions enter <span className="font-semibold text-[#8A5E0B]">Pending Approval</span>{' '}
              until authorized by the Administrator for campus-wide visibility.
            </p>

            <form
              onSubmit={(e) =>
                handleCreateCampaign(
                  e,
                  section === 'challenges'
                    ? 'Daily Challenge'
                    : section === 'events'
                      ? 'Awareness Event'
                      : campaignType
                )
              }
              className="mt-4 space-y-4"
            >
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

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#5C7893] mb-1">
                    Title
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Weekend Bucket-Bath Drive"
                    className="w-full px-3.5 py-2 text-sm rounded-lg bg-white border border-[rgba(11,37,69,0.14)] text-[#0B2545] focus:outline-none focus:border-[#1D9FB8]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5C7893] mb-1">
                    Target Hostel / Area
                  </label>
                  <select
                    value={targetHostel}
                    onChange={(e) => setTargetHostel(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-[rgba(11,37,69,0.14)] bg-white text-[#0B2545] focus:outline-none focus:border-[#1D9FB8]"
                  >
                    <option value="All Hostels">All Hostels</option>
                    {hostels.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-4">
                {section === 'campaigns' && (
                  <div>
                    <label className="block text-xs font-semibold text-[#5C7893] mb-1">
                      Activity Type
                    </label>
                    <select
                      value={campaignType}
                      onChange={(e) =>
                        setCampaignType(
                          e.target.value as 'Campaign' | 'Daily Challenge' | 'Awareness Event'
                        )
                      }
                      className="w-full px-3.5 py-2 text-sm rounded-lg border border-[rgba(11,37,69,0.14)] bg-white text-[#0B2545] focus:outline-none focus:border-[#1D9FB8]"
                    >
                      <option value="Campaign">Campaign</option>
                      <option value="Daily Challenge">Daily Challenge</option>
                      <option value="Awareness Event">Awareness Event</option>
                    </select>
                  </div>
                )}
                <div>
                  <label className="block text-xs font-semibold text-[#5C7893] mb-1">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm rounded-lg bg-white border border-[rgba(11,37,69,0.14)] text-[#0B2545] focus:outline-none focus:border-[#1D9FB8]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#5C7893] mb-1">
                    End Date
                  </label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm rounded-lg bg-white border border-[rgba(11,37,69,0.14)] text-[#0B2545] focus:outline-none focus:border-[#1D9FB8]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#5C7893] mb-1">
                  Description &amp; Student Call-to-Action
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Outline the goal, schedule, and water-saving target..."
                  className="w-full px-3.5 py-2 text-sm rounded-lg bg-white border border-[rgba(11,37,69,0.14)] text-[#0B2545] focus:outline-none focus:border-[#1D9FB8]"
                />
              </div>

              <button
                type="submit"
                className="px-4 py-2 text-sm font-semibold text-white bg-[#1D9FB8] hover:bg-[#17879E] rounded-lg cursor-pointer"
              >
                Submit for Publishing
              </button>
            </form>
          </div>

          <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-6 space-y-3">
            <h3 className="font-display text-base font-bold text-[#0B2545]">
              All Club Initiatives ({campaigns.length})
            </h3>
            {campaigns.map((c) => (
              <div
                key={c.id}
                className="p-4 rounded-lg border border-[rgba(11,37,69,0.14)] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <span className="inline-block px-2 py-0.5 rounded bg-[#E3F4F7] text-[#0B2545] text-xs font-semibold">
                    {c.campaign_type} · {c.target_hostel} · {c.start_date} to {c.end_date}
                  </span>
                  <p className="font-display text-sm font-bold text-[#0B2545] mt-1.5">
                    {c.title}
                  </p>
                  <p className="text-xs text-[#3B5A7A] mt-1">{c.description}</p>
                </div>
                <div className="text-right shrink-0 space-y-1">
                  <div>
                    <StatusChip label={c.status} />
                  </div>
                  <p className="text-xs text-[#5C7893] font-mono tabular-nums">
                    {c.participants_count} joined
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : section === 'participation' ? (
        <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-6">
          <h2 className="font-display text-lg font-bold text-[#0B2545] mb-4">
            Campaign Participation Tracking
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-[rgba(11,37,69,0.14)] text-xs text-[#5C7893]">
                  <th className="py-2 pr-3 font-medium">Initiative</th>
                  <th className="py-2 pr-3 font-medium">Type</th>
                  <th className="py-2 pr-3 font-medium">Target</th>
                  <th className="py-2 pr-3 font-medium">Status</th>
                  <th className="py-2 font-medium text-right">Participants</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(11,37,69,0.14)]">
                {campaigns.map((c) => (
                  <tr key={c.id}>
                    <td className="py-2.5 pr-3 font-medium text-[#0B2545]">{c.title}</td>
                    <td className="py-2.5 pr-3 text-xs text-[#3B5A7A]">{c.campaign_type}</td>
                    <td className="py-2.5 pr-3 text-xs text-[#5C7893]">{c.target_hostel}</td>
                    <td className="py-2.5 pr-3">
                      <StatusChip label={c.status} />
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums font-semibold text-[#0B2545]">
                      {c.participants_count}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : section === 'leaderboard' ? (
        <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-6">
          <h2 className="font-display text-lg font-bold text-[#0B2545] mb-4">
            Campus Conservation Leaderboard
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-[rgba(11,37,69,0.14)] text-xs text-[#5C7893]">
                  <th className="py-2 pr-3 font-medium">Rank</th>
                  <th className="py-2 pr-3 font-medium">Member</th>
                  <th className="py-2 pr-3 font-medium">Role</th>
                  <th className="py-2 pr-3 font-medium">Hostel / Club</th>
                  <th className="py-2 font-medium text-right">Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(11,37,69,0.14)]">
                {leaderboard.map((row, idx) => (
                  <tr key={row.id}>
                    <td className="py-2.5 pr-3 font-mono font-semibold text-[#1D9FB8]">
                      #{idx + 1}
                    </td>
                    <td className="py-2.5 pr-3 font-medium text-[#0B2545]">{row.full_name}</td>
                    <td className="py-2.5 pr-3 text-xs text-[#3B5A7A]">{row.sub_role}</td>
                    <td className="py-2.5 pr-3 text-xs text-[#5C7893]">
                      {row.club_name || row.hostel || 'Campus'}
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums font-bold text-[#0B2545]">
                      {row.total_points}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : section === 'resources' ? (
        <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#0B2545]">
            Volunteer Awareness Resource Centre
          </h2>
          <p className="text-sm text-[#3B5A7A]">
            Ready-to-use campus talking points and briefing sheets for hostel floor walks.
          </p>
          <div className="grid md:grid-cols-2 gap-4">
            {[
              {
                title: 'Washbasin Tap Audit Checklist',
                detail:
                  'Check spring-return push taps across ground and 1st-floor washrooms; log any continuous drip in Report a Leak.',
              },
              {
                title: '5-Minute Hostel Noticeboard Brief',
                detail:
                  'Key stats: 1 drip/sec = 30+ L/day (USGS); Tap off while brushing = 10–12 L saved per session (EPA WaterSense).',
              },
              {
                title: 'Laundry Room Full-Load Poster Copy',
                detail:
                  'Coordinate room laundry loads with floor mates to avoid half-empty machine runs.',
              },
              {
                title: 'Dual-Flush Cistern Orientation Guide',
                detail:
                  'Brief first-year residents on using the 3L half-flush button vs 6L full-flush.',
              },
            ].map((res) => (
              <div
                key={res.title}
                className="p-4 rounded-lg border border-[rgba(11,37,69,0.14)] bg-[#E3F4F7]/40"
              >
                <h3 className="font-display text-sm font-bold text-[#0B2545]">{res.title}</h3>
                <p className="text-xs text-[#3B5A7A] mt-1.5 leading-relaxed">{res.detail}</p>
              </div>
            ))}
          </div>
        </div>
      ) : section === 'impact' ? (
        <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-6">
          <h2 className="font-display text-lg font-bold text-[#0B2545] mb-4">
            Hostel-Wise Impact Report
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-[rgba(11,37,69,0.14)] text-xs text-[#5C7893]">
                  <th className="py-2 pr-3 font-medium">Hostel</th>
                  <th className="py-2 pr-3 font-medium text-right">Total Pledges</th>
                  <th className="py-2 pr-3 font-medium text-right">Completed</th>
                  <th className="py-2 pr-3 font-medium text-right">Leaks Logged</th>
                  <th className="py-2 font-medium text-right">Resolved</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(11,37,69,0.14)]">
                {hostelSummary.map((h) => (
                  <tr key={h.hostel}>
                    <td className="py-2.5 pr-3 font-medium text-[#0B2545]">{h.hostel}</td>
                    <td className="py-2.5 pr-3 text-right font-mono tabular-nums">
                      {h.total_pledges}
                    </td>
                    <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-[#1C6B51] font-semibold">
                      {h.completed_pledges}
                    </td>
                    <td className="py-2.5 pr-3 text-right font-mono tabular-nums">
                      {h.total_leaks}
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums text-[#1D9FB8] font-semibold">
                      {h.resolved_leaks}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : section === 'learn' ? (
        <LearnSection
          tips={tips}
          hostels={hostels}
          defaultHostel={user.hostel}
          activePledgeTipIds={activePledgeTipIds}
          canPledge={true}
          onPledgeCreated={() => loadData()}
        />
      ) : section === 'quiz' ? (
        <QuizSection
          questions={questions}
          history={quizHistory}
          onQuizCompleted={() => loadData()}
        />
      ) : section === 'pledges' ? (
        <PledgesSection
          pledges={pledges}
          availableTips={availableTips}
          onPledgesChanged={() => loadData()}
          onFindMoreTips={() => setSection('learn')}
        />
      ) : section === 'report-leak' ? (
        <ReportLeakSection
          hostels={hostels}
          defaultHostel={user.hostel}
          leaks={leaks}
          onLeakSubmitted={() => loadData()}
        />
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
