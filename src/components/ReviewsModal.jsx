import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  MapPin,
  Star,
  Trash2,
  Pencil,
  MessageSquare,
  Camera,
  Plus,
  ZoomIn,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  Clock,
  Radio,
} from 'lucide-react';
import {
  AVAILABILITY_OPTIONS,
  calculateReviewTotal,
  formatRelativeDate,
  formatScore,
  getAvailabilityMeta,
  getAvailabilityScore,
  getVerdict,
} from '../utils/scoring';
import { validateImageFile } from '../utils/imageUpload';

export default function ReviewsModal({
  spot,
  currentUser,
  autoOpenPhotoForm = false,
  onClose,
  onRateSpot,
  onEditSpot,
  onUpdateStatus,
  onDeleteReview,
  onAddPhoto,
  onDeletePhoto,
  onRequireAuthForPhoto,
}) {
  const [confirmDeleteReview, setConfirmDeleteReview] = useState(false);
  const [isDeletingReview, setIsDeletingReview] = useState(false);

  // Add photo inline form
  const [showPhotoForm, setShowPhotoForm] = useState(autoOpenPhotoForm);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [photoCaption, setPhotoCaption] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [deletingPhotoId, setDeletingPhotoId] = useState(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // Lightbox state
  const [lightboxIndex, setLightboxIndex] = useState(null);
  const [standaloneLightboxUrl, setStandaloneLightboxUrl] = useState(null);

  const fileInputRef = useRef(null);

  useEffect(() => {
    setShowPhotoForm(autoOpenPhotoForm);
  }, [autoOpenPhotoForm, spot?.id]);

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
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        if (lightboxIndex !== null || standaloneLightboxUrl) {
          setLightboxIndex(null);
          setStandaloneLightboxUrl(null);
        } else {
          onClose();
        }
      }
      if (lightboxIndex !== null && spot?.photos?.length > 1) {
        if (e.key === 'ArrowRight') {
          setLightboxIndex((prev) => (prev + 1) % spot.photos.length);
        } else if (e.key === 'ArrowLeft') {
          setLightboxIndex(
            (prev) => (prev - 1 + spot.photos.length) % spot.photos.length
          );
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, lightboxIndex, standaloneLightboxUrl, spot?.photos?.length]);

  if (!spot) return null;

  const { metrics } = spot;
  const availMeta = getAvailabilityMeta(metrics.availableStatus);
  const photos = spot.photos || [];
  const sortedReviews = [...(spot.reviews || [])].sort(
    (a, b) =>
      new Date(b.updatedAt || b.createdAt).getTime() -
      new Date(a.updatedAt || a.createdAt).getTime()
  );

  const userHasReviewed =
    currentUser &&
    sortedReviews.some(
      (r) =>
        (r.userId && r.userId === currentUser.id) ||
        r.username.toLowerCase() === currentUser.username.toLowerCase()
    );

  async function handleConfirmDeleteReview() {
    setIsDeletingReview(true);
    try {
      await onDeleteReview(spot.id);
      setConfirmDeleteReview(false);
    } finally {
      setIsDeletingReview(false);
    }
  }

  function handleOpenAddPhotoClick() {
    if (!currentUser) {
      onRequireAuthForPhoto(spot);
      return;
    }
    setShowPhotoForm((prev) => !prev);
    setPhotoError('');
  }

  function handleFileSelect(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const validationErr = validateImageFile(file);
    if (validationErr) {
      setPhotoError(validationErr);
      e.target.value = '';
      return;
    }
    setPhotoError('');
    setPhotoFile(file);
  }

  async function handlePhotoUploadSubmit(e) {
    e.preventDefault();
    if (!photoFile) {
      setPhotoError('Please choose an image to upload.');
      return;
    }
    setUploadingPhoto(true);
    setPhotoError('');
    try {
      await onAddPhoto(spot.id, photoFile, photoCaption);
      setPhotoFile(null);
      setPhotoCaption('');
      setShowPhotoForm(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err) {
      setPhotoError(err?.message || 'Failed to upload photo.');
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function handleDeletePhotoClick(photo) {
    setDeletingPhotoId(photo.id);
    try {
      await onDeletePhoto(photo, spot);
      if (lightboxIndex !== null) {
        setLightboxIndex(null);
      }
    } finally {
      setDeletingPhotoId(null);
    }
  }

  async function handleQuickStatus(nextStatus) {
    if (updatingStatus) return;
    setUpdatingStatus(true);
    try {
      await onUpdateStatus(spot, nextStatus);
    } finally {
      setUpdatingStatus(false);
    }
  }

  const activeLightboxPhoto =
    lightboxIndex !== null ? photos[lightboxIndex] || null : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reviews-modal-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#F1F5F9] bg-white shadow-soft-lg dark:border-white/10 dark:bg-[#1E2024] dark:shadow-soft-dark">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#F1F5F9] px-6 py-5 dark:border-white/[0.08]">
          <div className="min-w-0">
            <h2
              id="reviews-modal-title"
              className="text-xl font-bold tracking-tight text-[#1F2937] dark:text-[#F3F4F6]"
            >
              {spot.name}
            </h2>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400">
              <MapPin className="h-4 w-4 shrink-0 text-[#D61F2C] dark:text-[#FB7185]" />
              <span>
                {spot.building}
                {spot.floor ? ` • ${spot.floor}` : ''}
              </span>
            </p>
            {spot.description && (
              <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {spot.description}
              </p>
            )}
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400 dark:text-slate-500">
              {spot.createdByUsername && (
                <span>Added by @{spot.createdByUsername}</span>
              )}
              {spot.updatedByUsername && (
                <span className="font-medium text-slate-500 dark:text-slate-400">
                  • Last edited by @{spot.updatedByUsername}
                  {spot.updatedAt ? ` (${formatRelativeDate(spot.updatedAt)})` : ''}
                </span>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onEditSpot(spot);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-[#D61F2C]/40 hover:bg-[#FFF1F2]/60 hover:text-[#D61F2C] dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-200 dark:hover:border-[#FB7185]/40 dark:hover:text-[#FB7185]"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit Spot
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close spot details modal"
              className="rounded-xl p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/[0.08] dark:hover:text-slate-200"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto">
          {/* Score & Quick Status Check-In Strip */}
          <div className="border-b border-[#F1F5F9] bg-[#FAFAFA] px-6 py-4 dark:border-white/[0.08] dark:bg-white/[0.02]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex items-baseline gap-1">
                  <span className="text-3xl font-extrabold text-[#1F2937] dark:text-[#F3F4F6]">
                    {formatScore(metrics.totalScore)}
                  </span>
                  <span className="text-sm font-semibold text-slate-400">
                    / 50
                  </span>
                </div>
                <span
                  className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold ${metrics.verdict.badgeClass}`}
                >
                  {metrics.verdict.label}
                </span>
              </div>

              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${availMeta.pillClass}`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${availMeta.dotClass}`}
                />
                {metrics.availableStatus}
              </span>
            </div>

            {/* 1-Click Live Crowd Status Check-In */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/70 bg-white px-3.5 py-2.5 dark:border-white/[0.08] dark:bg-[#1E2024]">
              <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                <Radio className="h-3.5 w-3.5 text-[#D61F2C] dark:text-[#FB7185]" />
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  Update Status:
                </span>
                {spot.statusUpdatedAt && (
                  <span className="inline-flex items-center gap-1 text-[11px]">
                    <Clock className="h-3 w-3" />
                    updated {formatRelativeDate(spot.statusUpdatedAt)}
                    {spot.statusUpdatedByUsername
                      ? ` by @${spot.statusUpdatedByUsername}`
                      : ''}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                {AVAILABILITY_OPTIONS.map((opt) => {
                  const active = metrics.availableStatus === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      disabled={updatingStatus}
                      onClick={() => handleQuickStatus(opt.value)}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-all disabled:opacity-50 ${
                        active
                          ? opt.activeButtonClass
                          : 'border-slate-200 bg-[#FAFAFA] text-slate-600 hover:bg-slate-100 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-300 dark:hover:bg-white/[0.08]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                { label: 'Convenience', val: metrics.convenience },
                { label: 'Light', val: metrics.light },
                { label: 'Wi-Fi', val: metrics.wifi },
                { label: 'Comfort', val: metrics.comfort },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl border border-slate-200/70 bg-white px-3 py-2 text-center dark:border-white/[0.06] dark:bg-[#1E2024]"
                >
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {item.label}
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-[#1F2937] dark:text-[#F3F4F6]">
                    {formatScore(item.val)}
                    <span className="text-xs font-normal text-slate-400">
                      /10
                    </span>
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Photo Gallery Section */}
          <div className="border-b border-[#F1F5F9] px-6 py-5 dark:border-white/[0.08]">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-sm font-bold text-[#1F2937] dark:text-[#F3F4F6]">
                <Camera className="h-4 w-4 text-[#D61F2C] dark:text-[#FB7185]" />
                Student Photo Gallery ({photos.length})
              </h3>
              <button
                type="button"
                onClick={handleOpenAddPhotoClick}
                className="inline-flex items-center gap-1 rounded-xl bg-[#FFF1F2] px-3 py-1.5 text-xs font-semibold text-[#D61F2C] transition-colors hover:bg-[#FFE4E6] dark:bg-[#FB7185]/15 dark:text-[#FB7185] dark:hover:bg-[#FB7185]/25"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Photo
              </button>
            </div>

            {/* Inline Photo Upload Form */}
            {showPhotoForm && currentUser && (
              <form
                onSubmit={handlePhotoUploadSubmit}
                className="mb-4 rounded-2xl border border-[#FECDD3] bg-[#FFF1F2]/50 p-4 dark:border-[#FB7185]/30 dark:bg-[#FB7185]/[0.07]"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileSelect}
                  className="hidden"
                />

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  {photoPreview ? (
                    <img
                      src={photoPreview}
                      alt="Upload preview"
                      className="h-20 w-28 shrink-0 rounded-xl border border-slate-200 object-cover dark:border-white/10"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex h-20 w-full shrink-0 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white text-xs font-semibold text-slate-600 hover:border-[#D61F2C] hover:text-[#D61F2C] dark:border-white/15 dark:bg-[#141517] dark:text-slate-300 sm:w-32"
                    >
                      <Camera className="mb-1 h-4 w-4" />
                      Choose Image
                    </button>
                  )}

                  <div className="flex-1 space-y-2">
                    <input
                      type="text"
                      maxLength={140}
                      value={photoCaption}
                      onChange={(e) => setPhotoCaption(e.target.value)}
                      placeholder="Optional caption (e.g., Window desks with outlets)"
                      className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-[#1F2937] placeholder:text-slate-400 focus:border-[#D61F2C] focus:outline-none dark:border-white/10 dark:bg-[#141517] dark:text-[#F3F4F6]"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="text-xs font-semibold text-slate-600 hover:underline dark:text-slate-300"
                      >
                        {photoFile ? 'Change photo' : 'JPG, PNG, WebP (max 5 MB)'}
                      </button>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setShowPhotoForm(false);
                            setPhotoFile(null);
                            setPhotoCaption('');
                            setPhotoError('');
                          }}
                          className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-500 hover:bg-white/70 dark:text-slate-300"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={uploadingPhoto || !photoFile}
                          className="rounded-xl bg-[#D61F2C] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#B91C1C] disabled:opacity-50 dark:bg-[#F43F5E] dark:hover:bg-[#E11D48]"
                        >
                          {uploadingPhoto ? 'Uploading…' : 'Upload Photo'}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {photoError && (
                  <p className="mt-2 flex items-center gap-1 text-xs font-medium text-rose-600 dark:text-[#FB7185]">
                    <AlertCircle className="h-3.5 w-3.5" />
                    {photoError}
                  </p>
                )}
              </form>
            )}

            {photos.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-[#FAFAFA] px-4 py-6 text-center dark:border-white/10 dark:bg-white/[0.02]">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  No student photos yet. Snap a quick shot of the desks, light,
                  or view to help fellow Redhawks!
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {photos.map((photo, idx) => {
                  const canDelete =
                    currentUser && photo.userId === currentUser.id;
                  return (
                    <div
                      key={photo.id}
                      className="group relative overflow-hidden rounded-xl border border-[#F1F5F9] bg-[#FAFAFA] dark:border-white/[0.08] dark:bg-white/[0.03]"
                    >
                      <button
                        type="button"
                        onClick={() => setLightboxIndex(idx)}
                        className="relative block h-28 w-full overflow-hidden focus:outline-none"
                      >
                        <img
                          src={photo.photoUrl}
                          alt={photo.caption || spot.name}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                        <span className="absolute inset-0 flex items-center justify-center bg-slate-950/0 opacity-0 transition-all group-hover:bg-slate-950/30 group-hover:opacity-100">
                          <ZoomIn className="h-5 w-5 text-white" />
                        </span>
                      </button>

                      <div className="flex items-center justify-between gap-1 px-2.5 py-2">
                        <div className="min-w-0">
                          {photo.caption && (
                            <p className="truncate text-[11px] font-medium text-slate-700 dark:text-slate-200">
                              {photo.caption}
                            </p>
                          )}
                          <p className="truncate text-[10px] text-slate-400 dark:text-slate-500">
                            @{photo.username} • {formatRelativeDate(photo.createdAt)}
                          </p>
                        </div>
                        {canDelete && (
                          <button
                            type="button"
                            disabled={deletingPhotoId === photo.id}
                            onClick={() => handleDeletePhotoClick(photo)}
                            title="Delete your photo"
                            aria-label="Delete photo"
                            className="shrink-0 rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50 dark:hover:bg-rose-500/15 dark:hover:text-[#FB7185]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Student Reviews Section */}
          <div className="px-6 py-5">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-[#1F2937] dark:text-[#F3F4F6]">
              <MessageSquare className="h-4 w-4 text-[#D61F2C] dark:text-[#FB7185]" />
              Student Reviews ({sortedReviews.length})
            </h3>

            {sortedReviews.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 py-10 text-center dark:border-white/10">
                <MessageSquare className="h-8 w-8 text-slate-300 dark:text-slate-600" />
                <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-200">
                  No student reviews yet
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Be the first Seattle U student to rate this study space.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {sortedReviews.map((review) => {
                  const isOwn =
                    currentUser &&
                    ((review.userId && review.userId === currentUser.id) ||
                      review.username.toLowerCase() ===
                        currentUser.username.toLowerCase());
                  const revTotal = calculateReviewTotal(review);
                  const revVerdict = getVerdict(revTotal);
                  const revAvail = getAvailabilityMeta(review.availableStatus);

                  return (
                    <div
                      key={review.id}
                      className={`rounded-2xl border p-4 transition-colors ${
                        isOwn
                          ? 'border-[#FECDD3] bg-[#FFF1F2]/40 dark:border-[#FB7185]/30 dark:bg-[#FB7185]/[0.06]'
                          : 'border-[#F1F5F9] bg-[#FAFAFA] dark:border-white/[0.06] dark:bg-white/[0.02]'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#D61F2C]/10 text-xs font-bold text-[#D61F2C] dark:bg-[#FB7185]/20 dark:text-[#FB7185]">
                            {review.username.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="text-sm font-bold text-[#1F2937] dark:text-[#F3F4F6]">
                                @{review.username}
                              </span>
                              {isOwn && (
                                <span className="rounded-md bg-[#D61F2C] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white dark:bg-[#F43F5E]">
                                  You
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-400 dark:text-slate-500">
                              {formatRelativeDate(
                                review.updatedAt || review.createdAt
                              )}
                              {review.updatedAt &&
                              review.updatedAt !== review.createdAt
                                ? ' • edited'
                                : ''}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${revAvail.pillClass}`}
                          >
                            {review.availableStatus} (+
                            {getAvailabilityScore(review.availableStatus)})
                          </span>
                          <span
                            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold ${revVerdict.badgeClass}`}
                          >
                            {revTotal} / 50
                          </span>
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                        <span className="rounded-md bg-white px-2 py-1 shadow-2xs ring-1 ring-slate-200/70 dark:bg-[#1E2024] dark:ring-white/10">
                          Convenience: <strong>{review.convenience}/10</strong>
                        </span>
                        <span className="rounded-md bg-white px-2 py-1 shadow-2xs ring-1 ring-slate-200/70 dark:bg-[#1E2024] dark:ring-white/10">
                          Light: <strong>{review.light}/10</strong>
                        </span>
                        <span className="rounded-md bg-white px-2 py-1 shadow-2xs ring-1 ring-slate-200/70 dark:bg-[#1E2024] dark:ring-white/10">
                          Wi-Fi: <strong>{review.wifi}/10</strong>
                        </span>
                        <span className="rounded-md bg-white px-2 py-1 shadow-2xs ring-1 ring-slate-200/70 dark:bg-[#1E2024] dark:ring-white/10">
                          Comfort: <strong>{review.comfort}/10</strong>
                        </span>
                      </div>

                      {review.comment && (
                        <p className="mt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                          “{review.comment}”
                        </p>
                      )}

                      {review.photoUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setStandaloneLightboxUrl(review.photoUrl)
                          }
                          className="mt-3 block overflow-hidden rounded-xl border border-slate-200/80 dark:border-white/10"
                        >
                          <img
                            src={review.photoUrl}
                            alt={`Photo by @${review.username}`}
                            loading="lazy"
                            className="h-28 w-44 object-cover transition-transform hover:scale-105"
                          />
                        </button>
                      )}

                      {isOwn && (
                        <div className="mt-3.5 flex flex-wrap items-center justify-end gap-2 border-t border-slate-200/60 pt-3 dark:border-white/[0.08]">
                          {confirmDeleteReview ? (
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-medium text-rose-600 dark:text-[#FB7185]">
                                Delete your review?
                              </span>
                              <button
                                type="button"
                                disabled={isDeletingReview}
                                onClick={handleConfirmDeleteReview}
                                className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                              >
                                {isDeletingReview ? 'Deleting…' : 'Confirm'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteReview(false)}
                                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-white/10 dark:bg-transparent dark:text-slate-300"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  onClose();
                                  onRateSpot(spot);
                                }}
                                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-white dark:text-slate-200 dark:hover:bg-white/10"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                Edit Review
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteReview(true)}
                                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-100/70 dark:text-[#FB7185] dark:hover:bg-rose-500/15"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                Delete
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-[#F1F5F9] px-6 py-4 dark:border-white/[0.08]">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/[0.06]"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onRateSpot(spot);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#D61F2C] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#B91C1C] dark:bg-[#F43F5E] dark:hover:bg-[#E11D48]"
          >
            <Star className="h-4 w-4" />
            {userHasReviewed ? 'Update My Rating' : 'Rate This Spot'}
          </button>
        </div>
      </div>

      {/* Lightbox Zoom Overlay */}
      {(activeLightboxPhoto || standaloneLightboxUrl) && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setLightboxIndex(null);
              setStandaloneLightboxUrl(null);
            }
          }}
        >
          <button
            type="button"
            onClick={() => {
              setLightboxIndex(null);
              setStandaloneLightboxUrl(null);
            }}
            aria-label="Close photo lightbox"
            className="absolute right-4 top-4 rounded-xl bg-white/10 p-2.5 text-white transition-colors hover:bg-white/20"
          >
            <X className="h-5 w-5" />
          </button>

          {activeLightboxPhoto && photos.length > 1 && (
            <>
              <button
                type="button"
                onClick={() =>
                  setLightboxIndex(
                    (prev) => (prev - 1 + photos.length) % photos.length
                  )
                }
                aria-label="Previous photo"
                className="absolute left-4 rounded-xl bg-white/10 p-2.5 text-white transition-colors hover:bg-white/20"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setLightboxIndex((prev) => (prev + 1) % photos.length)
                }
                aria-label="Next photo"
                className="absolute right-4 rounded-xl bg-white/10 p-2.5 text-white transition-colors hover:bg-white/20"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            </>
          )}

          <div className="flex max-h-[88vh] max-w-4xl flex-col items-center">
            <img
              src={activeLightboxPhoto?.photoUrl || standaloneLightboxUrl}
              alt={activeLightboxPhoto?.caption || spot.name}
              className="max-h-[75vh] w-auto rounded-2xl object-contain shadow-2xl"
            />
            {activeLightboxPhoto && (
              <div className="mt-3 flex flex-wrap items-center justify-center gap-3 text-center text-xs text-slate-200">
                {activeLightboxPhoto.caption && (
                  <span className="font-medium">
                    {activeLightboxPhoto.caption}
                  </span>
                )}
                <span className="text-slate-400">
                  Uploaded by @{activeLightboxPhoto.username} •{' '}
                  {formatRelativeDate(activeLightboxPhoto.createdAt)}
                </span>
                {currentUser &&
                  activeLightboxPhoto.userId === currentUser.id && (
                    <button
                      type="button"
                      disabled={deletingPhotoId === activeLightboxPhoto.id}
                      onClick={() =>
                        handleDeletePhotoClick(activeLightboxPhoto)
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-rose-600/90 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete Photo
                    </button>
                  )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
