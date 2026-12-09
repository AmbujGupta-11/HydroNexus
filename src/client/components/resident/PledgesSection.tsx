import React, { useMemo, useState } from 'react';
import { Check, Plus } from 'lucide-react';
import type { PledgeRecord, TipRecord } from '../../../shared/types';
import { apiFetch } from '../../api';
import { StatusChip } from '../SharedPanels';

interface PledgesSectionProps {
  pledges: PledgeRecord[];
  availableTips: TipRecord[];
  onPledgesChanged: () => void;
  onFindMoreTips?: () => void;
}

type PledgeFilter = 'all' | 'in_progress' | 'completed';

export const PledgesSection: React.FC<PledgesSectionProps> = ({
  pledges,
  availableTips,
  onPledgesChanged,
  onFindMoreTips,
}) => {
  const [busyId, setBusyId] = useState<number | null>(null);
  const [filter, setFilter] = useState<PledgeFilter>('all');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const activePledges = pledges.filter((p) => !p.completed);
  const completedPledges = pledges.filter((p) => p.completed);
  const activeTipIds = new Set(activePledges.map((p) => p.tip_id));

  const totalPledges = pledges.length;
  const completedCount = completedPledges.length;
  const completionPct =
    totalPledges > 0 ? Math.round((completedCount / totalPledges) * 100) : 0;

  // Map 0..100% into SVG viewport (0..200) water surface Y coordinate
  const waterSurfaceY = 186 - (completionPct / 100) * 172;

  const filteredPledges = useMemo(() => {
    if (filter === 'in_progress') return activePledges;
    if (filter === 'completed') return completedPledges;
    // Show completed first or active cleanly — match natural chronological mix
    return [...completedPledges, ...activePledges];
  }, [filter, activePledges, completedPledges]);

  const handleComplete = async (pledgeId: number) => {
    setFeedback(null);
    setBusyId(pledgeId);
    try {
      const res = await apiFetch<{ message: string }>(`/api/pledges/${pledgeId}/complete`, {
        method: 'PATCH',
      });
      setFeedback({ type: 'ok', text: res.message });
      onPledgesChanged();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to mark complete.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleTakePledge = async (tipId: number) => {
    setFeedback(null);
    setBusyId(tipId);
    try {
      const res = await apiFetch<{ message: string }>('/api/pledges', {
        method: 'POST',
        body: JSON.stringify({ tipId }),
      });
      setFeedback({ type: 'ok', text: res.message });
      onPledgesChanged();
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to take pledge.',
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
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

      {/* Pledge Meter + Active & Finished Tracker */}
      <div className="grid lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Circular Pledge Meter Card */}
        <div className="lg:col-span-4 bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-6 flex flex-col items-center justify-center text-center">
          <div className="relative w-44 h-44 mx-auto">
            <svg
              viewBox="0 0 200 200"
              className="w-full h-full"
              role="img"
              aria-label={`Pledge completion meter: ${completionPct}% (${completedCount} of ${totalPledges} pledges done)`}
            >
              <defs>
                <clipPath id="pledge-meter-circle">
                  <circle cx="100" cy="100" r="90" />
                </clipPath>
              </defs>

              {/* Mist sky background inside vessel */}
              <circle cx="100" cy="100" r="90" fill="#E3F4F7" />

              {/* Layered Teal Water Fill */}
              <g clipPath="url(#pledge-meter-circle)">
                {/* Back wave */}
                <path
                  d={`M -10 ${waterSurfaceY - 4} Q 45 ${waterSurfaceY - 14}, 100 ${waterSurfaceY - 3} T 210 ${waterSurfaceY - 5} L 210 210 L -10 210 Z`}
                  fill="#67C9D9"
                  className="transition-all duration-300"
                />
                {/* Front primary water fill */}
                <path
                  d={`M -10 ${waterSurfaceY + 2} Q 50 ${waterSurfaceY + 12}, 105 ${waterSurfaceY} T 210 ${waterSurfaceY + 3} L 210 210 L -10 210 Z`}
                  fill="#1D9FB8"
                  className="transition-all duration-300"
                />
                {/* Subtle deeper abyss bottom tint */}
                <rect
                  x="0"
                  y={Math.min(198, waterSurfaceY + 42)}
                  width="200"
                  height="200"
                  fill="#14869D"
                  fillOpacity="0.35"
                />
              </g>

              {/* Outer Abyss Ring */}
              <circle
                cx="100"
                cy="100"
                r="90"
                fill="none"
                stroke="#0B2545"
                strokeWidth="4"
              />
            </svg>

            {/* Centered Completion Percentage */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <span className="font-sans text-3xl font-bold text-[#0B2545] tabular-nums tracking-tight">
                {completionPct}%
              </span>
            </div>
          </div>

          <h2 className="font-display text-lg font-bold text-[#0B2545] tabular-nums mt-5">
            {completedCount} of {totalPledges} {totalPledges === 1 ? 'pledge' : 'pledges'} done
          </h2>
          <p className="text-xs sm:text-sm text-[#5C7893] mt-1.5 max-w-[230px] leading-relaxed">
            {totalPledges === 0
              ? 'Take a campus pledge below to start filling your conservation meter.'
              : activePledges.length > 0
                ? 'Complete an active pledge to raise your water level.'
                : 'Every pledge is complete! Add another water-saving habit below.'}
          </p>

          {onFindMoreTips && (
            <button
              type="button"
              onClick={onFindMoreTips}
              className="mt-5 px-4 py-2 text-xs font-semibold text-white bg-[#1D9FB8] hover:bg-[#17879E] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              Find more tips
            </button>
          )}
        </div>

        {/* Right: Active and Finished Pledges */}
        <div className="lg:col-span-8 bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-6 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[rgba(11,37,69,0.14)]">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0B2545]">
                Active and finished
              </h2>
              <p className="text-xs text-[#5C7893] mt-0.5">
                Check off a pledge once you follow through to update your meter.
              </p>
            </div>

            <div className="flex items-center gap-1.5" role="group" aria-label="Filter pledges">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'in_progress', label: 'In Progress' },
                  { id: 'completed', label: 'Completed' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    filter === tab.id
                      ? 'bg-[#0B2545] text-[#F4F1DE]'
                      : 'bg-[#E3F4F7] text-[#3B5A7A] hover:text-[#0B2545]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {filteredPledges.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#3B5A7A]">
              {totalPledges === 0
                ? 'You have no pledges yet. Choose one from Available Campus Pledges below.'
                : 'No pledges match the selected filter.'}
            </div>
          ) : (
            <div className="divide-y divide-[rgba(11,37,69,0.14)]">
              {filteredPledges.map((p) => (
                <div
                  key={p.id}
                  className="py-4 flex items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <button
                      type="button"
                      disabled={p.completed || busyId === p.id}
                      onClick={() => !p.completed && handleComplete(p.id)}
                      aria-label={
                        p.completed
                          ? `${p.tip_title} completed`
                          : `Mark ${p.tip_title} complete`
                      }
                      className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                        p.completed
                          ? 'bg-[#1D9FB8] text-white cursor-default'
                          : 'border-2 border-[#1D9FB8] bg-white hover:bg-[#E3F4F7] text-transparent hover:text-[#1D9FB8] cursor-pointer'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>

                    <div className="min-w-0">
                      <h3
                        className={`text-sm sm:text-base font-semibold ${
                          p.completed ? 'line-through text-[#5C7893]' : 'text-[#0B2545]'
                        }`}
                      >
                        {p.tip_title}
                      </h3>
                      <p className="text-xs text-[#5C7893] mt-0.5 font-mono tabular-nums">
                        Started {p.start_date}
                        {p.completed && p.completed_date ? ` · Completed ${p.completed_date}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0">
                    {p.completed ? (
                      <StatusChip label="Completed" tone="done" />
                    ) : (
                      <button
                        type="button"
                        disabled={busyId === p.id}
                        onClick={() => handleComplete(p.id)}
                        className="cursor-pointer"
                        title="Click to mark pledge completed"
                      >
                        <StatusChip
                          label={busyId === p.id ? 'Saving...' : 'In Progress'}
                          tone="progress"
                        />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Available Pledges */}
      <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-6">
        <h3 className="font-display text-base font-bold text-[#0B2545]">
          Available Campus Pledges
        </h3>
        <p className="text-xs text-[#5C7893] mt-0.5">
          Take a pledge here to add it to your meter. You cannot take the same pledge twice while it is already active.
        </p>

        <div className="mt-4 grid md:grid-cols-2 gap-3">
          {availableTips.map((tip) => {
            const isActive = activeTipIds.has(tip.id);
            return (
              <div
                key={tip.id}
                className="p-4 rounded-lg border border-[rgba(11,37,69,0.14)] flex items-start justify-between gap-3 bg-white"
              >
                <div className="min-w-0">
                  <p className="text-xs text-[#1D9FB8] font-semibold capitalize">
                    {tip.category} · {tip.hostel_area}
                  </p>
                  <p className="text-sm font-semibold text-[#0B2545] mt-0.5">
                    {tip.title}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isActive || busyId === tip.id}
                  onClick={() => handleTakePledge(tip.id)}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-[#DDF2EA] text-[#1C6B51]'
                      : 'bg-[#E3F4F7] hover:bg-[#1D9FB8] text-[#0B2545] hover:text-white transition-colors'
                  }`}
                >
                  {!isActive && <Plus className="w-3.5 h-3.5" aria-hidden="true" />}
                  <span>{isActive ? 'Active' : 'Take Pledge'}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
