import React, { useState } from 'react';
import {
  MapPin,
  Wifi,
  Sun,
  Armchair,
  Compass,
  MessageSquare,
  Star,
  CheckCircle2,
  Camera,
  Building2,
  Pencil,
  Radio,
  Clock,
} from 'lucide-react';
import {
  AVAILABILITY_OPTIONS,
  formatRelativeDate,
  formatScore,
  getAvailabilityMeta,
} from '../utils/scoring';
import { SeattleUCrest } from './SeattleUBackground';

const METRIC_ROWS = [
  { key: 'convenience', label: 'Convenience', icon: Compass },
  { key: 'light', label: 'Light', icon: Sun },
  { key: 'wifi', label: 'Wi-Fi', icon: Wifi },
  { key: 'comfort', label: 'Comfort', icon: Armchair },
];

export default function SpotCard({
  spot,
  currentUser,
  onViewReviews,
  onRateSpot,
  onEditSpot,
  onUpdateStatus,
}) {
  const [statusMenuOpen, setStatusMenuOpen] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const { metrics } = spot;
  const availMeta = getAvailabilityMeta(metrics.availableStatus);
  const photoCount = (spot.photos || []).length;

  const userReview = currentUser
    ? (spot.reviews || []).find(
        (r) =>
          (r.userId && r.userId === currentUser.id) ||
          r.username.toLowerCase() === currentUser.username.toLowerCase()
      )
    : null;

  async function handleQuickStatus(nextStatus) {
    if (updatingStatus) return;
    setUpdatingStatus(true);
    try {
      await onUpdateStatus(spot, nextStatus);
      setStatusMenuOpen(false);
    } finally {
      setUpdatingStatus(false);
    }
  }

  return (
    <article className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[#F1F5F9] bg-white shadow-soft transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-200/90 hover:shadow-soft-lg dark:border-white/[0.07] dark:bg-[#1E2024] dark:shadow-soft-dark dark:hover:border-white/15">
      <div>
        {/* Cover Photo Banner or Red/White Stylized Fallback */}
        <button
          type="button"
          onClick={() => onViewReviews(spot)}
          aria-label={`View photos and reviews for ${spot.name}`}
          className="group relative block h-40 w-full overflow-hidden text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#D61F2C]"
        >
          {spot.coverPhotoUrl ? (
            <>
              <img
                src={spot.coverPhotoUrl}
                alt={spot.name}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/55 via-transparent to-slate-950/15" />
            </>
          ) : (
            <div className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-gradient-to-br from-[#FFF1F2] via-[#FFF8F8] to-[#FFE4E6]/80 p-4 dark:from-[#291B1F] dark:via-[#1E2024] dark:to-[#2D1B22]">
              <SeattleUCrest className="pointer-events-none absolute -bottom-6 -right-3 h-36 w-36 rotate-6 text-[#D61F2C]/[0.09] transition-transform duration-300 group-hover:scale-105 dark:text-[#FB7185]/[0.1]" />
              <div className="relative z-10 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/95 px-2.5 py-1 text-[11px] font-bold tracking-wide text-[#D61F2C] shadow-2xs dark:bg-[#141517]/85 dark:text-[#FB7185]">
                  <Building2 className="h-3.5 w-3.5" />
                  Seattle U Campus
                </span>
              </div>
              <div className="relative z-10 flex items-end justify-between">
                <p className="max-w-[72%] truncate text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {spot.building}
                </p>
                <span className="inline-flex items-center gap-1 rounded-lg bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-slate-600 shadow-2xs transition-colors group-hover:text-[#D61F2C] dark:bg-[#141517]/85 dark:text-slate-200 dark:group-hover:text-[#FB7185]">
                  <Camera className="h-3 w-3 text-[#D61F2C] dark:text-[#FB7185]" />
                  Add photo
                </span>
              </div>
            </div>
          )}

          {/* Top-right Live Status Pill on Banner */}
          <span
            className={`absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold backdrop-blur-sm ${availMeta.pillClass}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${availMeta.dotClass}`} />
            {metrics.availableStatus}
          </span>

          {/* Bottom-left Photo Count Pill when cover photo exists */}
          {spot.coverPhotoUrl && (
            <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-lg bg-slate-950/65 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
              <Camera className="h-3 w-3" />
              {photoCount} {photoCount === 1 ? 'photo' : 'photos'}
            </span>
          )}
        </button>

        {/* Card Content Body */}
        <div className="p-5 sm:p-6">
          {/* Header: Name + Edit Spot Button */}
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="text-lg font-bold leading-snug text-[#1F2937] dark:text-[#F3F4F6]">
                {spot.name}
              </h3>
              <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400 dark:text-slate-500" />
                <span className="truncate">
                  {spot.building}
                  {spot.floor ? ` • ${spot.floor}` : ''}
                </span>
              </p>
            </div>

            <button
              type="button"
              onClick={() => onEditSpot(spot)}
              title="Edit spot details"
              aria-label={`Edit ${spot.name}`}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200/80 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-[#D61F2C]/40 hover:bg-[#FFF1F2]/60 hover:text-[#D61F2C] dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-300 dark:hover:border-[#FB7185]/40 dark:hover:text-[#FB7185]"
            >
              <Pencil className="h-3 w-3" />
              <span>Edit</span>
            </button>
          </div>

          {/* Live Status Freshness + 1-Click Update Status Control */}
          <div className="mt-3 rounded-xl border border-[#F1F5F9] bg-[#FAFAFA] px-3 py-2 dark:border-white/[0.06] dark:bg-white/[0.02]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                <Clock className="h-3 w-3 shrink-0 text-slate-400" />
                <span className="truncate">
                  <strong className="font-semibold text-slate-700 dark:text-slate-200">
                    {metrics.availableStatus}
                  </strong>
                  {spot.statusUpdatedAt
                    ? ` • updated ${formatRelativeDate(spot.statusUpdatedAt)}`
                    : ''}
                  {spot.statusUpdatedByUsername
                    ? ` by @${spot.statusUpdatedByUsername}`
                    : ''}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setStatusMenuOpen((prev) => !prev)}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-[#D61F2C] transition-colors hover:bg-[#FFF1F2] dark:text-[#FB7185] dark:hover:bg-[#FB7185]/15"
              >
                <Radio className="h-3 w-3" />
                Update Status
              </button>
            </div>

            {statusMenuOpen && (
              <div className="mt-2 grid grid-cols-3 gap-1.5 border-t border-slate-200/70 pt-2 dark:border-white/[0.08]">
                {AVAILABILITY_OPTIONS.map((opt) => {
                  const isCurrent = metrics.availableStatus === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      disabled={updatingStatus}
                      onClick={() => handleQuickStatus(opt.value)}
                      className={`rounded-lg border px-2 py-1.5 text-[11px] font-bold transition-all disabled:opacity-50 ${
                        isCurrent
                          ? opt.activeButtonClass
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-[#1E2024] dark:text-slate-200 dark:hover:bg-white/[0.08]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Prominent Score & Verdict Banner */}
          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#FAFAFA] px-4 py-3 dark:bg-white/[0.03]">
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl font-extrabold tracking-tight text-[#1F2937] dark:text-[#F3F4F6]">
                {formatScore(metrics.totalScore)}
              </span>
              <span className="text-sm font-semibold text-slate-400 dark:text-slate-500">
                / 50
              </span>
            </div>

            <span
              className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold ${metrics.verdict.badgeClass}`}
            >
              {metrics.verdict.label}
            </span>
          </div>

          {/* Amenity Tags */}
          {spot.amenities && spot.amenities.length > 0 && (
            <div className="mt-3.5 flex flex-wrap gap-1.5">
              {spot.amenities.map((amenity) => (
                <span
                  key={amenity}
                  className="rounded-lg border border-slate-200/70 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-slate-300"
                >
                  {amenity}
                </span>
              ))}
            </div>
          )}

          {/* Compact Breakdown Bars */}
          <div className="mt-4 space-y-2.5">
            {METRIC_ROWS.map(({ key, label, icon: Icon }) => {
              const val = metrics[key] ?? 0;
              const pct = Math.min(100, Math.max(0, (val / 10) * 100));
              return (
                <div key={key} className="flex items-center gap-3">
                  <div className="flex w-28 shrink-0 items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                    <Icon className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
                    <span>{label}</span>
                  </div>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-white/[0.07]">
                    <div
                      className="h-full rounded-full bg-[#D61F2C] transition-all duration-500 dark:bg-[#FB7185]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-10 text-right text-xs font-bold tabular-nums text-[#1F2937] dark:text-[#F3F4F6]">
                    {formatScore(val)}
                    <span className="font-normal text-slate-400">/10</span>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Footer: Review Count + Action Buttons */}
      <div className="border-t border-[#F1F5F9] px-5 pb-5 pt-4 dark:border-white/[0.07] sm:px-6 sm:pb-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>
            <strong className="font-semibold text-slate-700 dark:text-slate-200">
              {metrics.reviewCount}
            </strong>{' '}
            {metrics.reviewCount === 1 ? 'review' : 'reviews'}
            {photoCount > 0 && (
              <>
                {' '}
                •{' '}
                <strong className="font-semibold text-slate-700 dark:text-slate-200">
                  {photoCount}
                </strong>{' '}
                {photoCount === 1 ? 'photo' : 'photos'}
              </>
            )}
          </span>

          {userReview ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF1F2] px-2.5 py-0.5 font-semibold text-[#D61F2C] dark:bg-[#FB7185]/15 dark:text-[#FB7185]">
              <CheckCircle2 className="h-3 w-3" />
              You rated this
            </span>
          ) : (
            spot.createdByUsername && (
              <span className="truncate text-[11px] text-slate-400 dark:text-slate-500">
                Added by @{spot.createdByUsername}
              </span>
            )
          )}
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => onViewReviews(spot)}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition-all duration-200 hover:border-slate-300 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D61F2C] dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-200 dark:hover:bg-white/[0.08] sm:text-sm"
          >
            <MessageSquare className="h-4 w-4 shrink-0" />
            <span className="truncate">Photos / Reviews</span>
          </button>

          <button
            type="button"
            onClick={() => onRateSpot(spot)}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#D61F2C] px-2.5 text-xs font-semibold text-white shadow-sm transition-all duration-200 hover:bg-[#B91C1C] active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D61F2C] focus-visible:ring-offset-2 dark:bg-[#F43F5E] dark:hover:bg-[#E11D48] dark:focus-visible:ring-[#FB7185] dark:focus-visible:ring-offset-[#1E2024] sm:text-sm"
          >
            <Star className="h-4 w-4 shrink-0" />
            <span className="truncate">Rate This Spot</span>
          </button>
        </div>
      </div>
    </article>
  );
}
