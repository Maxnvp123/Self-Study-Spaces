import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Pencil,
  Upload,
  Image as ImageIcon,
  AlertCircle,
  Trash2,
} from 'lucide-react';
import { AMENITY_OPTIONS } from '../utils/scoring';
import { validateImageFile } from '../utils/imageUpload';

export default function EditSpotModal({
  spot,
  currentUser,
  onClose,
  onSaveSpot,
}) {
  const [name, setName] = useState('');
  const [building, setBuilding] = useState('');
  const [floor, setFloor] = useState('');
  const [description, setDescription] = useState('');
  const [amenities, setAmenities] = useState([]);
  const [coverFile, setCoverFile] = useState(null);
  const [coverPreview, setCoverPreview] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!spot) return;
    setName(spot.name || '');
    setBuilding(spot.building || '');
    setFloor(spot.floor || '');
    setDescription(spot.description || '');
    setAmenities(Array.isArray(spot.amenities) ? spot.amenities : []);
    setCoverFile(null);
    setCoverPreview(null);
    setError('');
    setSaving(false);
  }, [spot]);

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
    if (!spot) return undefined;
    function handleKeyDown(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [spot, onClose]);

  if (!spot) return null;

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

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('Study space name is required.');
      return;
    }
    if (!building.trim()) {
      setError('Building name is required.');
      return;
    }

    setSaving(true);
    try {
      await onSaveSpot(
        spot.id,
        {
          name: name.trim(),
          building: building.trim(),
          floor: floor.trim() || 'Main Floor',
          description: description.trim(),
          amenities,
        },
        coverFile
      );
    } catch (err) {
      setError(err?.message || 'Failed to update study space.');
    } finally {
      setSaving(false);
    }
  }

  const displayedPreview = coverPreview || spot.coverPhotoUrl;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-spot-modal-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-[#F1F5F9] bg-white shadow-soft-lg dark:border-white/10 dark:bg-[#1E2024] dark:shadow-soft-dark">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#F1F5F9] px-6 py-5 dark:border-white/[0.08]">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF1F2] text-[#D61F2C] dark:bg-[#FB7185]/15 dark:text-[#FB7185]">
              <Pencil className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="edit-spot-modal-title"
                className="text-xl font-bold tracking-tight text-[#1F2937] dark:text-[#F3F4F6]"
              >
                Edit Study Space
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Community update credited to{' '}
                <strong className="text-[#D61F2C] dark:text-[#FB7185]">
                  @{currentUser?.username}
                </strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close edit spot modal"
            className="rounded-xl p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/[0.08] dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex flex-1 flex-col overflow-hidden"
        >
          <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
            <div>
              <label
                htmlFor="edit-spot-name"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Study Space Name <span className="text-[#D61F2C]">*</span>
              </label>
              <input
                id="edit-spot-name"
                type="text"
                maxLength={80}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError('');
                }}
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-[#1F2937] focus:border-[#D61F2C] focus:outline-none focus:ring-2 focus:ring-[#D61F2C]/20 dark:border-white/10 dark:bg-[#141517] dark:text-[#F3F4F6] dark:focus:border-[#FB7185]"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="edit-spot-building"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Building <span className="text-[#D61F2C]">*</span>
                </label>
                <input
                  id="edit-spot-building"
                  type="text"
                  maxLength={60}
                  value={building}
                  onChange={(e) => {
                    setBuilding(e.target.value);
                    setError('');
                  }}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-[#1F2937] focus:border-[#D61F2C] focus:outline-none focus:ring-2 focus:ring-[#D61F2C]/20 dark:border-white/10 dark:bg-[#141517] dark:text-[#F3F4F6] dark:focus:border-[#FB7185]"
                />
              </div>

              <div>
                <label
                  htmlFor="edit-spot-floor"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Floor / Area
                </label>
                <input
                  id="edit-spot-floor"
                  type="text"
                  maxLength={40}
                  value={floor}
                  onChange={(e) => setFloor(e.target.value)}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-[#1F2937] focus:border-[#D61F2C] focus:outline-none focus:ring-2 focus:ring-[#D61F2C]/20 dark:border-white/10 dark:bg-[#141517] dark:text-[#F3F4F6] dark:focus:border-[#FB7185]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="edit-spot-description"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Short Description
              </label>
              <textarea
                id="edit-spot-description"
                rows={3}
                maxLength={280}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe seating, lighting, outlets, or recent renovations..."
                className="w-full resize-none rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#1F2937] placeholder:text-slate-400 focus:border-[#D61F2C] focus:outline-none focus:ring-2 focus:ring-[#D61F2C]/20 dark:border-white/10 dark:bg-[#141517] dark:text-[#F3F4F6] dark:placeholder:text-slate-500 dark:focus:border-[#FB7185]"
              />
            </div>

            {/* Amenity Tags */}
            <div>
              <span className="mb-2 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Amenity Tags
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

            {/* Cover Photo Upload */}
            <div>
              <span className="mb-2 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Cover Photo{' '}
                <span className="font-normal text-slate-400">
                  (JPG, PNG, WebP • max 5 MB)
                </span>
              </span>

              {displayedPreview && (
                <div className="relative mb-2.5 overflow-hidden rounded-xl border border-slate-200 dark:border-white/10">
                  <img
                    src={displayedPreview}
                    alt="Cover preview"
                    className="h-36 w-full object-cover"
                  />
                  {coverFile && (
                    <button
                      type="button"
                      onClick={() => {
                        setCoverFile(null);
                        if (fileInputRef.current) fileInputRef.current.value = '';
                      }}
                      className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-lg bg-slate-900/75 px-2.5 py-1 text-xs font-semibold text-white hover:bg-slate-900"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove New
                    </button>
                  )}
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-[#FAFAFA] px-4 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:border-[#D61F2C]/50 hover:bg-[#FFF1F2]/50 hover:text-[#D61F2C] dark:border-white/15 dark:bg-white/[0.02] dark:text-slate-300 dark:hover:border-[#FB7185]/50 dark:hover:text-[#FB7185]"
              >
                {displayedPreview ? (
                  <>
                    <Upload className="h-4 w-4" />
                    Replace Cover Photo
                  </>
                ) : (
                  <>
                    <ImageIcon className="h-4 w-4" />
                    Upload Cover Photo
                  </>
                )}
              </button>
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
              disabled={saving}
              className="rounded-xl bg-[#D61F2C] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#B91C1C] active:scale-[0.98] disabled:opacity-60 dark:bg-[#F43F5E] dark:hover:bg-[#E11D48]"
            >
              {saving ? 'Saving Changes…' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
