import React, { useMemo, useState } from 'react';
import { BookOpen, Check, CheckSquare, Droplets, ExternalLink, Info, Search } from 'lucide-react';
import type { PledgeRecord, TipCategory, TipRecord } from '../../../shared/types';
import { apiFetch } from '../../api';

interface LearnSectionProps {
  tips: TipRecord[];
  hostels: string[];
  defaultHostel?: string | null;
  activePledgeTipIds: Set<number>;
  canPledge: boolean;
  onPledgeCreated: (pledge: PledgeRecord, msg: string) => void;
}

const CATEGORIES: Array<{ id: 'all' | TipCategory; label: string }> = [
  { id: 'all', label: 'All Fixtures' },
  { id: 'tap', label: 'Tap' },
  { id: 'shower', label: 'Shower' },
  { id: 'flush', label: 'Flush' },
  { id: 'laundry', label: 'Laundry' },
  { id: 'garden', label: 'Garden' },
];

const LEARNING_HIGHLIGHTS = [
  'How everyday habits reduce unnecessary water use.',
  'Why even small leaks deserve attention.',
  'How rainwater harvesting, meters and water audits help campuses.',
  'What to do when you notice a leak or water wastage.',
];

const KEY_FACTS = [
  {
    label: 'Daily Brushing Habit',
    stat: 'Up to 8 US gal/day saved',
    detail:
      'Turning off the tap while brushing avoids continuous flow when water is not needed (US EPA guidance example).',
  },
  {
    label: 'Persistent Tap Drips',
    stat: '3,000+ US gal/year wasted',
    detail:
      'According to US EPA guidance, a faucet dripping once every second can waste more than 3,000 US gallons annually.',
  },
  {
    label: 'Finite Freshwater',
    stat: 'Limited accessible supply',
    detail:
      "Most of Earth's water is saline and much freshwater is locked in ice or underground, making accessible freshwater scarce (USGS).",
  },
  {
    label: 'Campus Systems & Audits',
    stat: 'Meters · Budgets · RWH',
    detail:
      "India's Jal Shakti Campus framework recommends metering bulk tanks, conducting water audits, and recharging groundwater via rainwater harvesting.",
  },
];

const QUICK_PRACTICE_CHECKLIST = [
  'Turn off taps when water is not needed.',
  'Report dripping taps, leaking pipes and overflowing tanks promptly.',
  'Use only the water needed for cleaning and washing.',
  'Run washing machines with full loads when appropriate.',
  'Avoid watering plants or paved areas unnecessarily.',
  'Support campus water audits, metering and rainwater harvesting.',
  'Use treated wastewater only for approved, suitable non-drinking purposes.',
  'Keep measured savings separate from estimates.',
];

const GUIDE_SOURCES = [
  {
    title: 'US Environmental Protection Agency — Simple Steps to Save Water',
    url: 'https://www.epa.gov/sites/default/files/2017-03/documents/ws-simple-steps-to-save-water.pdf',
    summary: 'Leak savings, brushing habits, shower and laundry practices.',
  },
  {
    title: 'US EPA WaterSense — Statistics and Facts',
    url: 'https://www.epa.gov/watersense/statistics-and-facts',
    summary: 'Household leak estimates and water-efficiency facts.',
  },
  {
    title: 'US Geological Survey — Water Use Questions & Answers',
    url: 'https://www.usgs.gov/water-science-school/science/water-use-questions-answers',
    summary: 'Water use and how persistent leaks add up.',
  },
  {
    title: 'Government of India, Ministry of Education — Jal Shakti Campus and Jal Shakti Gram',
    url: 'https://www.education.gov.in/sites/upload_files/mhrd/files/Jal_Shakti_Campus_and_Jal_Shakti_Gram_0.pdf',
    summary: 'Campus water budgeting, audits, metering, tank monitoring and rainwater harvesting.',
  },
  {
    title: 'Press Information Bureau, Government of India — Measures under Jal Shakti Abhiyan',
    url: 'https://www.pib.gov.in/PressNoteDetails.aspx?ModuleId=3&NoteId=151914',
    summary: 'Rainwater harvesting, treated wastewater reuse and water-body rejuvenation.',
  },
];

