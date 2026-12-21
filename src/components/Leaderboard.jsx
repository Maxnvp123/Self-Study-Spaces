import React from 'react';
import { Trophy, MapPin, Star, MessageSquare } from 'lucide-react';
import { formatScore, getAvailabilityMeta } from '../utils/scoring';

const RANK_STYLES = [
  {
    rankLabel: '#1',
    badgeClass:
      'bg-[#D61F2C] text-white shadow-sm dark:bg-[#F43F5E] dark:text-white',
    cardBorder:
      'border-[#FECDD3] ring-1 ring-[#D61F2C]/10 dark:border-[#FB7185]/35 dark:ring-[#FB7185]/10',
    accentBar: 'from-[#D61F2C] to-[#FB7185]',
  },
  {
    rankLabel: '#2',
    badgeClass:
      'bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900',
    cardBorder:
      'border-[#F1F5F9] dark:border-white/[0.08]',
    accentBar: 'from-slate-500 to-slate-400',
  },
  {
    rankLabel: '#3',
    badgeClass:
      'bg-amber-600 text-white dark:bg-amber-400 dark:text-slate-950',
    cardBorder:
      'border-[#F1F5F9] dark:border-white/[0.08]',
    accentBar: 'from-amber-500 to-amber-400',
  },
];

export default function Leaderboard({ topSpots, onRateSpot, onViewReviews }) {
  if (!topSpots || topSpots.length === 0) return null;

  return (
    <section aria-labelledby="leaderboard-heading" className="mb-10">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF1F2] text-[#D61F2C] dark:bg-[#FB7185]/15 dark:text-[#FB7185]">
            <Trophy className="h-5 w-5" />
          </div>
          <div>
            <h2
              id="leaderboard-heading"
              className="text-lg font-bold tracking-tight text-[#1F2937] dark:text-[#F3F4F6] sm:text-xl"
            >
              Live Top 3 Ranked Spaces
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
              Updated automatically from Seattle U student ratings (/50 scale)
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {topSpots.map((spot, idx) => {
          const rankStyle = RANK_STYLES[idx] || RANK_STYLES[2];
          const { metrics } = spot;
          const availMeta = getAvailabilityMeta(metrics.availableStatus);

          return (
            <article
              key={spot.id}
              className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border bg-white p-5 shadow-soft transition-all duration-200 hover:-translate-y-0.5 hover:shadow-soft-lg dark:bg-[#1E2024] dark:shadow-soft-dark ${rankStyle.cardBorder}`}
            >
              {/* Subtle Top Accent Bar */}
              <div
                className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${rankStyle.accentBar}`}
              />

              <div>
                {/* Top Row: Rank Badge + Available Status */}
                <div className="mb-3.5 flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-extrabold tracking-wide ${rankStyle.badgeClass}`}
                  >
                    {rankStyle.rankLabel}
                    {idx === 0 && <span className="font-semibold">Top Pick</span>}
                  </span>

                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${availMeta.pillClass}`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${availMeta.dotClass}`} />
                    {metrics.availableStatus}
                  </span>
                </div>

                {/* Spot Name & Building */}
                <h3 className="text-base font-bold leading-snug text-[#1F2937] dark:text-[#F3F4F6]">
                  {spot.name}
                </h3>
                <p className="mt-1 flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400 dark:text-slate-500" />
                  <span className="truncate">
                    {spot.building}
                    {spot.floor ? ` • ${spot.floor}` : ''}
                  </span>
                </p>

                {/* Score & Verdict */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#FAFAFA] px-3.5 py-3 dark:bg-white/[0.03]">
                  <div className="flex items-baseline gap-1">
                    <span className="text-2xl font-extrabold tracking-tight text-[#1F2937] dark:text-[#F3F4F6]">
                      {formatScore(metrics.totalScore)}
                    </span>
                    <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">
                      / 50
                    </span>
                  </div>
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${metrics.verdict.badgeClass}`}
                  >
                    {metrics.verdict.label}
                  </span>
                </div>
              </div>

              {/* Footer Quick Actions */}
              <div className="mt-4 flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onViewReviews(spot)}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-white/[0.06] dark:hover:text-slate-200"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  {metrics.reviewCount}{' '}
                  {metrics.reviewCount === 1 ? 'review' : 'reviews'}
                </button>

                <button
                  type="button"
                  onClick={() => onRateSpot(spot)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#FFF1F2] px-3.5 py-2 text-xs font-semibold text-[#D61F2C] transition-all duration-200 hover:bg-[#D61F2C] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D61F2C] dark:bg-[#FB7185]/15 dark:text-[#FB7185] dark:hover:bg-[#F43F5E] dark:hover:text-white"
                >
                  <Star className="h-3.5 w-3.5" />
                  Rate
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
