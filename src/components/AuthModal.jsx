import React, { useState, useEffect } from 'react';
import {
  X,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import {
  authService,
  normalizeUsername,
  validatePassword,
  validateUsername,
} from '../services/authService';

export default function AuthModal({
  isOpen,
  initialMode = 'login',
  initialFirstName = '',
  promptMessage = '',
  onClose,
  onSuccess,
}) {
  const [mode, setMode] = useState(initialMode);
  const [firstName, setFirstName] = useState(initialFirstName);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [usernameStatus, setUsernameStatus] = useState(null); // null | 'checking' | 'available' | 'taken' | 'invalid'
  const [usernameHint, setUsernameHint] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setFirstName(initialFirstName || '');
      setUsername('');
      setPassword('');
      setConfirmPassword('');
      setShowPassword(false);
      setShowConfirmPassword(false);
      setUsernameStatus(null);
      setUsernameHint('');
      setFormError('');
      setSubmitting(false);
    }
  }, [isOpen, initialMode, initialFirstName]);

  useEffect(() => {
    if (!isOpen) return undefined;
    function handleKeyDown(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Live username validation & case-insensitive uniqueness check during Sign Up
  useEffect(() => {
    if (mode !== 'signup') {
      setUsernameStatus(null);
      setUsernameHint('');
      return undefined;
    }

    const trimmed = username.trim();
    if (!trimmed) {
      setUsernameStatus(null);
      setUsernameHint('');
      return undefined;
    }

    const validationErr = validateUsername(trimmed);
    if (validationErr) {
      setUsernameStatus('invalid');
      setUsernameHint(validationErr);
      return undefined;
    }

    let cancelled = false;
    const normalized = normalizeUsername(trimmed);
    setUsernameStatus('checking');
    const timer = setTimeout(async () => {
      const available = await authService.isUsernameAvailable(normalized);
      if (cancelled) return;
      if (available) {
        setUsernameStatus('available');
        setUsernameHint(`@${normalized} is available!`);
      } else {
        setUsernameStatus('taken');
        setUsernameHint('Username already taken');
      }
    }, 220);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [username, mode]);

  if (!isOpen) return null;

  function switchMode(nextMode) {
    setMode(nextMode);
    setFormError('');
    setConfirmPassword('');
    setUsernameStatus(null);
    setUsernameHint('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError('');

    if (mode === 'signup') {
      const uErr = validateUsername(username);
      if (uErr) {
        setFormError(uErr);
        return;
      }
      const pErr = validatePassword(password);
      if (pErr) {
        setFormError(pErr);
        return;
      }
      if (password !== confirmPassword) {
        setFormError('Passwords do not match.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const user =
        mode === 'signup'
          ? await authService.signUp({ username, password, firstName })
          : await authService.login({ username, password });
      onSuccess(user, mode);
    } catch (err) {
      setFormError(err?.message || 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  const passwordTooShort =
    mode === 'signup' && password.length > 0 && password.length < 6;
  const confirmMismatch =
    mode === 'signup' &&
    confirmPassword.length > 0 &&
    password !== confirmPassword;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-[#F1F5F9] bg-white shadow-soft-lg dark:border-white/10 dark:bg-[#1E2024] dark:shadow-soft-dark">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#F1F5F9] px-6 py-5 dark:border-white/[0.08]">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D61F2C] text-xs font-extrabold text-white dark:bg-[#F43F5E]">
              SSS
            </div>
            <div>
              <h2
                id="auth-modal-title"
                className="text-lg font-bold tracking-tight text-[#1F2937] dark:text-[#F3F4F6]"
              >
                {mode === 'login'
                  ? 'Welcome Back, Redhawk'
                  : 'Create Your SSS Handle'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Username &amp; password only — no email required
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close authentication modal"
            className="rounded-xl p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/[0.08] dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-6 py-5">
          {/* Protected Action Prompt */}
          {promptMessage && (
            <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-[#FECDD3] bg-[#FFF1F2] px-3.5 py-3 text-xs font-medium text-[#9F1239] dark:border-[#FB7185]/30 dark:bg-[#FB7185]/10 dark:text-[#FDA4AF]">
              <UserCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#D61F2C] dark:text-[#FB7185]" />
              <span>{promptMessage}</span>
            </div>
          )}

          {/* Tab Switcher */}
          <div
            role="tablist"
            className="mb-5 grid grid-cols-2 rounded-xl bg-slate-100 p-1 dark:bg-white/[0.06]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => switchMode('login')}
              className={`rounded-lg py-2 text-sm font-semibold transition-all ${
                mode === 'login'
                  ? 'bg-white text-[#1F2937] shadow-xs dark:bg-[#141517] dark:text-[#F3F4F6]'
                  : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              Log In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              onClick={() => switchMode('signup')}
              className={`rounded-lg py-2 text-sm font-semibold transition-all ${
                mode === 'signup'
                  ? 'bg-white text-[#1F2937] shadow-xs dark:bg-[#141517] dark:text-[#F3F4F6]'
                  : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {/* First Name Field (Sign Up Only — Optional for Personalized Greeting) */}
            {mode === 'signup' && (
              <div>
                <label
                  htmlFor="auth-first-name"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  First Name{' '}
                  <span className="font-normal text-slate-400">
                    (for personalized greeting)
                  </span>
                </label>
                <input
                  id="auth-first-name"
                  type="text"
                  autoComplete="given-name"
                  maxLength={30}
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="e.g. Alex"
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-[#1F2937] placeholder:text-slate-400 transition-colors focus:border-[#D61F2C] focus:outline-none focus:ring-2 focus:ring-[#D61F2C]/20 dark:border-white/10 dark:bg-[#141517] dark:text-[#F3F4F6] dark:placeholder:text-slate-500 dark:focus:border-[#FB7185] dark:focus:ring-[#FB7185]/20"
                />
              </div>
            )}

            {/* Username Field */}
            <div>
              <label
                htmlFor="auth-username"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Username
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm font-semibold text-slate-400">
                  @
                </span>
                <input
                  id="auth-username"
                  type="text"
                  autoComplete="username"
                  autoFocus
                  maxLength={20}
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    setFormError('');
                  }}
                  placeholder={
                    mode === 'signup' ? 'e.g. casey_scholar' : 'Enter username'
                  }
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-8 pr-4 text-sm text-[#1F2937] placeholder:text-slate-400 transition-colors focus:border-[#D61F2C] focus:outline-none focus:ring-2 focus:ring-[#D61F2C]/20 dark:border-white/10 dark:bg-[#141517] dark:text-[#F3F4F6] dark:placeholder:text-slate-500 dark:focus:border-[#FB7185] dark:focus:ring-[#FB7185]/20"
                />
              </div>

              {mode === 'signup' && (
                <div className="mt-1.5 min-h-[18px]">
                  {usernameStatus === 'available' && (
                    <p className="flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {usernameHint}
                    </p>
                  )}
                  {(usernameStatus === 'invalid' ||
                    usernameStatus === 'taken') && (
                    <p className="flex items-center gap-1 text-xs font-medium text-rose-600 dark:text-[#FB7185]">
                      <AlertCircle className="h-3.5 w-3.5" />
                      {usernameHint}
                    </p>
                  )}
                  {!usernameStatus && (
                    <p className="text-[11px] text-slate-400 dark:text-slate-500">
                      3–20 characters: letters, numbers, and underscores only.
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Password Field */}
            <div>
              <label
                htmlFor="auth-password"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={
                    mode === 'signup' ? 'new-password' : 'current-password'
                  }
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setFormError('');
                  }}
                  placeholder={
                    mode === 'signup'
                      ? 'At least 6 characters'
                      : 'Enter your password'
                  }
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-3.5 pr-11 text-sm text-[#1F2937] placeholder:text-slate-400 transition-colors focus:border-[#D61F2C] focus:outline-none focus:ring-2 focus:ring-[#D61F2C]/20 dark:border-white/10 dark:bg-[#141517] dark:text-[#F3F4F6] dark:placeholder:text-slate-500 dark:focus:border-[#FB7185] dark:focus:ring-[#FB7185]/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-1.5 flex items-center rounded-lg px-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {passwordTooShort && (
                <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-rose-600 dark:text-[#FB7185]">
                  <AlertCircle className="h-3.5 w-3.5" />
                  Password must be at least 6 characters.
                </p>
              )}
            </div>

            {/* Confirm Password Field (Sign Up Only) */}
            {mode === 'signup' && (
              <div>
                <label
                  htmlFor="auth-confirm-password"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Confirm Password
                </label>
                <div className="relative">
                  <input
                    id="auth-confirm-password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      setFormError('');
                    }}
                    placeholder="Re-enter your password"
                    className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-3.5 pr-11 text-sm text-[#1F2937] placeholder:text-slate-400 transition-colors focus:border-[#D61F2C] focus:outline-none focus:ring-2 focus:ring-[#D61F2C]/20 dark:border-white/10 dark:bg-[#141517] dark:text-[#F3F4F6] dark:placeholder:text-slate-500 dark:focus:border-[#FB7185] dark:focus:ring-[#FB7185]/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={
                      showConfirmPassword
                        ? 'Hide confirm password'
                        : 'Show confirm password'
                    }
                    className="absolute inset-y-0 right-1.5 flex items-center rounded-lg px-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {confirmMismatch && (
                  <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-rose-600 dark:text-[#FB7185]">
                    <AlertCircle className="h-3.5 w-3.5" />
                    Passwords do not match.
                  </p>
                )}
              </div>
            )}

            {/* Form-level Error */}
            {formError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            {/* Submit CTA */}
            <button
              type="submit"
              disabled={
                submitting ||
                (mode === 'signup' &&
                  (usernameStatus === 'invalid' || usernameStatus === 'taken'))
              }
              className="h-11 w-full rounded-xl bg-[#D61F2C] text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:bg-[#B91C1C] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 dark:bg-[#F43F5E] dark:hover:bg-[#E11D48]"
            >
              {submitting
                ? mode === 'login'
                  ? 'Logging in…'
                  : 'Creating account…'
                : mode === 'login'
                  ? 'Log In'
                  : 'Create Account'}
            </button>
          </form>

          {/* Privacy-first username-only note */}
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-slate-200/80 bg-[#FAFAFA] px-3.5 py-2.5 text-xs text-slate-500 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-400">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#D61F2C] dark:text-[#FB7185]" />
            <span>
              No email or phone needed. Pick any campus handle to rate, check in,
              edit spots, and upload photos.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
