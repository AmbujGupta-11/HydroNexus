import React, { useMemo, useRef, useState } from 'react';
import { Award, Calculator, ImagePlus, Send, Sparkles, X } from 'lucide-react';
import type { PointsLogRecord, RewardRuleRecord } from '../../../shared/types';
import { apiFetch } from '../../api';
import { StatusChip } from '../SharedPanels';

const CALC_ACTIONS = [
  {
    id: 'brushing',
    label: 'Turn off tap while brushing (twice daily)',
    litresPerDay: 22,
    assumption: 'Saves ~11 L per 2-min brush at 5.5 L/min tap flow (WaterSense)',
  },
  {
    id: 'shower',
    label: 'Short 5-min shower or 15L bucket bath',
    litresPerDay: 55,
    assumption: 'Replaces ~8-min shower (70 L) with 15 L bucket bath',
  },
  {
    id: 'drip',
    label: 'Report & fix 1 dripping hostel tap',
    litresPerDay: 30,
    assumption: '1 drip/sec wastes ~30 L/day (USGS drip calculator)',
  },
  {
    id: 'laundry',
    label: 'Run full laundry loads only',
    litresPerDay: 20,
    assumption: 'Cuts half-load cycles by 2 washes/week (~140 L/week avg)',
  },
  {
    id: 'flush',
    label: 'Use half-flush on dual-flush cisterns',
    litresPerDay: 15,
    assumption: '3 L half-flush vs 6 L full-flush across ~5 daily uses',
  },
];

