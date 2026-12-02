import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { WallpaperTheme } from '../types';
import {
  Clapperboard,
  Plus,
  LogOut,
  User,
  ChevronDown,
  BarChart2,
  Award,
  Palette,
  PlusSquare,
  Check,
  SlidersHorizontal,
  KeyRound,
  ArrowDownUp,
  Globe,
} from 'lucide-react';

interface HeaderNavProps {
  activeView: string;
  setActiveView: (view: string) => void;
  onOpenLogModal: () => void;
  onOpenAddMediaModal: () => void;
  onOpenAuthModal: () => void;
  onOpenTmdbKeyModal: () => void;
  onOpenImportExport: () => void;
  hasTmdbKey: boolean;
  setSearchQuery: (q: string) => void;
  onClearViewingUser?: () => void;
}

const NAV_ITEMS = [
  { id: 'explore', labelKey: 'nav.explore' },
  { id: 'movies', labelKey: 'nav.movies' },
  { id: 'series', labelKey: 'nav.series' },
  { id: 'books', labelKey: 'nav.books' },
  { id: 'diary', labelKey: 'nav.diary' },
  { id: 'lists', labelKey: 'nav.lists' },
  { id: 'users', labelKey: 'nav.members' },
] as const;

const THEME_OPTIONS: { id: WallpaperTheme; label: string; swatch: string }[] = [
  { id: 'matrix-green', label: 'Emerald', swatch: '#10b981' },
  { id: 'cyber-cyan', label: 'Arctic', swatch: '#38bdf8' },
  { id: 'amber-crt', label: 'Amber', swatch: '#f59e0b' },
  { id: 'monochrome-stark', label: 'Silver', swatch: '#e4e4e7' },
];

