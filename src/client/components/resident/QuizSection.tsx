import React, { useState } from 'react';
import { CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import type { QuizAnswerRecord, QuizQuestionRecord } from '../../../shared/types';
import { apiFetch } from '../../api';
import { StatusChip } from '../SharedPanels';

interface QuizSectionProps {
  questions: QuizQuestionRecord[];
  history: QuizAnswerRecord[];
  onQuizCompleted: () => void;
}

interface QuizResultItem {
  questionId: number;
  question: string;
  choice: string;
  correctChoice: string;
  isCorrect: boolean;
  explanation: string;
}

export const QuizSection: React.FC<QuizSectionProps> = ({
  questions,
  history,
  onQuizCompleted,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, 'A' | 'B' | 'C' | 'D'>>({});
  const [stepError, setStepError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [summary, setSummary] = useState<{
    total: number;
    correctCount: number;
    pointsEarned: number;
    results: QuizResultItem[];
  } | null>(null);

  const activeQuestions = questions;
  const safeIndex = Math.min(currentIndex, Math.max(0, activeQuestions.length - 1));
  const currentQ = activeQuestions[safeIndex];
  const answeredCount = activeQuestions.filter((q) => Boolean(selectedAnswers[q.id])).length;

  const handleSelectOption = (choice: 'A' | 'B' | 'C' | 'D') => {
    if (!currentQ) return;
    setStepError(null);
    setSelectedAnswers((prev) => ({ ...prev, [currentQ.id]: choice }));
  };

  const handleNext = async () => {
    if (!currentQ) return;
    const chosen = selectedAnswers[currentQ.id];
    if (!chosen) {
      setStepError('Please select an answer before moving to the next question.');
      return;
    }

    if (safeIndex < activeQuestions.length - 1) {
      setCurrentIndex(safeIndex + 1);
      setStepError(null);
      return;
    }

    const firstMissingIdx = activeQuestions.findIndex((q) => !selectedAnswers[q.id]);
    if (firstMissingIdx !== -1) {
      setCurrentIndex(firstMissingIdx);
      setStepError(`Please answer question ${firstMissingIdx + 1} before submitting the quiz.`);
      return;
    }

    setSubmitting(true);
    setStepError(null);
    try {
      const payload = activeQuestions.map((q) => ({
        questionId: q.id,
        choice: selectedAnswers[q.id],
      }));
      const res = await apiFetch<{
        total: number;
        correctCount: number;
        pointsEarned: number;
        results: QuizResultItem[];
      }>('/api/quiz/submit', {
        method: 'POST',
        body: JSON.stringify({ answers: payload }),
      });
      setSummary(res);
      onQuizCompleted();
    } catch (err) {
      setStepError(err instanceof Error ? err.message : 'Failed to submit quiz.');
    } finally {
      setSubmitting(false);
    }
  };

  const resetQuiz = () => {
    setSummary(null);
    setCurrentIndex(0);
    setSelectedAnswers({});
    setStepError(null);
  };

  return (
    <div className="space-y-6">
      {activeQuestions.length === 0 ? (
        <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-8 text-center text-sm text-[#3B5A7A]">
          No quiz questions are currently available.
        </div>
      ) : summary ? (
        <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[rgba(11,37,69,0.14)]">
            <div>
              <p className="text-xs font-semibold text-[#1D9FB8]">
                Water Conservation Learning Quiz · Answer Key &amp; Explanations
              </p>
              <h2 className="font-display text-2xl font-bold text-[#0B2545] tabular-nums mt-1">
                You scored {summary.correctCount} out of {summary.total} (
                {summary.total > 0 ? Math.round((summary.correctCount / summary.total) * 100) : 0}%)
              </h2>
              <p className="text-sm text-[#3B5A7A] mt-1">
                Review each answer key explanation below to strengthen your campus water-saving habits.
              </p>
            </div>
            <button
              type="button"
              onClick={resetQuiz}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#1D9FB8] hover:bg-[#17879E] rounded-lg cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Retake Quiz</span>
            </button>
          </div>

          <div className="space-y-4">
            {summary.results.map((r, idx) => (
              <div
                key={r.questionId}
                className="p-4 rounded-lg border border-[rgba(11,37,69,0.14)] bg-[#E3F4F7]/40"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-semibold text-[#0B2545]">
                    {idx + 1}. {r.question}
                  </p>
                  {r.isCorrect ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-semibold bg-[#DDF2EA] text-[#1C6B51] shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Correct
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-semibold bg-[#FCE6DF] text-[#A2462C] shrink-0">
                      <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      Incorrect
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#5C7893] mt-2">
                  Your answer: <span className="font-mono font-semibold text-[#0B2545]">{r.choice}</span> ·
                  Correct answer:{' '}
                  <span className="font-mono font-semibold text-[#0B2545]">{r.correctChoice}</span>
                </p>
                <p className="text-xs text-[#3B5A7A] mt-2 leading-relaxed">{r.explanation}</p>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[rgba(11,37,69,0.14)]">
            <div>
              <span className="text-xs font-semibold text-[#1D9FB8] font-mono tabular-nums">
                Question {safeIndex + 1} of {activeQuestions.length}
              </span>
              <p className="text-xs text-[#5C7893] mt-0.5">
                Answer all {activeQuestions.length} multiple-choice learning questions, then check the answer key and explanations.
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-[#3B5A7A]">
              {answeredCount}/{activeQuestions.length} answered
            </span>
          </div>

          {/* Mist empty track + Teal fill */}
          <div className="w-full h-2 bg-[#E3F4F7] rounded-full mt-3 overflow-hidden">
            <div
              className="h-full bg-[#1D9FB8] transition-all duration-200 rounded-full"
              style={{
                width: `${((safeIndex + 1) / activeQuestions.length) * 100}%`,
              }}
            />
          </div>

          {/* Question Stepper Pills */}
          <div className="mt-4 flex flex-wrap gap-1.5" aria-label="Question navigator">
            {activeQuestions.map((q, idx) => {
              const isCurrent = idx === safeIndex;
              const isAnswered = Boolean(selectedAnswers[q.id]);
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => {
                    setStepError(null);
                    setCurrentIndex(idx);
                  }}
                  className={`w-7 h-7 rounded-md text-xs font-mono font-semibold tabular-nums transition-colors cursor-pointer ${
                    isCurrent
                      ? 'bg-[#0B2545] text-[#F4F1DE]'
                      : isAnswered
                        ? 'bg-[#1D9FB8] text-white'
                        : 'bg-[#E3F4F7] text-[#3B5A7A] hover:text-[#0B2545]'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <h2 className="font-display text-lg sm:text-xl font-bold text-[#0B2545] mt-6">
            {currentQ.question}
          </h2>

          <div className="mt-5 space-y-3">
            {(
              [
                { key: 'A', text: currentQ.option_a },
                { key: 'B', text: currentQ.option_b },
                { key: 'C', text: currentQ.option_c },
                { key: 'D', text: currentQ.option_d },
              ] as const
            ).map((opt) => {
              const selected = selectedAnswers[currentQ.id] === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => handleSelectOption(opt.key)}
                  className={`w-full text-left p-4 rounded-lg border text-sm transition-colors flex items-start gap-3 cursor-pointer ${
                    selected
                      ? 'border-[#1D9FB8] bg-[#E3F4F7] text-[#0B2545] font-medium'
                      : 'border-[rgba(11,37,69,0.14)] hover:border-[#1D9FB8] bg-white text-[#3B5A7A]'
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded font-mono text-xs font-semibold flex items-center justify-center shrink-0 ${
                      selected
                        ? 'bg-[#1D9FB8] text-white'
                        : 'bg-[#E3F4F7] text-[#0B2545]'
                    }`}
                  >
                    {opt.key}
                  </span>
                  <span>{opt.text}</span>
                </button>
              );
            })}
          </div>

          {stepError && (
            <p role="alert" className="mt-4 text-sm text-[#A2462C] bg-[#FCE6DF] px-3 py-2 rounded-lg">
              {stepError}
            </p>
          )}

          <div className="mt-6 flex items-center justify-between gap-4">
            <button
              type="button"
              disabled={safeIndex === 0}
              onClick={() => {
                setStepError(null);
                setCurrentIndex(Math.max(0, safeIndex - 1));
              }}
              className="px-4 py-2 text-sm font-semibold text-[#F4F1DE] bg-[#0B2545] hover:bg-[#13315C] rounded-lg disabled:opacity-40 cursor-pointer"
            >
              Previous
            </button>

            <button
              type="button"
              disabled={submitting}
              onClick={handleNext}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#1D9FB8] hover:bg-[#17879E] disabled:opacity-60 rounded-lg cursor-pointer"
            >
              {submitting
                ? 'Saving answers...'
                : safeIndex === activeQuestions.length - 1
                  ? 'Submit Quiz'
                  : 'Next Question'}
            </button>
          </div>
        </div>
      )}

      {/* Past Quiz Answers History */}
      <div className="bg-white rounded-xl border border-[rgba(11,37,69,0.14)] p-6">
        <h3 className="font-display text-base font-bold text-[#0B2545]">
          Recent Quiz Answer History
        </h3>
        {history.length === 0 ? (
          <p className="text-sm text-[#5C7893] mt-3">
            You have not answered any quiz questions yet. Complete the quiz above to record
            your score.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[rgba(11,37,69,0.14)] text-[#5C7893]">
                  <th className="py-2 pr-3 font-medium">Question</th>
                  <th className="py-2 pr-3 font-medium">Chosen</th>
                  <th className="py-2 pr-3 font-medium">Result</th>
                  <th className="py-2 font-medium text-right">Recorded At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(11,37,69,0.14)]">
                {history.slice(0, 20).map((item) => (
                  <tr key={item.id}>
                    <td className="py-2.5 pr-3 text-[#0B2545] max-w-md truncate">
                      {item.question}
                    </td>
                    <td className="py-2.5 pr-3 font-mono font-semibold text-[#0B2545]">
                      {item.choice}
                    </td>
                    <td className="py-2.5 pr-3">
                      <StatusChip
                        label={item.is_correct ? 'Correct' : `Incorrect (${item.correct_choice})`}
                        tone={item.is_correct ? 'done' : 'open'}
                      />
                    </td>
                    <td className="py-2.5 text-right font-mono text-[#5C7893] tabular-nums whitespace-nowrap">
                      {item.answered_at}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