export const LearnSection: React.FC<LearnSectionProps> = ({
  tips,
  hostels,
  defaultHostel,
  activePledgeTipIds,
  canPledge,
  onPledgeCreated,
}) => {
  const [selectedHostel, setSelectedHostel] = useState<string>('');
  const [category, setCategory] = useState<'all' | TipCategory>('all');
  const [keyword, setKeyword] = useState('');
  const [busyTipId, setBusyTipId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const featuredHostel = selectedHostel || defaultHostel || '';

  const tapHighlightTip = useMemo(() => {
    if (!featuredHostel) return null;
    return (
      tips.find((t) => t.category === 'tap' && t.hostel_area === featuredHostel) ||
      tips.find((t) => t.category === 'tap') ||
      null
    );
  }, [tips, featuredHostel]);

  const filteredTips = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return tips.filter((tip) => {
      if (category !== 'all' && tip.category !== category) return false;
      if (selectedHostel && tip.hostel_area !== selectedHostel && tip.category !== 'tap') {
        return false;
      }
      if (q) {
        const hay = `${tip.title} ${tip.action} ${tip.source} ${tip.hostel_area} ${tip.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tips, category, selectedHostel, keyword]);

  const handleTakePledge = async (tipId: number) => {
    setFeedback(null);
    setBusyTipId(tipId);
    try {
      const res = await apiFetch<{ pledge: PledgeRecord; message: string }>('/api/pledges', {
        method: 'POST',
        body: JSON.stringify({ tipId }),
      });
      onPledgeCreated(res.pledge, res.message);
      setFeedback({ type: 'ok', text: res.message });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to record pledge.',
      });
    } finally {
      setBusyTipId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Water Conservation Learning Guide Overview & Key Facts */}
      <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-5 sm:p-6 space-y-5">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#0B2545] text-[#8EE3EF] flex items-center justify-center shrink-0">
            <BookOpen className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold text-[#1D9FB8]">
              Water Conservation Learning Guide
            </p>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#0B2545] mt-0.5">
              Every Drop Matters: Facts &amp; Everyday Campus Practices
            </h2>
            <p className="text-sm text-[#3B5A7A] mt-1">
              Learn the facts, build water-wise habits, and help make GLA University more sustainable.
            </p>
          </div>
        </div>

        {/* What You Will Learn */}
        <div className="p-4 rounded-lg bg-[#E3F4F7]/65 border border-[rgba(11,37,69,0.14)]">
          <h3 className="font-display text-sm font-bold text-[#0B2545]">
            What You Will Learn
          </h3>
          <ul className="mt-2.5 grid sm:grid-cols-2 gap-2 text-xs sm:text-sm text-[#3B5A7A]">
            {LEARNING_HIGHLIGHTS.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <span
                  className="w-1.5 h-1.5 rounded-full bg-[#1D9FB8] mt-1.5 shrink-0"
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Verified Water Conservation Facts */}
        <div>
          <h3 className="font-display text-base font-bold text-[#0B2545] mb-3">
            Key Water Conservation Facts
          </h3>
          <div className="grid sm:grid-cols-2 gap-3.5">
            {KEY_FACTS.map((fact) => (
              <div
                key={fact.label}
                className="p-4 rounded-lg border border-[rgba(11,37,69,0.14)] bg-white"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#5C7893]">{fact.label}</span>
                  <span className="font-mono tabular-nums text-xs font-semibold text-[#1D9FB8]">
                    {fact.stat}
                  </span>
                </div>
                <p className="text-sm text-[#3B5A7A] mt-2 leading-relaxed">{fact.detail}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Statistics Note */}
        <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-[#F4F1DE] border border-[rgba(11,37,69,0.14)] text-xs text-[#3B5A7A]">
          <Info className="w-4 h-4 text-[#0B2545] shrink-0 mt-0.5" aria-hidden="true" />
          <p>
            <strong className="text-[#0B2545]">Statistics note:</strong> Some numerical examples come
            from US EPA guidance. They are US-based examples, not measured values for GLA University
            or India. Actual savings vary with flow rates, fixtures, and habits.
          </p>
        </div>
      </div>

      {/* Quick Water-Saving Practice Checklist */}
      <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-5 sm:p-6">
        <div className="flex items-center gap-2.5 mb-3">
          <CheckSquare className="w-5 h-5 text-[#1D9FB8]" aria-hidden="true" />
          <h3 className="font-display text-base sm:text-lg font-bold text-[#0B2545]">
            Quick Water-Saving Practice Checklist
          </h3>
        </div>
        <div className="grid sm:grid-cols-2 gap-2.5">
          {QUICK_PRACTICE_CHECKLIST.map((practice) => (
            <div
              key={practice}
              className="flex items-start gap-2.5 p-3 rounded-lg bg-[#E3F4F7]/45 border border-[rgba(11,37,69,0.14)]"
            >
              <span
                className="w-4 h-4 rounded-sm bg-[#0B2545] text-[#8EE3EF] flex items-center justify-center shrink-0 mt-0.5"
                aria-hidden="true"
              >
                <Check className="w-3 h-3" />
              </span>
              <span className="text-sm text-[#0B2545]">{practice}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Hostel & Fixture Tip Explorer */}
      <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-5 sm:p-6">
        <h2 className="font-display text-lg font-bold text-[#0B2545]">
          Practical Campus &amp; Hostel Tips
        </h2>
        <p className="text-sm text-[#3B5A7A] mt-1">
          {canPledge
            ? 'Choose your hostel to view tailored tap-saving actions, filter by fixture, or turn any tip directly into a personal conservation pledge.'
            : 'Choose your hostel to explore tailored tap-saving actions and filter practical conservation tips by fixture. Visit My Pledges to start and track your commitments.'}
        </p>

        {/* Hostel selector + search */}
        <div className="mt-5 grid md:grid-cols-12 gap-4">
          <div className="md:col-span-5">
            <label
              htmlFor="learn-hostel-select"
              className="block text-xs font-semibold text-[#5C7893] mb-1.5"
            >
              Choose Hostel / Campus Area
            </label>
            <select
              id="learn-hostel-select"
              value={selectedHostel}
              onChange={(e) => setSelectedHostel(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[rgba(11,37,69,0.14)] bg-white text-[#0B2545] focus:outline-none focus:border-[#1D9FB8]"
            >
              <option value="">All Hostels &amp; Blocks</option>
              {hostels.map((h) => (
                <option key={h} value={h}>
                  {h}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-7">
            <label
              htmlFor="learn-keyword-search"
              className="block text-xs font-semibold text-[#5C7893] mb-1.5"
            >
              Search Tips by Keyword
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 text-[#5C7893] absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                id="learn-keyword-search"
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Search e.g. brushing, aerator, bucket, cistern..."
                className="w-full pl-9 pr-4 py-2.5 text-sm rounded-lg bg-white border border-[rgba(11,37,69,0.14)] text-[#0B2545] focus:outline-none focus:border-[#1D9FB8]"
              />
            </div>
          </div>
        </div>

        {/* Fixture Segmented Filter */}
        <div className="mt-4 flex flex-wrap items-center gap-1.5 p-1 bg-[#E3F4F7] rounded-lg w-fit">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                category === c.id
                  ? 'bg-[#1D9FB8] text-white'
                  : 'text-[#3B5A7A] hover:text-[#0B2545]'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {/* Highlighted Tap-Related Action */}
      {featuredHostel && tapHighlightTip && (
        <div className="bg-[#E3F4F7] border border-[rgba(11,37,69,0.14)] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-[#0B2545] text-[#8EE3EF] flex items-center justify-center shrink-0">
              <Droplets className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-semibold text-[#1D9FB8]">
                Featured Tap Action for {featuredHostel}
              </p>
              <h3 className="font-display text-base font-bold text-[#0B2545] mt-0.5">
                {tapHighlightTip.title}
              </h3>
              <p className="text-sm text-[#3B5A7A] mt-1">{tapHighlightTip.action}</p>
              <p className="text-xs text-[#5C7893] mt-1">
                Source: {tapHighlightTip.source} · Est. {tapHighlightTip.litres_saved_per_day} L/day saved
              </p>
            </div>
          </div>
          {canPledge && (
            <button
              type="button"
              disabled={activePledgeTipIds.has(tapHighlightTip.id) || busyTipId === tapHighlightTip.id}
              onClick={() => handleTakePledge(tapHighlightTip.id)}
              className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activePledgeTipIds.has(tapHighlightTip.id)
                  ? 'bg-[#DDF2EA] text-[#1C6B51]'
                  : 'bg-[#1D9FB8] hover:bg-[#17879E] text-white'
              }`}
            >
              {activePledgeTipIds.has(tapHighlightTip.id) ? 'Pledge Active' : 'Take this pledge'}
            </button>
          )}
        </div>
      )}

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

      {/* Tips Grid */}
      {filteredTips.length === 0 ? (
        <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-8 text-center">
          <p className="text-sm text-[#3B5A7A]">
            No learning tips matched your filter criteria.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedHostel('');
              setCategory('all');
              setKeyword('');
            }}
            className="mt-3 px-4 py-2 text-xs font-semibold text-[#F4F1DE] bg-[#0B2545] hover:bg-[#13315C] rounded-lg cursor-pointer"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {filteredTips.map((tip) => {
            const isActive = activePledgeTipIds.has(tip.id);
            return (
              <article
                key={tip.id}
                className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C7893] mb-2">
                    <span className="px-2 py-0.5 rounded bg-[#E3F4F7] text-[#0B2545] font-semibold capitalize">
                      {tip.category}
                    </span>
                    <span className="truncate">{tip.hostel_area}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums font-medium text-[#1D9FB8]">
                      ~{tip.litres_saved_per_day} L/day
                    </span>
                  </div>
                  <h3 className="font-display text-base font-bold text-[#0B2545]">
                    {tip.title}
                  </h3>
                  <p className="text-sm text-[#3B5A7A] mt-2 leading-relaxed">{tip.action}</p>
                </div>

                <div className="pt-3 border-t border-[rgba(11,37,69,0.14)] flex items-center justify-between gap-3">
                  <span className="text-xs text-[#5C7893] truncate">
                    Source: {tip.source}
                  </span>
                  {canPledge && (
                    <button
                      type="button"
                      disabled={isActive || busyTipId === tip.id}
                      onClick={() => handleTakePledge(tip.id)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isActive
                          ? 'bg-[#DDF2EA] text-[#1C6B51]'
                          : 'bg-[#1D9FB8] hover:bg-[#17879E] text-white'
                      }`}
                    >
                      {isActive && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                      <span>
                        {busyTipId === tip.id
                          ? 'Saving...'
                          : isActive
                            ? 'Pledge Active'
                            : 'Take this pledge'}
                      </span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Sources & Further Reading */}
      <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-5 sm:p-6">
        <h3 className="font-display text-base sm:text-lg font-bold text-[#0B2545]">
          Sources &amp; Further Reading
        </h3>
        <p className="text-xs text-[#5C7893] mt-1">
          US EPA figures are US-based examples and should not be treated as measured values for GLA
          University or India.
        </p>

        <div className="mt-4 divide-y divide-[rgba(11,37,69,0.14)]">
          {GUIDE_SOURCES.map((src) => (
            <div
              key={src.url}
              className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <div>
                <p className="text-sm font-semibold text-[#0B2545]">{src.title}</p>
                <p className="text-xs text-[#3B5A7A] mt-0.5">{src.summary}</p>
              </div>
              <a
                href={src.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D9FB8] hover:text-[#0B2545] whitespace-nowrap shrink-0"
              >
                <span>Open reference</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