export const HeaderNav: React.FC<HeaderNavProps> = ({
  activeView,
  setActiveView,
  onOpenLogModal,
  onOpenAddMediaModal,
  onOpenAuthModal,
  onOpenTmdbKeyModal,
  onOpenImportExport,
  hasTmdbKey,
  setSearchQuery,
  onClearViewingUser,
}) => {
  const { user, activeTheme, setTheme, logout } = useAuth();
  const { lang, setLang, t } = useLanguage();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const handleNav = (view: string) => {
    setSearchQuery('');
    if (view !== 'profile') onClearViewingUser?.();
    setActiveView(view);
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-[var(--bg-canvas)]/92 backdrop-blur-md border-b border-[var(--border-subtle)] select-none">
      {/* Primary Single-Row Top Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNav('explore')}
          className="flex items-center gap-2 text-slate-100 font-bold text-base tracking-tight whitespace-nowrap shrink-0 cursor-pointer hover:opacity-90 transition-opacity"
        >
          <Clapperboard size={18} className="cb-accent-text shrink-0" />
          <span>Cramptebox</span>
        </button>

        {/* Zone 2: Primary Desktop Navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-1 text-[13px] font-medium"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`relative px-3 py-1.5 rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 ${
                  isActive
                    ? 'text-[var(--accent)] bg-[var(--accent-soft)] font-semibold'
                    : 'text-slate-300 hover:text-slate-100 hover:bg-white/[0.04]'
                }`}
              >
                {t(item.labelKey)}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Language Switcher, Primary CTA & Account Menu */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Compact EN / FR Switcher */}
          <div
            role="group"
            aria-label="Language"
            className="inline-flex items-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5 text-[11px] font-mono font-semibold"
          >
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`px-1.5 py-1 rounded transition-colors cursor-pointer ${
                lang === 'en'
                  ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
              title="English"
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLang('fr')}
              className={`px-1.5 py-1 rounded transition-colors cursor-pointer ${
                lang === 'fr'
                  ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
              title="Français"
            >
              FR
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenLogModal}
            className="btn-term btn-term-primary text-xs py-2 px-3 whitespace-nowrap shrink-0"
          >
            <Plus size={14} />
            <span className="hidden sm:inline">{t('nav.logEntry')}</span>
          </button>

          <div className="relative" ref={menuRef}>
            {user ? (
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-expanded={menuOpen}
                className={`relative px-2.5 py-1.5 rounded-md border text-xs font-medium flex items-center gap-2 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                  activeView === 'profile' || menuOpen
                    ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-slate-200 hover:border-[var(--border-strong)]'
                }`}
              >
                <img
                  src={user.avatar}
                  alt={user.username}
                  referrerPolicy="no-referrer"
                  className="w-5 h-5 rounded-full object-cover border border-white/15 shrink-0"
                />
                <span className="max-w-[90px] truncate hidden sm:inline">@{user.username}</span>
                {!hasTmdbKey && (
                  <span
                    className="w-2 h-2 rounded-full bg-amber-400 shrink-0"
                    title={lang === 'fr' ? 'Clé API TMDB manquante' : 'TMDB API key not set'}
                  />
                )}
                <ChevronDown
                  size={13}
                  className={`transition-transform duration-150 ${menuOpen ? 'rotate-180' : ''}`}
                />
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onOpenAuthModal}
                  className="btn-term text-xs py-2 px-3 whitespace-nowrap shrink-0"
                >
                  {t('nav.signIn')}
                </button>
                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  aria-label="Workspace menu and settings"
                  title="Preferences & Tools"
                  className="relative p-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-slate-300 hover:text-slate-100 hover:border-[var(--border-strong)] transition-colors cursor-pointer"
                >
                  <SlidersHorizontal size={14} />
                  {!hasTmdbKey && (
                    <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-amber-400" />
                  )}
                </button>
              </div>
            )}

            {/* Account & Workspace Dropdown */}
            {menuOpen && (
              <div className="absolute right-0 mt-2 w-64 cb-panel-elevated shadow-2xl z-50 py-1.5 text-xs">
                {user && (
                  <div className="px-3 py-2 border-b border-[var(--border-subtle)]">
                    <div className="font-semibold text-slate-100 truncate">@{user.username}</div>
                    {user.email && (
                      <div className="text-[11px] text-slate-400 truncate">{user.email}</div>
                    )}
                  </div>
                )}

                <div className="py-1">
                  {user && (
                    <button
                      type="button"
                      onClick={() => {
                        onClearViewingUser?.();
                        handleNav('profile');
                        setMenuOpen(false);
                      }}
                      className="w-full text-left px-3 py-2 hover:bg-white/[0.05] text-slate-200 flex items-center gap-2.5 cursor-pointer"
                    >
                      <User size={14} className="cb-accent-text" />
                      <span>{t('nav.myProfile')}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      handleNav('stats');
                      setMenuOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-white/[0.05] text-slate-200 flex items-center gap-2.5 cursor-pointer"
                  >
                    <BarChart2 size={14} className="cb-accent-text" />
                    <span>{t('nav.stats')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      handleNav('achievements');
                      setMenuOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-white/[0.05] text-slate-200 flex items-center gap-2.5 cursor-pointer"
                  >
                    <Award size={14} className="text-amber-400" />
                    <span>{t('nav.achievements')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onOpenAddMediaModal();
                      setMenuOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-white/[0.05] text-slate-200 flex items-center gap-2.5 cursor-pointer"
                  >
                    <PlusSquare size={14} className="text-slate-400" />
                    <span>{t('nav.addTitle')}</span>
                  </button>
                </div>

                {/* Tools: Import/Export & TMDB Key */}
                <div className="py-1 border-t border-[var(--border-subtle)]">
                  <button
                    type="button"
                    onClick={() => {
                      onOpenImportExport();
                      setMenuOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-white/[0.05] text-slate-200 flex items-center gap-2.5 cursor-pointer"
                  >
                    <ArrowDownUp size={14} className="cb-accent-text" />
                    <span>{t('nav.importExport')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onOpenTmdbKeyModal();
                      setMenuOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-white/[0.05] text-slate-200 flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      <KeyRound size={14} className={hasTmdbKey ? 'text-emerald-400' : 'text-amber-400'} />
                      <span>{t('nav.tmdbKey')}</span>
                    </span>
                    <span
                      className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                        hasTmdbKey
                          ? 'bg-emerald-500/15 text-emerald-400'
                          : 'bg-amber-500/15 text-amber-400'
                      }`}
                    >
                      {hasTmdbKey ? 'OK' : lang === 'fr' ? 'Manquante' : 'Required'}
                    </span>
                  </button>
                </div>

                {/* Theme Switcher */}
                <div className="px-3 py-2 border-t border-[var(--border-subtle)] space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-medium text-slate-400">
                    <span className="flex items-center gap-1.5">
                      <Palette size={12} />
                      <span>{t('nav.accentTheme')}</span>
                    </span>
                    <span className="flex items-center gap-1 font-mono text-[10px] text-slate-500">
                      <Globe size={11} />
                      {lang.toUpperCase()}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {THEME_OPTIONS.map((themeOpt) => {
                      const selected = activeTheme === themeOpt.id;
                      return (
                        <button
                          key={themeOpt.id}
                          type="button"
                          onClick={() => setTheme(themeOpt.id)}
                          className={`px-2 py-1.5 rounded border text-[11px] font-medium flex items-center justify-between gap-1.5 cursor-pointer transition-colors ${
                            selected
                              ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-slate-300 hover:border-[var(--border-strong)]'
                          }`}
                        >
                          <span className="flex items-center gap-1.5 truncate">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: themeOpt.swatch }}
                            />
                            {themeOpt.label}
                          </span>
                          {selected && <Check size={11} className="shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {user && (
                  <div className="pt-1 mt-1 border-t border-[var(--border-subtle)]">
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        logout();
                        handleNav('explore');
                      }}
                      className="w-full text-left px-3 py-2 hover:bg-rose-500/10 text-rose-400 flex items-center gap-2.5 cursor-pointer font-medium"
                    >
                      <LogOut size={14} />
                      <span>{t('nav.signOut')}</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Compact Mobile Navigation Row */}
      <nav
        aria-label="Mobile navigation"
        className="flex md:hidden items-center gap-1 px-4 pb-2 overflow-x-auto text-xs font-medium border-t border-[var(--border-subtle)] pt-1.5"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              className={`px-2.5 py-1 rounded whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                isActive
                  ? 'text-[var(--accent)] bg-[var(--accent-soft)] font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {t(item.labelKey)}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
