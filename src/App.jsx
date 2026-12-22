import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Search,
  X,
  SlidersHorizontal,
  Sparkles,
  CheckCircle2,
  MapPin,
  RotateCcw,
  AlertTriangle,
  Database,
  Wind,
  VolumeX,
  Smile,
  Pencil,
  Check,
} from 'lucide-react';
import Navbar from './components/Navbar';
import Leaderboard from './components/Leaderboard';
import SpotCard from './components/SpotCard';
import AuthModal from './components/AuthModal';
import RateSpotModal from './components/RateSpotModal';
import SuggestSpotModal from './components/SuggestSpotModal';
import EditSpotModal from './components/EditSpotModal';
import BreatherModal from './components/BreatherModal';
import ReviewsModal from './components/ReviewsModal';
import SeattleUBackground, {
  SeattleUCrest,
} from './components/SeattleUBackground';
import { isSupabaseConfigured } from './lib/supabase';
import { authService } from './services/authService';
import { spotsService } from './services/spotsService';
import { FILTER_OPTIONS, SORT_OPTIONS } from './utils/scoring';

const THEME_STORAGE_KEY = 'sss_theme_v1';
const FIRST_NAME_STORAGE_KEY = 'sss_first_name_v1';
const PROTECTED_PROMPT =
  'Sign in or pick a username to rate spots, update status, edit details, or upload photos';

function getFriendlyGreeting(displayName) {
  const hour = new Date().getHours();
  const name = displayName || 'Redhawk';
  if (hour >= 5 && hour < 12) {
    return `Good morning, ${name} — ready for a great study session?`;
  }
  if (hour >= 12 && hour < 17) {
    return `Good afternoon, ${name} — find your focus on campus.`;
  }
  if (hour >= 17 && hour < 22) {
    return `Good evening, ${name} — settle into a calm campus spot.`;
  }
  return `Late-night study session, ${name}? You’ve got this.`;
}

