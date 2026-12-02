import React, { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';
import {
  Search,
  X,
  History,
  SlidersHorizontal,
  RotateCcw,
  ArrowUpDown,
} from 'lucide-react';

export interface SearchFilterState {
  query: string;
  selectedGenre: string;
  minRating: number;
  releaseEra: string;
  sortBy: string;
}

interface SearchBarAndFiltersProps {
  filters: SearchFilterState;
  onFilterChange: (updated: Partial<SearchFilterState>) => void;
  onResetFilters: () => void;
  totalResultsCount?: number;
  isSearching?: boolean;
  placeholder?: string;
}

const RECENT_SEARCHES_KEY = 'mediabox_recent_searches_history';

const POPULAR_GENRES = [
  'Action',
  'Adventure',
  'Animation',
  'Comedy',
  'Crime',
  'Drama',
  'Fantasy',
  'Horror',
  'Mystery',
  'Sci-Fi',
  'Thriller',
  'Romance',
];

export const SearchBarAndFilters: React.FC<SearchBarAndFiltersProps> = ({
  filters,
  onFilterChange,
  onResetFilters,
  totalResultsCount,
  isSearching = false,
  placeholder = 'Search movies, TV series, directors, or cast...',
}) => {
  const { lang } = useLanguage();
  const isFr = lang === 'fr';
  const [showFilters, setShowFilters] = useState<boolean>(false);

  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(RECENT_SEARCHES_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed.slice(0, 5);
      }
    } catch {
      // Ignore parse error
    }
    return [];
  });

  const saveSearchQuery = (query: string) => {
    const trimmed = query.trim();
    if (!trimmed || trimmed.length < 2) return;

    setRecentSearches((prev) => {
      const filtered = prev.filter((q) => q.toLowerCase() !== trimmed.toLowerCase());
      const updated = [trimmed, ...filtered].slice(0, 5);
      try {
        localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));
      } catch {
        // Ignore storage error
      }
      return updated;
    });
  };

  const handleRemoveRecentSearch = (e: React.MouseEvent, query: string) => {
    e.stopPropagation();
    setRecentSearches((prev) => {
      const updated = prev.filter((q) => q.toLowerCase() !== query.toLowerCase());
      try {
        localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));
      } catch {
        // Ignore storage error
      }
      return updated;
    });
  };

  const handleClearRecentSearches = () => {
    setRecentSearches([]);
    try {
      localStorage.removeItem(RECENT_SEARCHES_KEY);
    } catch {
      // Ignore storage error
    }
  };

  useEffect(() => {
    if (filters.query.trim().length >= 2) {
      const timer = setTimeout(() => saveSearchQuery(filters.query), 1000);
      return () => clearTimeout(timer);
    }
  }, [filters.query]);

  const hasActiveFilters =
    Boolean(filters.query.trim()) ||
    filters.selectedGenre !== 'all' ||
    filters.minRating > 0 ||
    filters.releaseEra !== 'all' ||
    filters.sortBy !== 'trending';

  const activeDrawerFilterCount = [
    filters.selectedGenre !== 'all',
    filters.minRating > 0,
    filters.releaseEra !== 'all',
  ].filter(Boolean).length;

  return (
    <div className="space-y-3 text-sm">
      {/* Unified Search & Always-Visible Sort Bar */}
      <div className="cb-panel p-3 space-y-2.5">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <div className="relative flex-1 flex items-center">
            <Search
              size={15}
              className="absolute left-3 text-slate-400 pointer-events-none"
            />
            <input
              type="text"
              value={filters.query}
              onChange={(e) => onFilterChange({ query: e.target.value })}
              placeholder={placeholder}
              className="input-term pl-9 pr-9 py-2 text-xs sm:text-sm"
            />
            {filters.query && (
              <button
                type="button"
                onClick={() => onFilterChange({ query: '' })}
                aria-label="Clear search"
                className="absolute right-2.5 p-1 text-slate-400 hover:text-slate-100 cursor-pointer"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Always-Visible Sort Selector */}
            <div className="relative flex items-center flex-1 sm:flex-initial">
              <ArrowUpDown
                size={13}
                className="absolute left-2.5 cb-accent-text pointer-events-none"
              />
              <select
                aria-label={isFr ? 'Trier par' : 'Sort by'}
                value={filters.sortBy}
                onChange={(e) => onFilterChange({ sortBy: e.target.value })}
                className="input-term pl-8 pr-3 py-2 text-xs font-medium cursor-pointer w-full sm:w-auto"
              >
                <option value="trending">
                  {isFr ? 'Tendances actuelles' : 'Trending now'}
                </option>
                <option value="vote_count.desc">
                  {isFr ? 'Plus vus & critiqués' : 'Most viewed & reviewed'}
                </option>
                <option value="popularity.desc">
                  {isFr ? 'Populaires (sortis)' : 'Popular (released)'}
                </option>
                <option value="vote_average.desc">
                  {isFr ? 'Mieux notés' : 'Highest rated'}
                </option>
                <option value="primary_release_date.desc">
                  {isFr ? 'Sorties récentes' : 'Newest releases'}
                </option>
                <option value="title.asc">
                  {isFr ? 'Titre (A–Z)' : 'Title (A–Z)'}
                </option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => setShowFilters((prev) => !prev)}
              className={`px-3 py-2 rounded-md border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                showFilters || activeDrawerFilterCount > 0
                  ? 'cb-accent-soft'
                  : 'bg-[var(--bg-inset)] border-[var(--border-subtle)] text-slate-300 hover:border-[var(--border-strong)] hover:text-slate-100'
              }`}
            >
              <SlidersHorizontal size={14} />
              <span>{isFr ? 'Filtres' : 'Filters'}</span>
              {activeDrawerFilterCount > 0 && (
                <span className="font-mono tabular-nums text-[11px]">
                  ({activeDrawerFilterCount})
                </span>
              )}
            </button>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                className="px-2.5 py-2 rounded-md text-xs font-medium text-slate-400 hover:text-rose-400 flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap shrink-0"
                title={isFr ? 'Réinitialiser' : 'Reset all filters'}
              >
                <RotateCcw size={13} />
                <span className="hidden sm:inline">{isFr ? 'Reset' : 'Reset'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Status & Recent Searches Row */}
        <div className="flex items-center justify-between gap-2 flex-wrap text-xs text-slate-400">
          <div className="flex items-center gap-2 flex-wrap min-w-0">
            {isSearching ? (
              <span className="cb-accent-text font-medium">
                {isFr ? 'Recherche en cours...' : 'Searching catalog...'}
              </span>
            ) : filters.query.trim() ? (
              <span>
                {isFr ? 'Résultats pour ' : 'Results for '}
                <strong className="text-slate-200">&ldquo;{filters.query.trim()}&rdquo;</strong>
              </span>
            ) : recentSearches.length > 0 ? (
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1 text-slate-500">
                  <History size={12} />
                  {isFr ? 'Récents :' : 'Recent:'}
                </span>
                {recentSearches.map((q) => (
                  <span key={q} className="inline-flex items-center gap-1 text-slate-300">
                    <button
                      type="button"
                      onClick={() => onFilterChange({ query: q })}
                      className="hover:text-[var(--accent)] cursor-pointer transition-colors"
                    >
                      {q}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleRemoveRecentSearch(e, q)}
                      aria-label={`Remove ${q} from recent searches`}
                      className="text-slate-500 hover:text-rose-400 cursor-pointer"
                    >
                      <X size={10} />
                    </button>
                  </span>
                ))}
                <button
                  type="button"
                  onClick={handleClearRecentSearches}
                  className="text-[11px] text-slate-500 hover:text-rose-400 cursor-pointer ml-1"
                >
                  {isFr ? 'Effacer' : 'Clear'}
                </button>
              </div>
            ) : (
              <span className="text-slate-500">
                {isFr
                  ? 'Recherchez par titre, réalisateur, acteur ou mot-clé'
                  : 'Search by title, director, actor, or keyword'}
              </span>
            )}
          </div>

          {typeof totalResultsCount === 'number' && !isSearching && (
            <span className="font-mono tabular-nums text-[11px] text-slate-400 shrink-0">
              {totalResultsCount} {isFr ? 'affichés' : 'shown'}
            </span>
          )}
        </div>
      </div>

      {/* Collapsible Filter Controls */}
      {showFilters && (
        <div className="cb-panel p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-400 block">
              {isFr ? 'Genre' : 'Genre'}
            </label>
            <select
              value={filters.selectedGenre}
              onChange={(e) => onFilterChange({ selectedGenre: e.target.value })}
              className="input-term py-2 text-xs cursor-pointer"
            >
              <option value="all">{isFr ? 'Tous les genres' : 'All genres'}</option>
              {POPULAR_GENRES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-400 block">
              {isFr ? 'Note minimale (sur 5)' : 'Minimum rating (out of 5)'}
            </label>
            <select
              value={filters.minRating}
              onChange={(e) => onFilterChange({ minRating: parseFloat(e.target.value) })}
              className="input-term py-2 text-xs cursor-pointer"
            >
              <option value={0}>{isFr ? 'Toutes notes' : 'Any rating'}</option>
              <option value={4.5}>4.5+ / 5 ★</option>
              <option value={4.0}>4.0+ / 5 ★</option>
              <option value={3.5}>3.5+ / 5 ★</option>
              <option value={3.0}>3.0+ / 5 ★</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-400 block">
              {isFr ? 'Période de sortie' : 'Release era'}
            </label>
            <select
              value={filters.releaseEra}
              onChange={(e) => onFilterChange({ releaseEra: e.target.value })}
              className="input-term py-2 text-xs cursor-pointer"
            >
              <option value="all">{isFr ? 'Toutes les années' : 'All years'}</option>
              <option value="2020s">2020s</option>
              <option value="2010s">2010s</option>
              <option value="2000s">2000s</option>
              <option value="classics">
                {isFr ? 'Classiques (avant 2000)' : 'Classics (Pre-2000)'}
              </option>
            </select>
          </div>
        </div>
      )}
    </div>
  );
};
