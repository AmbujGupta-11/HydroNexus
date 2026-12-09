import React, { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  BookOpen,
  CheckCircle2,
  Droplets,
  HelpCircle,
  LayoutDashboard,
  Sparkles,
  User,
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

interface StudentDashboardProps {
  user: UserProfile;
  hostels: string[];
  onLogout: () => void;
}

export const StudentDashboard: React.FC<StudentDashboardProps> = ({
  user,
  hostels,
  onLogout,
}) => {
  const [section, setSection] = useState('overview');
  const [tips, setTips] = useState<TipRecord[]>([]);
  const [questions, setQuestions] = useState<QuizQuestionRecord[]>([]);
  const [quizHistory, setQuizHistory] = useState<QuizAnswerRecord[]>([]);
  const [pledges, setPledges] = useState<PledgeRecord[]>([]);
  const [availableTips, setAvailableTips] = useState<TipRecord[]>([]);
  const [leaks, setLeaks] = useState<LeakRecord[]>([]);
  const [campaigns, setCampaigns] = useState<CampaignRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const [
        tipsRes,
        quizRes,
        pledgeRes,
        leaksRes,
        campaignsRes,
        notifRes,
      ] = await Promise.all([
        apiFetch<{ tips: TipRecord[] }>('/api/tips'),
        apiFetch<{ questions: QuizQuestionRecord[]; history: QuizAnswerRecord[] }>('/api/quiz'),
        apiFetch<{ pledges: PledgeRecord[]; availableTips: TipRecord[] }>('/api/pledges'),
        apiFetch<{ leaks: LeakRecord[] }>('/api/leaks'),
        apiFetch<{ campaigns: CampaignRecord[] }>('/api/campaigns'),
        apiFetch<{ notifications: NotificationRecord[] }>('/api/notifications'),
      ]);
      setTips(tipsRes.tips);
      setQuestions(quizRes.questions);
      setQuizHistory(quizRes.history);
      setPledges(pledgeRes.pledges);
      setAvailableTips(pledgeRes.availableTips);
      setLeaks(leaksRes.leaks);
      setCampaigns(campaignsRes.campaigns);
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

  const handleJoinCampaign = async (campaignId: number) => {
    await apiFetch(`/api/campaigns/${campaignId}/register`, { method: 'POST' });
    await loadData();
  };

  const navItems: NavItem[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'learn', label: 'Learn', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'quiz', label: 'Quiz', icon: <HelpCircle className="w-4 h-4" /> },
    { id: 'pledges', label: 'My Pledges', icon: <CheckCircle2 className="w-4 h-4" /> },
    { id: 'report-leak', label: 'Report a Leak', icon: <Wrench className="w-4 h-4" /> },
    { id: 'ai-assistant', label: 'AI Assistant', icon: <Sparkles className="w-4 h-4" /> },
    { id: 'notifications', label: 'Notifications', icon: <Bell className="w-4 h-4" /> },
    { id: 'profile', label: 'Profile', icon: <User className="w-4 h-4" /> },
  ];

  const activePledgeTipIds = new Set(
    pledges.filter((p) => !p.completed).map((p) => p.tip_id)
  );
  const completedCount = pledges.filter((p) => p.completed).length;
  const correctQuizCount = quizHistory.filter((q) => q.is_correct).length;
  const quizAccuracyPct =
    quizHistory.length > 0 ? Math.round((correctQuizCount / quizHistory.length) * 100) : 0;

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
          Loading your HydroNexus student workspace...
        </div>
      ) : section === 'overview' ? (
        <div className="space-y-6">
          <DashboardHero
            eyebrow={`${user.hostel || 'GLA University Hostel'} · Student Dashboard`}
            depthTag="Sunlight → Midnight"
            title={`Welcome back, ${user.full_name}`}
            description="Learn practical hostel water-saving tips, track your conservation pledges, and report dripping taps or pipe leaks directly to your warden."
            actions={
              <>
                <button
                  type="button"
                  onClick={() => setSection('learn')}
                  className="px-4 py-2 text-xs font-semibold bg-[#1D9FB8] hover:bg-[#17879E] text-white rounded-lg cursor-pointer transition-colors"
                >
                  Explore Hostel Tips
                </button>
                <button
                  type="button"
                  onClick={() => setSection('report-leak')}
                  className="px-4 py-2 text-xs font-semibold bg-[#0B2545] hover:bg-[#13315C] text-[#F4F1DE] border border-[#8EE3EF]/30 rounded-lg cursor-pointer transition-colors"
                >
                  Report a Leak
                </button>
              </>
            }
          />

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-5">
              <p className="text-xs text-[#5C7893]">Active Pledges</p>
              <p className="font-mono text-2xl font-bold text-[#0B2545] tabular-nums mt-1">
                {activePledgeTipIds.size}
              </p>
              <div className="mt-2">
                <StatusChip label={`${completedCount} completed`} tone="done" />
              </div>
            </div>
            <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-5">
              <p className="text-xs text-[#5C7893]">Quiz Answers</p>
              <p className="font-mono text-2xl font-bold text-[#0B2545] tabular-nums mt-1">
                {quizHistory.length}
              </p>
              <p className="text-xs text-[#3B5A7A] mt-2">
                {correctQuizCount} correct
              </p>
            </div>
            <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-5">
              <p className="text-xs text-[#5C7893]">Leaks Reported</p>
              <p className="font-mono text-2xl font-bold text-[#0B2545] tabular-nums mt-1">
                {leaks.length}
              </p>
              <p className="text-xs text-[#1C6B51] font-medium mt-2">
                {leaks.filter((l) => l.status === 'Resolved').length} resolved
              </p>
            </div>
            <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-5">
              <p className="text-xs text-[#5C7893]">Quiz Accuracy</p>
              <p className="font-mono text-2xl font-bold text-[#1D9FB8] tabular-nums mt-1">
                {quizAccuracyPct}%
              </p>
              <p className="text-xs text-[#5C7893] mt-2">
                {questions.length}-question learning check
              </p>
            </div>
          </div>

          {/* Active Campus Campaigns */}
          <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-6">
            <div className="flex items-center gap-2 mb-4">
              <Droplets className="w-5 h-5 text-[#1D9FB8]" aria-hidden="true" />
              <h3 className="font-display text-base font-bold text-[#0B2545]">
                Active Campus Campaigns &amp; Challenges
              </h3>
            </div>
            {campaigns.length === 0 ? (
              <p className="text-sm text-[#5C7893]">No active campaigns right now.</p>
            ) : (
              <div className="grid md:grid-cols-2 gap-4">
                {campaigns.map((c) => (
                  <div
                    key={c.id}
                    className="p-4 rounded-lg border border-[rgba(11,37,69,0.14)] bg-white flex flex-col justify-between gap-3"
                  >
                    <div>
                      <span className="inline-block px-2 py-0.5 rounded bg-[#E3F4F7] text-[#0B2545] text-xs font-semibold">
                        {c.campaign_type} · {c.target_hostel}
                      </span>
                      <h4 className="font-display text-sm font-bold text-[#0B2545] mt-2">
                        {c.title}
                      </h4>
                      <p className="text-xs text-[#3B5A7A] mt-1">{c.description}</p>
                    </div>
                    <div className="flex items-center justify-between pt-2.5 border-t border-[rgba(11,37,69,0.14)] text-xs">
                      <span className="text-[#5C7893] font-mono tabular-nums">
                        {c.participants_count} joined · ends {c.end_date}
                      </span>
                      <button
                        type="button"
                        disabled={c.is_registered}
                        onClick={() => handleJoinCampaign(c.id)}
                        className={`px-3 py-1 rounded-md font-semibold cursor-pointer ${
                          c.is_registered
                            ? 'bg-[#DDF2EA] text-[#1C6B51]'
                            : 'bg-[#1D9FB8] text-white hover:bg-[#17879E]'
                        }`}
                      >
                        {c.is_registered ? 'Joined' : 'Join Drive'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : section === 'learn' ? (
        <LearnSection
          tips={tips}
          hostels={hostels}
          defaultHostel={user.hostel}
          activePledgeTipIds={activePledgeTipIds}
          canPledge={false}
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