export default function App() {
  const [user, setUser] = useState(null);
  const [spots, setSpots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Theme (Light default, Evening dark mode toggle)
  const [isDark, setIsDark] = useState(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  // Personalized First Name (persisted locally for guests & synced to Supabase for signed-in users)
  const [localFirstName, setLocalFirstName] = useState(() => {
    try {
      return localStorage.getItem(FIRST_NAME_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [editingFirstName, setEditingFirstName] = useState(false);
  const [firstNameDraft, setFirstNameDraft] = useState('');
  const [savingFirstName, setSavingFirstName] = useState(false);

  // Search, Filter & Sort
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('All Spots');
  const [sortBy, setSortBy] = useState('totalScore');

  // Modals
  const [authModalState, setAuthModalState] = useState({
    open: false,
    mode: 'login',
    prompt: '',
  });
  const [pendingAction, setPendingAction] = useState(null);
  const [ratingSpotId, setRatingSpotId] = useState(null);
  const [editingSpotId, setEditingSpotId] = useState(null);
  const [reviewsSpotId, setReviewsSpotId] = useState(null);
  const [autoOpenPhotoForm, setAutoOpenPhotoForm] = useState(false);
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [breatherOpen, setBreatherOpen] = useState(false);

  // Subtle Toast Notification
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, tone = 'success') => {
    const id = Date.now();
    setToast({ id, message, tone });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  // Apply Evening Mode class to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [isDark]);

  // Initial Async Boot (Supabase Auth Session + Shared Study Spaces)
  const loadSpots = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    setLoadError('');
    try {
      const initialSpots = await spotsService.getAllSpots();
      setSpots(initialSpots);
    } catch (err) {
      setLoadError(
        err?.message ||
          'Could not connect to Supabase. Verify your .env credentials and schema.sql.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function bootstrap() {
      if (!isSupabaseConfigured) {
        setLoading(false);
        return;
      }
      try {
        const [sessionUser, initialSpots] = await Promise.all([
          authService.getCurrentUser(),
          spotsService.getAllSpots(),
        ]);
        if (!active) return;
        setUser(sessionUser);
        setSpots(initialSpots);
      } catch (err) {
        if (!active) return;
        setLoadError(
          err?.message ||
            'Could not load study spaces from Supabase. Check your database setup.'
        );
      } finally {
        if (active) setLoading(false);
      }
    }
    bootstrap();

    const unsubscribe = authService.onAuthStateChange((nextUser) => {
      if (active) setUser(nextUser);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  // Live Top 3 Leaderboard (always computed across all spaces)
  const topThreeSpots = useMemo(() => {
    return [...spots]
      .sort((a, b) => {
        if (b.metrics.totalScore !== a.metrics.totalScore) {
          return b.metrics.totalScore - a.metrics.totalScore;
        }
        if (b.metrics.reviewCount !== a.metrics.reviewCount) {
          return b.metrics.reviewCount - a.metrics.reviewCount;
        }
        return b.metrics.wifi - a.metrics.wifi;
      })
      .slice(0, 3);
  }, [spots]);

  // Filtered & Sorted Study Spaces Grid
  const filteredSpots = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const filtered = spots.filter((spot) => {
      if (q) {
        const haystack = `${spot.name} ${spot.building} ${spot.floor || ''} ${
          spot.description || ''
        } ${(spot.amenities || []).join(' ')}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      if (activeFilter === 'All Spots') return true;
      if (activeFilter === 'Uncrowded Now') {
        return spot.metrics.availableStatus === 'Uncrowded';
      }
      return (spot.amenities || []).includes(activeFilter);
    });

    return [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'wifi':
          return (
            b.metrics.wifi - a.metrics.wifi ||
            b.metrics.totalScore - a.metrics.totalScore
          );
        case 'comfort':
          return (
            b.metrics.comfort - a.metrics.comfort ||
            b.metrics.totalScore - a.metrics.totalScore
          );
        case 'convenience':
          return (
            b.metrics.convenience - a.metrics.convenience ||
            b.metrics.totalScore - a.metrics.totalScore
          );
        case 'reviews':
          return (
            b.metrics.reviewCount - a.metrics.reviewCount ||
            b.metrics.totalScore - a.metrics.totalScore
          );
        case 'totalScore':
        default:
          return (
            b.metrics.totalScore - a.metrics.totalScore ||
            b.metrics.reviewCount - a.metrics.reviewCount
          );
      }
    });
  }, [spots, searchQuery, activeFilter, sortBy]);

  const ratingSpot = useMemo(
    () => spots.find((s) => s.id === ratingSpotId) || null,
    [spots, ratingSpotId]
  );

  const editingSpot = useMemo(
    () => spots.find((s) => s.id === editingSpotId) || null,
    [spots, editingSpotId]
  );

  const reviewsSpot = useMemo(
    () => spots.find((s) => s.id === reviewsSpotId) || null,
    [spots, reviewsSpotId]
  );

  const campusStats = useMemo(() => {
    const uncrowdedCount = spots.filter(
      (s) => s.metrics.availableStatus === 'Uncrowded'
    ).length;
    const totalReviews = spots.reduce(
      (sum, s) => sum + (s.metrics.reviewCount || 0),
      0
    );
    return {
      totalSpots: spots.length,
      uncrowdedCount,
      totalReviews,
    };
  }, [spots]);

  function openProtectedAuth(action) {
    setPendingAction(action);
    setAuthModalState({
      open: true,
      mode: 'login',
      prompt: PROTECTED_PROMPT,
    });
  }

  // Protected Action Handlers
  function handleRequestRate(spot) {
    if (!user) {
      openProtectedAuth({ type: 'rate', spotId: spot.id });
      return;
    }
    setRatingSpotId(spot.id);
  }

  function handleRequestEdit(spot) {
    if (!user) {
      openProtectedAuth({ type: 'edit', spotId: spot.id });
      return;
    }
    setEditingSpotId(spot.id);
  }

  function handleRequestSuggest() {
    if (!user) {
      openProtectedAuth({ type: 'suggest' });
      return;
    }
    setSuggestOpen(true);
  }

  function handleRequireAuthForPhoto(spot) {
    setReviewsSpotId(null);
    openProtectedAuth({ type: 'addPhoto', spotId: spot.id });
  }

  async function handleUpdateStatus(spot, nextStatus, overrideUser = null) {
    const activeUser = overrideUser || user;
    if (!activeUser) {
      openProtectedAuth({ type: 'status', spotId: spot.id, status: nextStatus });
      return;
    }
    try {
      const { spots: updatedSpots } = await spotsService.updateSpotStatus(
        spot.id,
        nextStatus,
        activeUser
      );
      setSpots(updatedSpots);
      showToast(`Updated ${spot.name} to ${nextStatus}`);
    } catch (err) {
      showToast(err?.message || 'Could not update status.', 'error');
    }
  }

  function handleOpenAuth(mode = 'login') {
    setPendingAction(null);
    setAuthModalState({ open: true, mode, prompt: '' });
  }

  async function handleAuthSuccess(loggedInUser, mode) {
    setUser(loggedInUser);
    if (loggedInUser?.firstName) {
      setLocalFirstName(loggedInUser.firstName);
      try {
        localStorage.setItem(FIRST_NAME_STORAGE_KEY, loggedInUser.firstName);
      } catch {
        // ignore
      }
    }
    setAuthModalState({ open: false, mode: 'login', prompt: '' });
    const greetingTarget =
      loggedInUser?.firstName || `@${loggedInUser.username}`;
    showToast(
      mode === 'signup'
        ? `Welcome to SSS, ${greetingTarget}!`
        : `Welcome back, ${greetingTarget}!`
    );

    if (pendingAction) {
      const actionToResume = pendingAction;
      setPendingAction(null);
      if (actionToResume.type === 'rate') {
        setRatingSpotId(actionToResume.spotId);
      } else if (actionToResume.type === 'suggest') {
        setSuggestOpen(true);
      } else if (actionToResume.type === 'edit') {
        setEditingSpotId(actionToResume.spotId);
      } else if (actionToResume.type === 'addPhoto') {
        setAutoOpenPhotoForm(true);
        setReviewsSpotId(actionToResume.spotId);
      } else if (actionToResume.type === 'status') {
        const targetSpot = spots.find((s) => s.id === actionToResume.spotId);
        if (targetSpot) {
          await handleUpdateStatus(
            targetSpot,
            actionToResume.status,
            loggedInUser
          );
        }
      }
    }
  }

  async function handleLogout() {
    await authService.logout();
    setUser(null);
    setRatingSpotId(null);
    setEditingSpotId(null);
    setSuggestOpen(false);
    showToast('You have been logged out.');
  }

  async function handleSubmitRating(spotId, ratingPayload, photoFile) {
    const { spot, spots: updatedSpots, isUpdate } =
      await spotsService.submitRating(spotId, ratingPayload, user, photoFile);
    setSpots(updatedSpots);
    setRatingSpotId(null);
    showToast(
      isUpdate
        ? `Updated your rating for ${spot.name}!`
        : `Thanks @${user.username}! Rating saved for ${spot.name}.`
    );
  }

  async function handleDeleteReview(spotId) {
    const { spot, spots: updatedSpots } = await spotsService.deleteRating(
      spotId,
      user
    );
    setSpots(updatedSpots);
    showToast(`Deleted your review for ${spot?.name || 'this spot'}.`);
  }

  async function handleSuggestSpot(spotData, initialRating, coverPhotoFile) {
    const { spot, spots: updatedSpots } = await spotsService.suggestSpot(
      spotData,
      initialRating,
      user,
      coverPhotoFile
    );
    setSpots(updatedSpots);
    setSuggestOpen(false);
    setActiveFilter('All Spots');
    setSearchQuery('');
    showToast(`Added "${spot.name}" to the Seattle U guide!`);
  }

  async function handleSaveSpotEdit(spotId, updates, newCoverFile) {
    const { spot, spots: updatedSpots } = await spotsService.updateSpot(
      spotId,
      updates,
      user,
      newCoverFile
    );
    setSpots(updatedSpots);
    setEditingSpotId(null);
    showToast(`Updated "${spot.name}"!`);
  }

  async function handleAddSpotPhoto(spotId, file, caption) {
    const { spot, spots: updatedSpots } = await spotsService.addSpotPhoto(
      spotId,
      file,
      caption,
      user
    );
    setSpots(updatedSpots);
    showToast(`Photo added to ${spot?.name || 'gallery'}!`);
  }

  async function handleDeleteSpotPhoto(photo, spot) {
    const { spots: updatedSpots } = await spotsService.deleteSpotPhoto(
      photo,
      spot,
      user
    );
    setSpots(updatedSpots);
    showToast('Photo removed from gallery.');
  }

  async function handleSaveFirstName(e) {
    e.preventDefault();
    const cleaned = firstNameDraft.trim().slice(0, 30);
    setSavingFirstName(true);
    try {
      setLocalFirstName(cleaned);
      try {
        if (cleaned) {
          localStorage.setItem(FIRST_NAME_STORAGE_KEY, cleaned);
        } else {
          localStorage.removeItem(FIRST_NAME_STORAGE_KEY);
        }
      } catch {
        // ignore storage errors
      }

      if (user?.id) {
        await authService.updateFirstName(user.id, cleaned);
        setUser((prev) => (prev ? { ...prev, firstName: cleaned } : prev));
      }

      setEditingFirstName(false);
      if (cleaned) {
        showToast(`Nice to meet you, ${cleaned}!`);
      }
    } catch (err) {
      showToast(err?.message || 'Could not save your first name.', 'error');
    } finally {
      setSavingFirstName(false);
    }
  }

  function handleResetControls() {
    setSearchQuery('');
    setActiveFilter('All Spots');
    setSortBy('totalScore');
  }

  const activeFirstName = (user?.firstName || localFirstName || '').trim();
  const greetingName =
    activeFirstName || (user?.username ? `@${user.username}` : 'Redhawk');

  return (
    <div
      id="top"
      className="relative min-h-screen bg-[#FAFAFA] text-[#1F2937] transition-colors duration-300 dark:bg-[#141517] dark:text-[#F3F4F6]"
    >
      {/* Subtle Seattle University Crest & Ambient Glow Background */}
      <SeattleUBackground />

      {/* Sticky Navigation */}
      <Navbar
        user={user}
        isDark={isDark}
        onToggleDark={() => setIsDark((prev) => !prev)}
        onOpenBreather={() => setBreatherOpen(true)}
        onOpenSuggest={handleRequestSuggest}
        onOpenAuth={handleOpenAuth}
        onLogout={handleLogout}
      />

      <main className="relative z-10 mx-auto max-w-7xl px-4 pb-16 pt-8 sm:px-6 lg:px-8">
        {/* Supabase Configuration Banner (if .env not set yet) */}
        {!isSupabaseConfigured && (
          <div className="mb-8 rounded-2xl border border-amber-200 bg-amber-50 p-6 text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
            <div className="flex items-start gap-3">
              <Database className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
              <div>
                <h2 className="text-base font-bold">
                  Connect Your Supabase Backend to Go Live
                </h2>
                <p className="mt-1 text-sm leading-relaxed opacity-90">
                  Copy <code className="rounded bg-amber-200/60 px-1.5 py-0.5 font-semibold dark:bg-amber-500/20">.env.example</code> to{' '}
                  <code className="rounded bg-amber-200/60 px-1.5 py-0.5 font-semibold dark:bg-amber-500/20">.env</code>, add your{' '}
                  <code className="font-semibold">VITE_SUPABASE_URL</code> and{' '}
                  <code className="font-semibold">VITE_SUPABASE_ANON_KEY</code>, and paste{' '}
                  <code className="rounded bg-amber-200/60 px-1.5 py-0.5 font-semibold dark:bg-amber-500/20">supabase/schema.sql</code> into your Supabase SQL Editor. See{' '}
                  <code className="font-semibold">DEPLOY.md</code> for the 3-minute setup guide.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Welcoming Hero Section */}
        <section className="relative mb-8 overflow-hidden rounded-2xl border border-[#F1F5F9] bg-white/95 p-6 shadow-soft backdrop-blur-xs dark:border-white/[0.08] dark:bg-[#1E2024]/95 dark:shadow-soft-dark sm:p-8">
          {/* Decorative Seattle U Crest & Soft Crimson Glow inside Hero */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -top-12 h-64 w-64 rounded-full bg-[#D61F2C]/[0.07] blur-3xl dark:bg-[#FB7185]/[0.1]"
          />
          <SeattleUCrest className="pointer-events-none absolute -bottom-10 right-2 hidden h-60 w-60 rotate-6 text-[#D61F2C]/[0.07] dark:text-[#FB7185]/[0.08] md:block" />

          <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#FECDD3] bg-[#FFF1F2] px-3 py-1 text-xs font-semibold text-[#D61F2C] dark:border-[#FB7185]/30 dark:bg-[#FB7185]/15 dark:text-[#FB7185]">
                <Sparkles className="h-3.5 w-3.5" />
                Seattle University • Live Student-Powered Campus Guide
              </div>
              <h1 className="text-2xl font-extrabold tracking-tight text-[#1F2937] dark:text-[#F3F4F6] sm:text-4xl">
                {getFriendlyGreeting(greetingName)}
              </h1>

              {/* Friendly First Name Personalization Prompt / Editor */}
              <div className="mt-3">
                {editingFirstName ? (
                  <form
                    onSubmit={handleSaveFirstName}
                    className="inline-flex flex-wrap items-center gap-2 rounded-xl border border-[#FECDD3] bg-[#FFF1F2]/70 p-1.5 dark:border-[#FB7185]/30 dark:bg-[#FB7185]/10"
                  >
                    <input
                      type="text"
                      autoFocus
                      maxLength={30}
                      value={firstNameDraft}
                      onChange={(e) => setFirstNameDraft(e.target.value)}
                      placeholder="Enter your first name..."
                      aria-label="Your first name"
                      className="h-8 w-44 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-[#1F2937] placeholder:text-slate-400 focus:border-[#D61F2C] focus:outline-none dark:border-white/10 dark:bg-[#141517] dark:text-[#F3F4F6]"
                    />
                    <button
                      type="submit"
                      disabled={savingFirstName}
                      className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#D61F2C] px-3 text-xs font-semibold text-white hover:bg-[#B91C1C] disabled:opacity-50 dark:bg-[#F43F5E] dark:hover:bg-[#E11D48]"
                    >
                      <Check className="h-3.5 w-3.5" />
                      {savingFirstName ? 'Saving…' : 'Save'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingFirstName(false)}
                      className="h-8 rounded-lg px-2 text-xs font-medium text-slate-500 hover:bg-white/70 dark:text-slate-300"
                    >
                      Cancel
                    </button>
                  </form>
                ) : activeFirstName ? (
                  <button
                    type="button"
                    onClick={() => {
                      setFirstNameDraft(activeFirstName);
                      setEditingFirstName(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-white/[0.06] dark:hover:text-slate-200"
                  >
                    <Pencil className="h-3 w-3" />
                    Change first name ({activeFirstName})
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setFirstNameDraft('');
                      setEditingFirstName(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-[#FECDD3] bg-[#FFF1F2]/60 px-3 py-1.5 text-xs font-semibold text-[#D61F2C] transition-colors hover:bg-[#FFF1F2] dark:border-[#FB7185]/35 dark:bg-[#FB7185]/10 dark:text-[#FB7185] dark:hover:bg-[#FB7185]/20"
                  >
                    <Smile className="h-3.5 w-3.5" />
                    What’s your first name? Personalize your greeting
                  </button>
                )}
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base">
                Real Seattle U student ratings on a transparent{' '}
                <strong className="font-semibold text-[#1F2937] dark:text-[#F3F4F6]">
                  50-point scale
                </strong>{' '}
                — check live crowd status, photos, Wi-Fi, lighting, comfort, and
                convenience before you walk across campus.
              </p>

              {/* Friendly Quick-Jump Shortcuts */}
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveFilter('Uncrowded Now')}
                  className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/90 bg-emerald-50/80 px-3 py-1.5 text-xs font-semibold text-emerald-700 transition-all hover:bg-emerald-100/80 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25"
                >
                  <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                  See Uncrowded Spots
                </button>
                <button
                  type="button"
                  onClick={() => setActiveFilter('Silent Zone')}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-all hover:border-[#D61F2C]/40 hover:text-[#D61F2C] dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-200 dark:hover:border-[#FB7185]/40 dark:hover:text-[#FB7185]"
                >
                  <VolumeX className="h-3.5 w-3.5" />
                  Quiet Silent Zones
                </button>
                <button
                  type="button"
                  onClick={() => setBreatherOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#FECDD3] bg-[#FFF1F2]/90 px-3 py-1.5 text-xs font-semibold text-[#D61F2C] transition-all hover:bg-[#FFE4E6] dark:border-[#FB7185]/30 dark:bg-[#FB7185]/10 dark:text-[#FB7185] dark:hover:bg-[#FB7185]/20"
                >
                  <Wind className="h-3.5 w-3.5" />
                  Need a 1-Min Breather?
                </button>
              </div>
            </div>

            {/* Compact Campus Pulse Stats */}
            <div className="grid grid-cols-3 gap-2.5 sm:gap-3 lg:shrink-0">
              <div className="rounded-xl border border-[#F1F5F9] bg-[#FAFAFA]/90 px-3.5 py-2.5 text-center backdrop-blur-xs dark:border-white/[0.06] dark:bg-white/[0.04]">
                <p className="text-xl font-extrabold text-[#1F2937] dark:text-[#F3F4F6]">
                  {campusStats.totalSpots}
                </p>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Study Spots
                </p>
              </div>
              <div className="rounded-xl border border-emerald-100 bg-emerald-50/85 px-3.5 py-2.5 text-center backdrop-blur-xs dark:border-emerald-500/25 dark:bg-emerald-500/15">
                <p className="flex items-center justify-center gap-1.5 text-xl font-extrabold text-emerald-700 dark:text-emerald-300">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                  {campusStats.uncrowdedCount}
                </p>
                <p className="text-[11px] font-medium text-emerald-700/80 dark:text-emerald-300/80">
                  Uncrowded
                </p>
              </div>
              <div className="rounded-xl border border-[#FECDD3]/60 bg-[#FFF1F2]/85 px-3.5 py-2.5 text-center backdrop-blur-xs dark:border-[#FB7185]/25 dark:bg-[#FB7185]/15">
                <p className="text-xl font-extrabold text-[#D61F2C] dark:text-[#FB7185]">
                  {campusStats.totalReviews}
                </p>
                <p className="text-[11px] font-medium text-[#D61F2C]/80 dark:text-[#FB7185]/80">
                  Reviews
                </p>
              </div>
            </div>
          </div>

          {/* Search Bar + Sort Control */}
          <div className="relative z-10 mt-6 flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by spot name, building, or floor (e.g., Casey, Lemieux, 6th Floor)..."
                aria-label="Search study spaces"
                className="h-11 w-full rounded-xl border border-slate-200 bg-[#FAFAFA] pl-10 pr-10 text-sm text-[#1F2937] placeholder:text-slate-400 transition-colors focus:border-[#D61F2C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#D61F2C]/20 dark:border-white/10 dark:bg-[#141517] dark:text-[#F3F4F6] dark:placeholder:text-slate-500 dark:focus:border-[#FB7185] dark:focus:bg-[#141517]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-200/60 hover:text-slate-600 dark:hover:bg-white/10 dark:hover:text-slate-200"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="relative sm:w-64">
              <SlidersHorizontal className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort study spaces"
                className="h-11 w-full cursor-pointer appearance-none rounded-xl border border-slate-200 bg-[#FAFAFA] pl-10 pr-8 text-sm font-medium text-[#1F2937] transition-colors focus:border-[#D61F2C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#D61F2C]/20 dark:border-white/10 dark:bg-[#141517] dark:text-[#F3F4F6] dark:focus:border-[#FB7185]"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">
                ▾
              </span>
            </div>
          </div>

          {/* Filter Pills */}
          <div
            className="mt-4 flex flex-wrap items-center gap-2"
            role="group"
            aria-label="Filter study spaces"
          >
            {FILTER_OPTIONS.map((filter) => {
              const active = activeFilter === filter;
              return (
                <button
                  key={filter}
                  type="button"
                  onClick={() => setActiveFilter(filter)}
                  aria-pressed={active}
                  className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D61F2C] sm:text-sm ${
                    active
                      ? 'bg-[#D61F2C] text-white shadow-sm dark:bg-[#F43F5E] dark:text-white'
                      : 'border border-slate-200/80 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 dark:border-white/10 dark:bg-[#141517] dark:text-slate-300 dark:hover:bg-white/[0.06]'
                  }`}
                >
                  {filter}
                </button>
              );
            })}
          </div>
        </section>

        {loadError && (
          <div className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <span>{loadError}</span>
            </div>
            <button
              type="button"
              onClick={loadSpots}
              className="rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
            >
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-96 animate-pulse rounded-2xl border border-[#F1F5F9] bg-white p-6 dark:border-white/[0.06] dark:bg-[#1E2024]"
              />
            ))}
          </div>
        ) : (
          <>
            {/* Live Top 3 Ranked Podium */}
            <Leaderboard
              topSpots={topThreeSpots}
              onRateSpot={handleRequestRate}
              onViewReviews={(spot) => {
                setAutoOpenPhotoForm(false);
                setReviewsSpotId(spot.id);
              }}
            />

            {/* Study Spaces Directory */}
            <section aria-labelledby="directory-heading">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2
                    id="directory-heading"
                    className="text-lg font-bold tracking-tight text-[#1F2937] dark:text-[#F3F4F6] sm:text-xl"
                  >
                    Campus Study Spaces
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
                    Showing{' '}
                    <strong className="font-semibold text-[#1F2937] dark:text-[#F3F4F6]">
                      {filteredSpots.length}
                    </strong>{' '}
                    of {spots.length} spaces
                    {activeFilter !== 'All Spots' && (
                      <span>
                        {' '}
                        • Filtered by <strong>{activeFilter}</strong>
                      </span>
                    )}
                  </p>
                </div>

                {(searchQuery || activeFilter !== 'All Spots') && (
                  <button
                    type="button"
                    onClick={handleResetControls}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 dark:border-white/10 dark:bg-[#1E2024] dark:text-slate-300 dark:hover:bg-white/[0.06]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset Filters
                  </button>
                )}
              </div>

              {filteredSpots.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center dark:border-white/15 dark:bg-[#1E2024]">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF1F2] text-[#D61F2C] dark:bg-[#FB7185]/15 dark:text-[#FB7185]">
                    <MapPin className="h-6 w-6" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-[#1F2937] dark:text-[#F3F4F6]">
                    No study spaces match your filter
                  </h3>
                  <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">
                    Try clearing your search or switching filters—or suggest a
                    hidden Seattle U gem yourself!
                  </p>
                  <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={handleResetControls}
                      className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/[0.06]"
                    >
                      Show All Spots
                    </button>
                    <button
                      type="button"
                      onClick={handleRequestSuggest}
                      className="rounded-xl bg-[#D61F2C] px-4 py-2 text-sm font-semibold text-white hover:bg-[#B91C1C] dark:bg-[#F43F5E] dark:hover:bg-[#E11D48]"
                    >
                      + Suggest a Spot
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                  {filteredSpots.map((spot) => (
                    <SpotCard
                      key={spot.id}
                      spot={spot}
                      currentUser={user}
                      onViewReviews={(selected) => {
                        setAutoOpenPhotoForm(false);
                        setReviewsSpotId(selected.id);
                      }}
                      onRateSpot={handleRequestRate}
                      onEditSpot={handleRequestEdit}
                      onUpdateStatus={handleUpdateStatus}
                    />
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        {/* Calm Scoring Legend Footer */}
        <footer className="mt-14 rounded-2xl border border-[#F1F5F9] bg-white px-6 py-5 shadow-soft dark:border-white/[0.07] dark:bg-[#1E2024]">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div>
              <p className="text-sm font-bold text-[#1F2937] dark:text-[#F3F4F6]">
                Self Study Spaces (SSS) • 50-Point Rating Scale
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Convenience (10) + Light (10) + Wi-Fi (10) + Available Status
                (Uncrowded 10 / Moderate 6 / Crowded 2) + Comfort (10)
              </p>
            </div>

            <div className="flex flex-wrap gap-2 text-[11px] font-semibold">
              <span className="rounded-full border border-[#FECDD3] bg-[#FFF1F2] px-2.5 py-1 text-[#D61F2C] dark:border-[#FB7185]/30 dark:bg-[#FB7185]/15 dark:text-[#FB7185]">
                40–50 Highly Recommended!
              </span>
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
                30–39 Recommended
              </span>
              <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300">
                20–29 Decent Backup
              </span>
              <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-1 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                0–19 Skip if Possible
              </span>
            </div>
          </div>
        </footer>
      </main>

      {/* Modals */}
      <AuthModal
        isOpen={authModalState.open}
        initialMode={authModalState.mode}
        initialFirstName={localFirstName}
        promptMessage={authModalState.prompt}
        onClose={() => {
          setAuthModalState({ open: false, mode: 'login', prompt: '' });
          setPendingAction(null);
        }}
        onSuccess={handleAuthSuccess}
      />

      <RateSpotModal
        spot={ratingSpot}
        currentUser={user}
        onClose={() => setRatingSpotId(null)}
        onSubmitRating={handleSubmitRating}
        onDeleteReview={handleDeleteReview}
      />

      <SuggestSpotModal
        isOpen={suggestOpen}
        currentUser={user}
        existingSpots={spots}
        onClose={() => setSuggestOpen(false)}
        onSubmitSpot={handleSuggestSpot}
        onOpenExistingSpot={(spot) => {
          setSuggestOpen(false);
          setAutoOpenPhotoForm(false);
          setReviewsSpotId(spot.id);
        }}
        onRateExistingSpot={(spot) => {
          setSuggestOpen(false);
          setRatingSpotId(spot.id);
        }}
      />

      <EditSpotModal
        spot={editingSpot}
        currentUser={user}
        onClose={() => setEditingSpotId(null)}
        onSaveSpot={handleSaveSpotEdit}
      />

      <ReviewsModal
        spot={reviewsSpot}
        currentUser={user}
        autoOpenPhotoForm={autoOpenPhotoForm}
        onClose={() => {
          setReviewsSpotId(null);
          setAutoOpenPhotoForm(false);
        }}
        onRateSpot={handleRequestRate}
        onEditSpot={handleRequestEdit}
        onUpdateStatus={handleUpdateStatus}
        onDeleteReview={handleDeleteReview}
        onAddPhoto={handleAddSpotPhoto}
        onDeletePhoto={handleDeleteSpotPhoto}
        onRequireAuthForPhoto={handleRequireAuthForPhoto}
      />

      <BreatherModal
        isOpen={breatherOpen}
        onClose={() => setBreatherOpen(false)}
      />

      {/* Subtle Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`animate-toast fixed bottom-5 right-5 z-50 flex max-w-sm items-center gap-2.5 rounded-2xl border px-4 py-3 text-sm font-medium shadow-soft-lg ${
            toast.tone === 'error'
              ? 'border-rose-200 bg-rose-600 text-white'
              : 'border-[#F1F5F9] bg-[#1F2937] text-white dark:border-white/10 dark:bg-[#F3F4F6] dark:text-[#141517]'
          }`}
        >
          {toast.tone === 'error' ? (
            <AlertTriangle className="h-4 w-4 shrink-0" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400 dark:text-emerald-600" />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
