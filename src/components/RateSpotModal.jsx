import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Compass,
  Sun,
  Wifi,
  Armchair,
  Users,
  Trash2,
  MapPin,
  Info,
  Camera,
  AlertCircle,
} from 'lucide-react';
import {
  AVAILABILITY_OPTIONS,
  calculateReviewTotal,
  getVerdict,
} from '../utils/scoring';
import { validateImageFile } from '../utils/imageUpload';

const SLIDERS = [
  {
    key: 'convenience',
    label: 'Convenience Score',
    hint: 'Location, outlets, hours & access',
    icon: Compass,
  },
  {
    key: 'light',
    label: 'Light Score',
    hint: 'Natural light, desk lamps & ambiance',
    icon: Sun,
  },
  {
    key: 'wifi',
    label: 'Wi-Fi Score',
    hint: 'eduroam speed & reliability',
    icon: Wifi,
  },
  {
    key: 'comfort',
    label: 'Comfort Score',
    hint: 'Seating ergonomics, noise & temperature',
    icon: Armchair,
  },
];

export default function RateSpotModal({
  spot,
  currentUser,
  onClose,
  onSubmitRating,
  onDeleteReview,
}) {
  const existingReview =
    spot && currentUser
      ? (spot.reviews || []).find(
          (r) =>
            (r.userId && r.userId === currentUser.id) ||
            r.username.toLowerCase() === currentUser.username.toLowerCase()
        )
      : null;

  const [scores, setScores] = useState({
    convenience: existingReview?.convenience ?? 8,
    light: existingReview?.light ?? 8,
    wifi: existingReview?.wifi ?? 8,
    availableStatus: existingReview?.availableStatus ?? 'Uncrowded',
    comfort: existingReview?.comfort ?? 8,
    comment: existingReview?.comment ?? '',
  });

  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!spot) return;
    const prev = currentUser
      ? (spot.reviews || []).find(
          (r) =>
            (r.userId && r.userId === currentUser.id) ||
            r.username.toLowerCase() === currentUser.username.toLowerCase()
        )
      : null;

    setScores({
      convenience: prev?.convenience ?? 8,
      light: prev?.light ?? 8,
      wifi: prev?.wifi ?? 8,
      availableStatus: prev?.availableStatus ?? 'Uncrowded',
      comfort: prev?.comfort ?? 8,
      comment: prev?.comment ?? '',
    });
    setPhotoFile(null);
    setPhotoPreview(null);
    setError('');
    setConfirmDelete(false);
  }, [spot, currentUser]);

  useEffect(() => {
    if (!photoFile) {
      setPhotoPreview(null);
      return undefined;
    }
    const url = URL.createObjectURL(photoFile);
    setPhotoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photoFile]);

  useEffect(() => {
    if (!spot) return undefined;
    function handleKeyDown(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [spot, onClose]);

  if (!spot) return null;

  const liveTotal = calculateReviewTotal(scores);
  const liveVerdict = getVerdict(liveTotal);

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const validationErr = validateImageFile(file);
    if (validationErr) {
      setError(validationErr);
      e.target.value = '';
      return;
    }
    setError('');
    setPhotoFile(file);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await onSubmitRating(spot.id, scores, photoFile);
    } catch (err) {
      setError(err?.message || 'Could not save rating. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete() {
    setError('');
    setSubmitting(true);
    try {
      await onDeleteReview(spot.id);
      onClose();
    } catch (err) {
      setError(err?.message || 'Could not delete review.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rate-modal-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-[#F1F5F9] bg-white shadow-soft-lg dark:border-white/10 dark:bg-[#1E2024] dark:shadow-soft-dark">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#F1F5F9] px-6 py-5 dark:border-white/[0.08]">
          <div className="min-w-0">
            <h2
              id="rate-modal-title"
              className="text-xl font-bold tracking-tight text-[#1F2937] dark:text-[#F3F4F6]"
            >
              {existingReview ? 'Update Your Rating' : 'Rate This Spot'}
            </h2>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400">
              <MapPin className="h-4 w-4 shrink-0 text-[#D61F2C] dark:text-[#FB7185]" />
              <span className="truncate font-medium text-slate-700 dark:text-slate-200">
                {spot.name}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close rating modal"
            className="rounded-xl p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/[0.08] dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form
          onSubmit={handleSubmit}
          className="flex flex-1 flex-col overflow-hidden"
        >
          <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
            {existingReview && (
              <div className="flex items-start gap-2.5 rounded-xl border border-[#FECDD3] bg-[#FFF1F2] px-3.5 py-2.5 text-xs font-medium text-[#9F1239] dark:border-[#FB7185]/30 dark:bg-[#FB7185]/10 dark:text-[#FDA4AF]">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#D61F2C] dark:text-[#FB7185]" />
                <span>
                  Editing your saved review as{' '}
                  <strong>@{currentUser?.username}</strong>. Each student gets
                  one fair review per study space.
                </span>
              </div>
            )}

            {/* Numeric Sliders (Convenience, Light, Wi-Fi) */}
            <div className="space-y-4">
              {SLIDERS.slice(0, 3).map(({ key, label, hint, icon: Icon }) => (
                <div
                  key={key}
                  className="rounded-2xl border border-[#F1F5F9] bg-[#FAFAFA] p-4 dark:border-white/[0.06] dark:bg-white/[0.02]"
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <label
                      htmlFor={`slider-${key}`}
                      className="flex items-center gap-2 text-sm font-semibold text-[#1F2937] dark:text-[#F3F4F6]"
                    >
                      <Icon className="h-4 w-4 text-[#D61F2C] dark:text-[#FB7185]" />
                      {label}
                    </label>
                    <span className="rounded-lg bg-white px-2.5 py-1 text-sm font-extrabold tabular-nums text-[#D61F2C] ring-1 ring-slate-200/80 dark:bg-[#141517] dark:text-[#FB7185] dark:ring-white/10">
                      {scores[key]}{' '}
                      <span className="text-xs font-normal text-slate-400">
                        / 10
                      </span>
                    </span>
                  </div>
                  <input
                    id={`slider-${key}`}
                    type="range"
                    min="1"
                    max="10"
                    step="1"
                    value={scores[key]}
                    onChange={(e) =>
                      setScores((prev) => ({
                        ...prev,
                        [key]: Number(e.target.value),
                      }))
                    }
                    className="sss-slider w-full cursor-pointer"
                  />
                  <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400 dark:text-slate-500">
                    <span>1 (Poor)</span>
                    <span className="hidden sm:inline">{hint}</span>
                    <span>10 (Excellent)</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Available Status (3 Selectable Pill Buttons) */}
            <div className="rounded-2xl border border-[#F1F5F9] bg-[#FAFAFA] p-4 dark:border-white/[0.06] dark:bg-white/[0.02]">
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-sm font-semibold text-[#1F2937] dark:text-[#F3F4F6]">
                  <Users className="h-4 w-4 text-[#D61F2C] dark:text-[#FB7185]" />
                  Available Status
                </span>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Auto-scored up to 10 pts
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                {AVAILABILITY_OPTIONS.map((opt) => {
                  const isActive = scores.availableStatus === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() =>
                        setScores((prev) => ({
                          ...prev,
                          availableStatus: opt.value,
                        }))
                      }
                      aria-pressed={isActive}
                      className={`flex flex-col items-center justify-center rounded-xl border px-3 py-3 text-center transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D61F2C] ${
                        isActive
                          ? opt.activeButtonClass
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-white/10 dark:bg-[#1E2024] dark:text-slate-200 dark:hover:bg-white/[0.07]'
                      }`}
                    >
                      <span className="text-sm font-bold">{opt.label}</span>
                      <span
                        className={`mt-0.5 text-xs font-semibold ${
                          isActive
                            ? 'opacity-90'
                            : 'text-slate-400 dark:text-slate-400'
                        }`}
                      >
                        {opt.points} pts
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Comfort Score Slider */}
            {SLIDERS.slice(3).map(({ key, label, hint, icon: Icon }) => (
              <div
                key={key}
                className="rounded-2xl border border-[#F1F5F9] bg-[#FAFAFA] p-4 dark:border-white/[0.06] dark:bg-white/[0.02]"
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <label
                    htmlFor={`slider-${key}`}
                    className="flex items-center gap-2 text-sm font-semibold text-[#1F2937] dark:text-[#F3F4F6]"
                  >
                    <Icon className="h-4 w-4 text-[#D61F2C] dark:text-[#FB7185]" />
                    {label}
                  </label>
                  <span className="rounded-lg bg-white px-2.5 py-1 text-sm font-extrabold tabular-nums text-[#D61F2C] ring-1 ring-slate-200/80 dark:bg-[#141517] dark:text-[#FB7185] dark:ring-white/10">
                    {scores[key]}{' '}
                    <span className="text-xs font-normal text-slate-400">
                      / 10
                    </span>
                  </span>
                </div>
                <input
                  id={`slider-${key}`}
                  type="range"
                  min="1"
                  max="10"
                  step="1"
                  value={scores[key]}
                  onChange={(e) =>
                    setScores((prev) => ({
                      ...prev,
                      [key]: Number(e.target.value),
                    }))
                  }
                  className="sss-slider w-full cursor-pointer"
                />
                <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400 dark:text-slate-500">
                  <span>1 (Poor)</span>
                  <span className="hidden sm:inline">{hint}</span>
                  <span>10 (Excellent)</span>
                </div>
              </div>
            ))}

            {/* Optional Comment */}
            <div>
              <label
                htmlFor="rate-comment"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Quick Student Note{' '}
                <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <textarea
                id="rate-comment"
                rows={3}
                maxLength={280}
                value={scores.comment}
                onChange={(e) =>
                  setScores((prev) => ({ ...prev, comment: e.target.value }))
                }
                placeholder="Share a quick tip for fellow Redhawks (e.g., best time of day, outlet spots, noise level)..."
                className="w-full resize-none rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#1F2937] placeholder:text-slate-400 transition-colors focus:border-[#D61F2C] focus:outline-none focus:ring-2 focus:ring-[#D61F2C]/20 dark:border-white/10 dark:bg-[#141517] dark:text-[#F3F4F6] dark:placeholder:text-slate-500 dark:focus:border-[#FB7185] dark:focus:ring-[#FB7185]/20"
              />
            </div>

            {/* Optional Photo Attachment */}
            <div>
              <span className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Attach a Photo{' '}
                <span className="font-normal text-slate-400">
                  (optional • JPG, PNG, WebP up to 5 MB)
                </span>
              </span>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="hidden"
              />
              {photoPreview ? (
                <div className="relative overflow-hidden rounded-xl border border-slate-200 dark:border-white/10">
                  <img
                    src={photoPreview}
                    alt="Review attachment preview"
                    className="h-32 w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setPhotoFile(null);
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }}
                    className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-lg bg-slate-900/75 px-2.5 py-1 text-xs font-semibold text-white hover:bg-slate-900"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-[#FAFAFA] px-4 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:border-[#D61F2C]/50 hover:bg-[#FFF1F2]/50 hover:text-[#D61F2C] dark:border-white/15 dark:bg-white/[0.02] dark:text-slate-300 dark:hover:border-[#FB7185]/50 dark:hover:text-[#FB7185]"
                >
                  <Camera className="h-4 w-4" />
                  Add a Photo to Your Review
                </button>
              )}
            </div>

            {/* Live Score Preview Box */}
            <div className="rounded-2xl border border-[#FECDD3] bg-[#FFF1F2]/70 p-4 dark:border-[#FB7185]/30 dark:bg-[#FB7185]/10">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#D61F2C] dark:text-[#FB7185]">
                    Live Score Preview
                  </p>
                  <p className="mt-0.5 text-lg font-extrabold text-[#1F2937] dark:text-[#F3F4F6]">
                    Total Score: {liveTotal} / 50
                  </p>
                </div>
                <span
                  className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold ${liveVerdict.badgeClass}`}
                >
                  {liveVerdict.label}
                </span>
              </div>
              <p className="mt-2 text-xs font-medium text-slate-600 dark:text-slate-300">
                <strong className="text-[#1F2937] dark:text-[#F3F4F6]">
                  {spot.name}
                </strong>{' '}
                gets <strong>{liveTotal} / 50</strong> • {liveVerdict.label}
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F1F5F9] px-6 py-4 dark:border-white/[0.08]">
            <div>
              {existingReview &&
                (confirmDelete ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleDelete}
                      className="rounded-xl bg-rose-600 px-3 py-2 text-xs font-semibold text-white hover:bg-rose-700"
                    >
                      Confirm Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:text-slate-300"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-50 dark:text-[#FB7185] dark:hover:bg-rose-500/10"
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete Review
                  </button>
                ))}
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/[0.06]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-[#D61F2C] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#B91C1C] active:scale-[0.98] disabled:opacity-60 dark:bg-[#F43F5E] dark:hover:bg-[#E11D48]"
              >
                {submitting
                  ? 'Saving…'
                  : existingReview
                    ? 'Update Rating'
                    : 'Submit Rating'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
