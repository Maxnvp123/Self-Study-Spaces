import React, { useState, useRef, useEffect } from 'react';
import {
  Wind,
  Moon,
  Sun,
  Plus,
  LogIn,
  LogOut,
  ChevronDown,
  User,
} from 'lucide-react';

export default function Navbar({
  user,
  isDark,
  onToggleDark,
  onOpenBreather,
  onOpenSuggest,
  onOpenAuth,
  onLogout,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    }
    if (menuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [menuOpen]);

  const avatarInitial = user?.username
    ? user.username.charAt(0).toUpperCase()
    : 'S';

  return (
    <header className="sticky top-0 z-40 border-b border-[#F1F5F9] bg-white/90 backdrop-blur-md transition-colors duration-300 dark:border-white/[0.08] dark:bg-[#141517]/90">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Brand Identity */}
        <a
          href="#top"
          className="group flex min-w-0 items-center gap-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D61F2C] focus-visible:ring-offset-2 rounded-xl dark:focus-visible:ring-[#FB7185] dark:focus-visible:ring-offset-[#141517]"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#D61F2C] text-sm font-extrabold tracking-tight text-white shadow-sm transition-transform duration-200 group-hover:scale-105 dark:bg-[#F43F5E]">
            SSS
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="truncate text-base font-bold tracking-tight text-[#1F2937] dark:text-[#F3F4F6] sm:text-lg">
                Self Study Spaces{' '}
                <span className="hidden text-[#D61F2C] dark:text-[#FB7185] sm:inline">
                  (SSS)
                </span>
              </span>
            </div>
            <p className="truncate text-xs font-medium text-slate-500 dark:text-slate-400">
              Seattle University Campus Guide
            </p>
          </div>
        </a>

        {/* Right Action Controls */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          {/* 1-Min Breather */}
          <button
            type="button"
            onClick={onOpenBreather}
            title="Take a 1-minute guided box-breathing break"
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#FECDD3]/80 bg-[#FFF1F2] px-3 text-sm font-semibold text-[#D61F2C] transition-all duration-200 hover:bg-[#FFE4E6] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D61F2C] dark:border-[#FB7185]/25 dark:bg-[#FB7185]/10 dark:text-[#FB7185] dark:hover:bg-[#FB7185]/20 sm:px-3.5"
          >
            <Wind className="h-4 w-4 shrink-0" />
            <span className="hidden md:inline">1-Min Breather</span>
          </button>

          {/* Evening Mode Toggle */}
          <button
            type="button"
            onClick={onToggleDark}
            aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Evening Mode'}
            title={isDark ? 'Switch to Light Mode' : 'Switch to Evening Mode'}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white px-3 text-sm font-medium text-slate-700 transition-all duration-200 hover:border-slate-300 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D61F2C] dark:border-white/10 dark:bg-[#1E2024] dark:text-slate-200 dark:hover:bg-white/[0.07]"
          >
            {isDark ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4 text-slate-600" />
            )}
            <span className="hidden xl:inline">
              {isDark ? 'Day Mode' : 'Evening Mode'}
            </span>
          </button>

          {/* + Suggest Spot */}
          <button
            type="button"
            onClick={onOpenSuggest}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#D61F2C] px-3.5 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:bg-[#B91C1C] active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D61F2C] focus-visible:ring-offset-2 dark:bg-[#F43F5E] dark:hover:bg-[#E11D48] dark:focus-visible:ring-[#FB7185] dark:focus-visible:ring-offset-[#141517] sm:px-4"
          >
            <Plus className="h-4 w-4 shrink-0" />
            <span className="hidden sm:inline">Suggest Spot</span>
          </button>

          {/* Auth Control */}
          {user ? (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200/90 bg-white pl-1.5 pr-2.5 text-sm font-semibold text-[#1F2937] transition-all duration-200 hover:border-slate-300 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D61F2C] dark:border-white/10 dark:bg-[#1E2024] dark:text-[#F3F4F6] dark:hover:bg-white/[0.07]"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#FFF1F2] text-xs font-bold text-[#D61F2C] dark:bg-[#FB7185]/20 dark:text-[#FB7185]">
                  {avatarInitial}
                </span>
                <span className="hidden max-w-[120px] truncate sm:inline">
                  @{user.username}
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-slate-400 transition-transform duration-200 ${
                    menuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-56 origin-top-right rounded-2xl border border-[#F1F5F9] bg-white p-2 shadow-soft-lg dark:border-white/10 dark:bg-[#1E2024] dark:shadow-soft-dark"
                >
                  <div className="flex items-center gap-2.5 rounded-xl bg-slate-50/90 px-3 py-2.5 dark:bg-white/[0.04]">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#D61F2C] text-xs font-bold text-white dark:bg-[#F43F5E]">
                      {avatarInitial}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-slate-500 dark:text-slate-400">
                        Signed in as
                      </p>
                      <p className="truncate text-sm font-bold text-[#1F2937] dark:text-[#F3F4F6]">
                        @{user.username}
                      </p>
                    </div>
                  </div>
                  <div className="my-1.5 h-px bg-slate-100 dark:bg-white/10" />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onLogout();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-rose-600 transition-colors hover:bg-rose-50 dark:text-[#FB7185] dark:hover:bg-[#FB7185]/10"
                  >
                    <LogOut className="h-4 w-4" />
                    Log Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3.5 text-sm font-semibold text-[#1F2937] transition-all duration-200 hover:border-[#D61F2C]/40 hover:bg-[#FFF1F2]/60 hover:text-[#D61F2C] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D61F2C] dark:border-white/10 dark:bg-[#1E2024] dark:text-[#F3F4F6] dark:hover:border-[#FB7185]/40 dark:hover:bg-[#FB7185]/10 dark:hover:text-[#FB7185]"
            >
              <LogIn className="h-4 w-4 sm:hidden" />
              <User className="hidden h-4 w-4 sm:inline" />
              <span className="hidden sm:inline">Log In / Sign Up</span>
              <span className="sm:hidden">Log In</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
