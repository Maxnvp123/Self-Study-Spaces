import React, { useState, useEffect } from 'react';
import { X, Wind, Play, Pause, RotateCcw, Sparkles } from 'lucide-react';

const TOTAL_SECONDS = 60;
const CYCLE_SECONDS = 12; // 4s Inhale -> 4s Hold -> 4s Exhale

function getPhaseInfo(elapsedSeconds) {
  const pos = elapsedSeconds % CYCLE_SECONDS;
  if (pos < 4) {
    return {
      key: 'inhale',
      label: 'Inhale',
      subtitle: 'Breathe in slowly through your nose',
      secondsLeftInPhase: 4 - pos,
      scaleClass: 'scale-110',
    };
  }
  if (pos < 8) {
    return {
      key: 'hold',
      label: 'Hold',
      subtitle: 'Soften your shoulders and hold gently',
      secondsLeftInPhase: 8 - pos,
      scaleClass: 'scale-110',
    };
  }
  return {
    key: 'exhale',
    label: 'Exhale',
    subtitle: 'Release tension slowly through your mouth',
    secondsLeftInPhase: 12 - pos,
    scaleClass: 'scale-75',
  };
}

export default function BreatherModal({ isOpen, onClose }) {
  const [isRunning, setIsRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (isOpen) {
      setElapsed(0);
      setIsRunning(true);
    } else {
      setIsRunning(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    function handleKeyDown(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isRunning) return undefined;
    if (elapsed >= TOTAL_SECONDS) {
      setIsRunning(false);
      return undefined;
    }

    const timer = setInterval(() => {
      setElapsed((prev) => {
        if (prev + 1 >= TOTAL_SECONDS) {
          setIsRunning(false);
          return TOTAL_SECONDS;
        }
        return prev + 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isRunning, elapsed]);

  if (!isOpen) return null;

  const isComplete = elapsed >= TOTAL_SECONDS;
  const remaining = TOTAL_SECONDS - elapsed;
  const phase = getPhaseInfo(elapsed);
  const currentCycle = Math.min(5, Math.floor(elapsed / CYCLE_SECONDS) + 1);
  const progressPct = (elapsed / TOTAL_SECONDS) * 100;

  function handleReset() {
    setElapsed(0);
    setIsRunning(true);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="breather-modal-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-[#F1F5F9] bg-white shadow-soft-lg dark:border-white/10 dark:bg-[#1E2024] dark:shadow-soft-dark">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#F1F5F9] px-6 py-4 dark:border-white/[0.08]">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF1F2] text-[#D61F2C] dark:bg-[#FB7185]/15 dark:text-[#FB7185]">
              <Wind className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="breather-modal-title"
                className="text-lg font-bold tracking-tight text-[#1F2937] dark:text-[#F3F4F6]"
              >
                1-Min Breather
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                4–4–4 calm breathing reset • Inhale → Hold → Exhale
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close breather modal"
            className="rounded-xl p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/[0.08] dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Breathing Canvas */}
        <div className="flex flex-col items-center px-6 py-8 text-center">
          {isComplete ? (
            <div className="flex flex-col items-center py-6">
              <div className="flex h-28 w-28 items-center justify-center rounded-full bg-[#FFF1F2] text-[#D61F2C] ring-8 ring-[#FFF1F2]/60 dark:bg-[#FB7185]/15 dark:text-[#FB7185] dark:ring-[#FB7185]/10">
                <Sparkles className="h-10 w-10" />
              </div>
              <h3 className="mt-6 text-xl font-bold text-[#1F2937] dark:text-[#F3F4F6]">
                Nice reset, Redhawk.
              </h3>
              <p className="mt-2 max-w-xs text-sm text-slate-500 dark:text-slate-400">
                You completed 5 calm 4–4–4 breathing cycles. Take that steady focus
                back to your study session.
              </p>
            </div>
          ) : (
            <>
              {/* Animated Concentric Breathing Circle */}
              <div className="relative flex h-52 w-52 items-center justify-center">
                <div
                  className={`absolute h-44 w-44 rounded-full bg-[#FFF1F2] transition-transform duration-[4000ms] ease-in-out dark:bg-[#FB7185]/10 ${
                    isRunning ? phase.scaleClass : 'scale-90'
                  }`}
                />
                <div
                  className={`absolute h-36 w-36 rounded-full bg-[#FECDD3]/60 transition-transform duration-[4000ms] ease-in-out dark:bg-[#FB7185]/20 ${
                    isRunning ? phase.scaleClass : 'scale-90'
                  }`}
                />
                <div
                  className={`relative flex h-28 w-28 flex-col items-center justify-center rounded-full bg-[#D61F2C] text-white shadow-soft-lg transition-transform duration-[4000ms] ease-in-out dark:bg-[#F43F5E] ${
                    isRunning ? phase.scaleClass : 'scale-90'
                  }`}
                >
                  <span className="text-base font-bold tracking-wide">
                    {phase.label}
                  </span>
                  <span className="mt-0.5 text-2xl font-extrabold tabular-nums">
                    {phase.secondsLeftInPhase}s
                  </span>
                </div>
              </div>

              {/* Phase Guidance */}
              <p className="mt-5 text-sm font-medium text-slate-600 dark:text-slate-300">
                {phase.subtitle}
              </p>

              {/* 4-4-4 Step Indicators */}
              <div className="mt-4 flex items-center gap-2">
                {[
                  { key: 'inhale', label: 'Inhale 4s' },
                  { key: 'hold', label: 'Hold 4s' },
                  { key: 'exhale', label: 'Exhale 4s' },
                ].map((step) => {
                  const active = phase.key === step.key;
                  return (
                    <span
                      key={step.key}
                      className={`rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                        active
                          ? 'bg-[#D61F2C] text-white shadow-xs dark:bg-[#F43F5E]'
                          : 'bg-slate-100 text-slate-500 dark:bg-white/[0.06] dark:text-slate-400'
                      }`}
                    >
                      {step.label}
                    </span>
                  );
                })}
              </div>

              {/* Overall 1-Minute Progress */}
              <div className="mt-6 w-full">
                <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                  <span>Cycle {currentCycle} of 5</span>
                  <span className="tabular-nums font-semibold text-[#1F2937] dark:text-[#F3F4F6]">
                    0:{String(remaining).padStart(2, '0')} left
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-white/[0.07]">
                  <div
                    className="h-full rounded-full bg-[#D61F2C] transition-all duration-500 dark:bg-[#FB7185]"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            </>
          )}

          {/* Controls */}
          <div className="mt-7 flex w-full items-center justify-center gap-2.5">
            {isComplete ? (
              <>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/[0.06]"
                >
                  <RotateCcw className="h-4 w-4" />
                  Breathe Again
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl bg-[#D61F2C] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#B91C1C] dark:bg-[#F43F5E] dark:hover:bg-[#E11D48]"
                >
                  Back to Studying
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setIsRunning((prev) => !prev)}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#D61F2C] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#B91C1C] dark:bg-[#F43F5E] dark:hover:bg-[#E11D48]"
                >
                  {isRunning ? (
                    <>
                      <Pause className="h-4 w-4" />
                      Pause
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4" />
                      Resume
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/[0.06]"
                >
                  <RotateCcw className="h-4 w-4" />
                  Restart
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
