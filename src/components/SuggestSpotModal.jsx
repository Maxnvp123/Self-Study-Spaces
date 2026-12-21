import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  PlusCircle,
  Compass,
  Sun,
  Wifi,
  Armchair,
  Users,
  AlertCircle,
  Camera,
  Trash2,
} from 'lucide-react';
import {
  AMENITY_OPTIONS,
  AVAILABILITY_OPTIONS,
  calculateReviewTotal,
  getVerdict,
} from '../utils/scoring';
import { validateImageFile } from '../utils/imageUpload';

const SLIDERS = [
  { key: 'convenience', label: 'Convenience', icon: Compass },
  { key: 'light', label: 'Light', icon: Sun },
  { key: 'wifi', label: 'Wi-Fi', icon: Wifi },
  { key: 'comfort', label: 'Comfort', icon: Armchair },
];

export default function SuggestSpotModal({
  isOpen,
  currentUser,
  onClose,
  onSubmitSpot,
}) {
  const [name, setName] = useState('');
  const [building, setBuilding] = useState('');
  const [floor, setFloor] = useState('');
  const [description, setDescription] = useState('');
  const [amenities, setAmenities] = useState(['Power Outlets']);
  const [coverFile, setCoverFile] = useState(null);
  const [coverPreview, setCoverPreview] = useState(null);
  const [rating, setRating] = useState({
    convenience: 8,
    light: 8,
    wifi: 8,
    availableStatus: 'Uncrowded',
    comfort: 8,
    comment: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setName('');
      setBuilding('');
      setFloor('');
      setDescription('');
      setAmenities(['Power Outlets']);
      setCoverFile(null);
      setCoverPreview(null);
      setRating({
        convenience: 8,
        light: 8,
        wifi: 8,
        availableStatus: 'Uncrowded',
        comfort: 8,
        comment: '',
      });
      setError('');
      setSubmitting(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!coverFile) {
      setCoverPreview(null);
      return undefined;
    }
    const url = URL.createObjectURL(coverFile);
    setCoverPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [coverFile]);

  useEffect(() => {
    if (!isOpen) return undefined;
    function handleKeyDown(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  function toggleAmenity(tag) {
    setAmenities((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag]
    );
  }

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
    setCoverFile(file);
  }

  const liveTotal = calculateReviewTotal(rating);
  const liveVerdict = getVerdict(liveTotal);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('Please enter a name for the study space.');
      return;
    }
    if (!building.trim()) {
      setError('Please enter the Seattle U building name.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmitSpot(
        {
          name: name.trim(),
          building: building.trim(),
          floor: floor.trim() || 'Main Floor',
          description: description.trim(),
          amenities,
        },
        rating,
        coverFile
      );
    } catch (err) {
      setError(err?.message || 'Could not add study space. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="suggest-modal-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-[#F1F5F9] bg-white shadow-soft-lg dark:border-white/10 dark:bg-[#1E2024] dark:shadow-soft-dark">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#F1F5F9] px-6 py-5 dark:border-white/[0.08]">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF1F2] text-[#D61F2C] dark:bg-[#FB7185]/15 dark:text-[#FB7185]">
              <PlusCircle className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="suggest-modal-title"
                className="text-xl font-bold tracking-tight text-[#1F2937] dark:text-[#F3F4F6]"
              >
                Suggest a Study Space
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Credited to{' '}
                <strong className="text-[#D61F2C] dark:text-[#FB7185]">
                  @{currentUser?.username}
                </strong>{' '}
                and ranked immediately
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close suggest spot modal"
            className="rounded-xl p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/[0.08] dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex flex-1 flex-col overflow-hidden"
        >
          <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
            {/* Spot Details */}
            <div className="space-y-3.5">
              <div>
                <label
                  htmlFor="suggest-name"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Study Space Name <span className="text-[#D61F2C]">*</span>
                </label>
                <input
                  id="suggest-name"
                  type="text"
                  autoFocus
                  maxLength={80}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setError('');
                  }}
                  placeholder="e.g., Hunthausen Hall – 3rd Floor Window Tables"
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-[#1F2937] placeholder:text-slate-400 focus:border-[#D61F2C] focus:outline-none focus:ring-2 focus:ring-[#D61F2C]/20 dark:border-white/10 dark:bg-[#141517] dark:text-[#F3F4F6] dark:placeholder:text-slate-500 dark:focus:border-[#FB7185]"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="suggest-building"
                    className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Building <span className="text-[#D61F2C]">*</span>
                  </label>
                  <input
                    id="suggest-building"
                    type="text"
                    maxLength={60}
                    value={building}
                    onChange={(e) => {
                      setBuilding(e.target.value);
                      setError('');
                    }}
                    placeholder="e.g., Hunthausen Hall"
                    className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-[#1F2937] placeholder:text-slate-400 focus:border-[#D61F2C] focus:outline-none focus:ring-2 focus:ring-[#D61F2C]/20 dark:border-white/10 dark:bg-[#141517] dark:text-[#F3F4F6] dark:placeholder:text-slate-500 dark:focus:border-[#FB7185]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="suggest-floor"
                    className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Floor / Area
                  </label>
                  <input
                    id="suggest-floor"
                    type="text"
                    maxLength={40}
                    value={floor}
                    onChange={(e) => setFloor(e.target.value)}
                    placeholder="e.g., 3rd Floor"
                    className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-[#1F2937] placeholder:text-slate-400 focus:border-[#D61F2C] focus:outline-none focus:ring-2 focus:ring-[#D61F2C]/20 dark:border-white/10 dark:bg-[#141517] dark:text-[#F3F4F6] dark:placeholder:text-slate-500 dark:focus:border-[#FB7185]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="suggest-description"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Short Description{' '}
                  <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <textarea
                  id="suggest-description"
                  rows={2}
                  maxLength={240}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Briefly describe the seating, outlets, or vibe..."
                  className="w-full resize-none rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#1F2937] placeholder:text-slate-400 focus:border-[#D61F2C] focus:outline-none focus:ring-2 focus:ring-[#D61F2C]/20 dark:border-white/10 dark:bg-[#141517] dark:text-[#F3F4F6] dark:placeholder:text-slate-500 dark:focus:border-[#FB7185]"
                />
              </div>

              {/* Optional Cover Photo */}
              <div>
                <span className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Cover Photo{' '}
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
                {coverPreview ? (
                  <div className="relative overflow-hidden rounded-xl border border-slate-200 dark:border-white/10">
                    <img
                      src={coverPreview}
                      alt="Cover photo preview"
                      className="h-36 w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setCoverFile(null);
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
                    Upload Cover Photo
                  </button>
                )}
              </div>
            </div>

            {/* Amenity Tags */}
            <div>
              <span className="mb-2 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Amenities &amp; Vibe
              </span>
              <div className="flex flex-wrap gap-2">
                {AMENITY_OPTIONS.map((tag) => {
                  const selected = amenities.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleAmenity(tag)}
                      aria-pressed={selected}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all ${
                        selected
                          ? 'border-[#D61F2C] bg-[#FFF1F2] text-[#D61F2C] dark:border-[#FB7185] dark:bg-[#FB7185]/15 dark:text-[#FB7185]'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-white/10 dark:bg-[#141517] dark:text-slate-300'
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Initial 50-Point Rating */}
            <div className="border-t border-[#F1F5F9] pt-4 dark:border-white/[0.08]">
              <h3 className="mb-3 text-sm font-bold text-[#1F2937] dark:text-[#F3F4F6]">
                Your Initial 50-Point Rating
              </h3>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {SLIDERS.map(({ key, label, icon: Icon }) => (
                  <div
                    key={key}
                    className="rounded-xl border border-[#F1F5F9] bg-[#FAFAFA] p-3.5 dark:border-white/[0.06] dark:bg-white/[0.02]"
                  >
                    <div className="mb-2 flex items-center justify-between">
                      <label
                        htmlFor={`suggest-slider-${key}`}
                        className="flex items-center gap-1.5 text-xs font-semibold text-[#1F2937] dark:text-[#F3F4F6]"
                      >
                        <Icon className="h-3.5 w-3.5 text-[#D61F2C] dark:text-[#FB7185]" />
                        {label}
                      </label>
                      <span className="text-xs font-extrabold tabular-nums text-[#D61F2C] dark:text-[#FB7185]">
                        {rating[key]}/10
                      </span>
                    </div>
                    <input
                      id={`suggest-slider-${key}`}
                      type="range"
                      min="1"
                      max="10"
                      step="1"
                      value={rating[key]}
                      onChange={(e) =>
                        setRating((prev) => ({
                          ...prev,
                          [key]: Number(e.target.value),
                        }))
                      }
                      className="sss-slider w-full cursor-pointer"
                    />
                  </div>
                ))}
              </div>

              <div className="mt-3 rounded-xl border border-[#F1F5F9] bg-[#FAFAFA] p-3.5 dark:border-white/[0.06] dark:bg-white/[0.02]">
                <div className="mb-2.5 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-[#1F2937] dark:text-[#F3F4F6]">
                    <Users className="h-3.5 w-3.5 text-[#D61F2C] dark:text-[#FB7185]" />
                    Available Status
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Mapped to /10 pts
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {AVAILABILITY_OPTIONS.map((opt) => {
                    const active = rating.availableStatus === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() =>
                          setRating((prev) => ({
                            ...prev,
                            availableStatus: opt.value,
                          }))
                        }
                        className={`rounded-xl border px-2 py-2.5 text-center transition-all ${
                          active
                            ? opt.activeButtonClass
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-[#1E2024] dark:text-slate-200'
                        }`}
                      >
                        <div className="text-xs font-bold">{opt.label}</div>
                        <div className="text-[11px] opacity-80">
                          {opt.points} pts
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-3">
                <label
                  htmlFor="suggest-comment"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  First Review Note{' '}
                  <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <textarea
                  id="suggest-comment"
                  rows={2}
                  maxLength={280}
                  value={rating.comment}
                  onChange={(e) =>
                    setRating((prev) => ({ ...prev, comment: e.target.value }))
                  }
                  placeholder="Why do you like studying here?"
                  className="w-full resize-none rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#1F2937] placeholder:text-slate-400 focus:border-[#D61F2C] focus:outline-none focus:ring-2 focus:ring-[#D61F2C]/20 dark:border-white/10 dark:bg-[#141517] dark:text-[#F3F4F6] dark:placeholder:text-slate-500 dark:focus:border-[#FB7185]"
                />
              </div>
            </div>

            {/* Live Score Preview */}
            <div className="rounded-2xl border border-[#FECDD3] bg-[#FFF1F2]/70 p-4 dark:border-[#FB7185]/30 dark:bg-[#FB7185]/10">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#D61F2C] dark:text-[#FB7185]">
                    Initial Score Preview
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
              <p className="mt-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                <strong className="text-[#1F2937] dark:text-[#F3F4F6]">
                  {name.trim() || 'Your new spot'}
                </strong>{' '}
                starts at <strong>{liveTotal} / 50</strong> • {liveVerdict.label}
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

          <div className="flex items-center justify-end gap-2.5 border-t border-[#F1F5F9] px-6 py-4 dark:border-white/[0.08]">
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
              {submitting ? 'Adding Spot…' : 'Add Study Space'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