export const WaterCalculatorSection: React.FC = () => {
  const [selected, setSelected] = useState<Record<string, boolean>>({
    brushing: true,
    shower: true,
    drip: false,
    laundry: true,
    flush: false,
  });
  const [days, setDays] = useState(30);

  const dailySaved = useMemo(() => {
    return CALC_ACTIONS.reduce(
      (sum, a) => (selected[a.id] ? sum + a.litresPerDay : sum),
      0
    );
  }, [selected]);

  const totalSaved = dailySaved * days;

  return (
    <div className="grid lg:grid-cols-12 gap-6">
      <div className="lg:col-span-7 bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-6">
        <div className="flex items-center gap-2.5 mb-2">
          <Calculator className="w-5 h-5 text-[#1D9FB8]" aria-hidden="true" />
          <h2 className="font-display text-lg font-bold text-[#0B2545]">
            Personal Water Savings Calculator
          </h2>
        </div>
        <p className="text-sm text-[#3B5A7A] mb-5">
          Select the conservation actions you follow in your hostel and choose a timeframe
          to estimate litres saved.
        </p>

        <div className="space-y-3">
          {CALC_ACTIONS.map((action) => (
            <label
              key={action.id}
              className={`flex items-start justify-between gap-3 p-3.5 rounded-lg border cursor-pointer transition-colors ${
                selected[action.id]
                  ? 'border-[#1D9FB8] bg-[#E3F4F7]/50'
                  : 'border-[rgba(11,37,69,0.14)] hover:border-[#1D9FB8]'
              }`}
            >
              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  checked={Boolean(selected[action.id])}
                  onChange={(e) =>
                    setSelected((prev) => ({ ...prev, [action.id]: e.target.checked }))
                  }
                  className="mt-1 h-4 w-4 accent-[#1D9FB8]"
                />
                <div>
                  <p className="text-sm font-semibold text-[#0B2545]">{action.label}</p>
                  <p className="text-xs text-[#5C7893] mt-0.5">{action.assumption}</p>
                </div>
              </div>
              <span className="font-mono text-xs font-semibold text-[#1D9FB8] tabular-nums whitespace-nowrap">
                {action.litresPerDay} L/day
              </span>
            </label>
          ))}
        </div>

        <div className="mt-5">
          <div className="flex items-center justify-between text-sm mb-1.5">
            <label htmlFor="calc-days" className="font-medium text-[#0B2545]">
              Duration (days)
            </label>
            <span className="font-mono font-semibold text-[#1D9FB8] tabular-nums">
              {days} days
            </span>
          </div>
          <input
            id="calc-days"
            type="range"
            min={1}
            max={365}
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="w-full accent-[#1D9FB8]"
          />
        </div>
      </div>

      <div className="lg:col-span-5 space-y-5">
        <div className="bg-[#0B2545] text-[#F4F1DE] rounded-xl border border-[#13315C] p-6">
          <p className="text-xs font-semibold text-[#8EE3EF]">Estimated Total Water Saved</p>
          <p className="font-mono text-3xl sm:text-4xl font-bold tabular-nums mt-2 text-[#F4F1DE]">
            {totalSaved.toLocaleString()} L
          </p>
          <p className="text-sm text-[#F4F1DE]/90 mt-2">
            <span className="font-mono tabular-nums text-[#8EE3EF]">{dailySaved} L/day</span> across{' '}
            <span className="font-mono tabular-nums">{days}</span> days
          </p>
          <p className="text-xs text-[#8EE3EF]/85 mt-4 pt-4 border-t border-white/15">
            Equivalent to roughly{' '}
            <span className="font-mono font-semibold text-[#F4F1DE] tabular-nums">
              {Math.round(totalSaved / 15)}
            </span>{' '}
            standard 15-litre hostel buckets saved.
          </p>
        </div>

        <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-5">
          <h3 className="font-display text-sm font-bold text-[#0B2545] mb-2">
            Assumptions Used
          </h3>
          <ul className="text-xs text-[#3B5A7A] space-y-1.5">
            {CALC_ACTIONS.map((a) => (
              <li key={a.id}>
                <span className="font-semibold text-[#0B2545]">{a.litresPerDay} L/day:</span>{' '}
                {a.assumption}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};

export const RewardsSection: React.FC<{
  totalPoints: number;
  logs: PointsLogRecord[];
  rules: RewardRuleRecord[];
}> = ({ totalPoints, logs, rules }) => {
  const badges = [
    { name: 'First Drop', threshold: 10, desc: 'Earned your first 10 conservation points' },
    { name: 'Water Saver', threshold: 50, desc: 'Reached 50 points across quizzes & pledges' },
    { name: 'Leak Spotter', threshold: 100, desc: 'Reached 100 points protecting campus water' },
    { name: 'Campus Guardian', threshold: 200, desc: 'Reached 200 points as a hostel leader' },
  ];

  const progressPct = Math.min(100, Math.round((totalPoints / 200) * 100));

  return (
    <div className="space-y-6">
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-6">
          <p className="text-xs font-semibold text-[#1D9FB8]">Your Total Score</p>
          <p className="font-mono text-3xl font-bold text-[#0B2545] tabular-nums mt-1">
            {totalPoints} pts
          </p>
          <div className="w-full h-2 bg-[#E3F4F7] rounded-full mt-3 overflow-hidden">
            <div
              className="h-full bg-[#1D9FB8] rounded-full transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <p className="text-xs text-[#5C7893] mt-2">
            Points are awarded automatically on quiz answers, completed pledges, and leak reports.
          </p>
        </div>

        <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-6">
          <p className="text-xs font-semibold text-[#1D9FB8] mb-2">Current Point Rules</p>
          <div className="space-y-1.5 text-xs">
            {rules.map((r) => (
              <div key={r.id} className="flex items-center justify-between">
                <span className="text-[#3B5A7A]">{r.label}</span>
                <span className="font-mono font-semibold text-[#0B2545] tabular-nums">
                  +{r.points} pts
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-6">
        <h3 className="font-display text-base font-bold text-[#0B2545] mb-4">
          Achievement Badges
        </h3>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {badges.map((b) => {
            const unlocked = totalPoints >= b.threshold;
            return (
              <div
                key={b.name}
                className={`p-4 rounded-lg border ${
                  unlocked
                    ? 'border-[#1D9FB8] bg-[#E3F4F7]'
                    : 'border-[rgba(11,37,69,0.14)] bg-white opacity-80'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <Award
                    className={`w-5 h-5 ${unlocked ? 'text-[#1D9FB8]' : 'text-[#5C7893]'}`}
                    aria-hidden="true"
                  />
                  <span className="font-mono text-xs font-semibold text-[#0B2545] tabular-nums">
                    {b.threshold} pts
                  </span>
                </div>
                <p className="font-display text-sm font-bold text-[#0B2545]">{b.name}</p>
                <p className="text-xs text-[#3B5A7A] mt-1">{b.desc}</p>
                <div className="mt-2.5">
                  <StatusChip
                    label={unlocked ? 'Unlocked' : `${Math.max(0, b.threshold - totalPoints)} pts to go`}
                    tone={unlocked ? 'done' : 'mist'}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-6">
        <h3 className="font-display text-base font-bold text-[#0B2545]">Points Log</h3>
        {logs.length === 0 ? (
          <p className="text-sm text-[#5C7893] mt-3">No points recorded yet.</p>
        ) : (
          <div className="mt-3 divide-y divide-[rgba(11,37,69,0.14)]">
            {logs.map((l) => (
              <div key={l.id} className="py-2.5 flex items-center justify-between gap-4 text-sm">
                <div>
                  <p className="text-[#0B2545]">{l.reason}</p>
                  <p className="text-xs text-[#5C7893] font-mono tabular-nums">{l.created_at}</p>
                </div>
                <StatusChip label={`+${l.points} pts`} tone="done" />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

interface ChatMsg {
  role: 'user' | 'assistant';
  text: string;
  imageUrl?: string;
}

export const AiAssistantSection: React.FC<{ userRole?: string }> = ({ userRole }) => {
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      role: 'assistant',
      text: 'Hello! Ask me any water conservation or campus plumbing question, or upload a photo of a tap, pipe, cooler, or wall to check whether there is a leakage issue.',
    },
  ]);
  const [input, setInput] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = e.target.files?.[0] || null;
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setError('Please choose an image smaller than 4 MB.');
      e.target.value = '';
      return;
    }
    setSelectedFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      setPreviewUrl(typeof reader.result === 'string' ? reader.result : null);
    };
    reader.readAsDataURL(file);
  };

  const clearSelectedFile = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const sendPrompt = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if ((!trimmed && !selectedFile) || loading) return;

    const displayPrompt =
      trimmed || 'Uploaded photo: Please check whether there is any leakage problem here.';
    const attachedFile = selectedFile;
    const attachedPreview = previewUrl || undefined;

    setError(null);
    setMessages((prev) => [
      ...prev,
      { role: 'user', text: displayPrompt, imageUrl: attachedPreview },
    ]);
    setInput('');
    clearSelectedFile();
    setLoading(true);

    try {
      let res: { reply: string; model: string };
      if (attachedFile) {
        const formData = new FormData();
        formData.append('prompt', trimmed || 'Is there any leakage problem shown in this image?');
        formData.append('image', attachedFile);
        res = await apiFetch<{ reply: string; model: string }>('/api/ai-assistant', {
          method: 'POST',
          body: formData,
        });
      } else {
        res = await apiFetch<{ reply: string; model: string }>('/api/ai-assistant', {
          method: 'POST',
          body: JSON.stringify({ prompt: trimmed }),
        });
      }
      setMessages((prev) => [...prev, { role: 'assistant', text: res.reply }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI request failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-[#0B2545] text-[#F4F1DE] rounded-xl border border-[#13315C] p-6 flex flex-col max-w-3xl">
      <div className="pb-4 border-b border-white/15">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#8EE3EF]" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold text-[#F4F1DE]">
              Water Conservation &amp; Leak Check AI Assistant
            </h2>
          </div>
          {userRole && (
            <span className="text-xs font-mono text-[#8EE3EF] shrink-0">
              {userRole}
            </span>
          )}
        </div>
        <p className="text-xs text-[#8EE3EF]/85 mt-1">
          Powered by live server-side Gemini API (<span className="font-mono">gemini-4-hydrogen</span>) ·
          Ask conservation questions or upload a photo to check for potential leakage.
        </p>
      </div>

      <div className="my-4 space-y-3 max-h-[380px] overflow-y-auto pr-1">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`p-3.5 rounded-lg text-sm leading-relaxed space-y-2 ${
              m.role === 'user'
                ? 'bg-[#1D9FB8] text-white ml-8'
                : 'bg-[#13315C] border border-[#8EE3EF]/20 text-[#F4F1DE] mr-8'
            }`}
          >
            {m.imageUrl && (
              <img
                src={m.imageUrl}
                alt="Uploaded fixture or pipe for leak inspection"
                className="max-h-44 rounded-md border border-white/20 object-cover"
              />
            )}
            <p className="whitespace-pre-line">{m.text}</p>
          </div>
        ))}
        {loading && (
          <div className="p-3 rounded-lg bg-[#13315C] border border-[#8EE3EF]/20 text-xs text-[#8EE3EF] mr-8">
            Analyzing your query and image for water conservation guidance...
          </div>
        )}
      </div>

      {error && (
        <div role="alert" className="mb-3 p-3 rounded-lg bg-[#FCE6DF] text-xs text-[#A2462C]">
          {error}
        </div>
      )}

      <div className="flex flex-wrap gap-2 mb-3">
        {[
          'Is there any leakage problem in this image?',
          'How much water does a dripping tap waste?',
          'Best ways to save water in hostel laundry?',
          'When should I report a cistern or tank overflow?',
        ].map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => setInput(q)}
            className="text-xs px-2.5 py-1 rounded bg-[#13315C] hover:bg-[#1D9FB8] text-[#8EE3EF] hover:text-white border border-[#8EE3EF]/25 transition-colors cursor-pointer"
          >
            {q}
          </button>
        ))}
      </div>

      {previewUrl && selectedFile && (
        <div className="mb-3 p-2.5 rounded-lg bg-[#13315C] border border-[#8EE3EF]/30 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={previewUrl}
              alt="Selected leak inspection preview"
              className="w-12 h-12 rounded object-cover border border-white/20 shrink-0"
            />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#F4F1DE] truncate">{selectedFile.name}</p>
              <p className="text-[11px] text-[#8EE3EF]/85">
                Ready for leak inspection · Add a question or click Send
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={clearSelectedFile}
            aria-label="Remove uploaded image"
            className="p-1.5 rounded-md bg-[#0B2545] text-[#8EE3EF] hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <form onSubmit={sendPrompt} className="flex flex-wrap sm:flex-nowrap gap-2">
        <label className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold rounded-lg bg-[#13315C] hover:bg-[#1D9FB8] text-[#8EE3EF] hover:text-white border border-[#8EE3EF]/30 transition-colors cursor-pointer shrink-0">
          <ImagePlus className="w-4 h-4" aria-hidden="true" />
          <span>Upload Photo</span>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={handleFileSelected}
            className="sr-only"
          />
        </label>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask a water question or attach a pipe/tap photo..."
          className="flex-1 min-w-[180px] px-3.5 py-2.5 text-sm rounded-lg bg-white text-[#0B2545] border border-[rgba(11,37,69,0.14)] focus:outline-none focus:border-[#1D9FB8]"
        />
        <button
          type="submit"
          disabled={loading || (!input.trim() && !selectedFile)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-[#1D9FB8] hover:bg-[#17879E] disabled:opacity-50 rounded-lg cursor-pointer shrink-0"
        >
          <Send className="w-4 h-4" aria-hidden="true" />
          <span>Send</span>
        </button>
      </form>
    </div>
  );
};
