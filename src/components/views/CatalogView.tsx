import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useMedia } from '../../context/MediaContext';
import { useLanguage } from '../../context/LanguageContext';
import { MediaItem } from '../../types';
import { MediaCard } from '../MediaCard';
import {
  fetchMovies,
  fetchSeries,
  searchTmdb,
  fetchMediaByTags,
  hasTmdbApiKey,
  getLastTmdbError,
} from '../../services/tmdb';
import { SearchBarAndFilters, SearchFilterState } from '../SearchBarAndFilters';
import { TagSelectorDropdown } from '../TagSelectorDropdown';
import { Film, Tv, ChevronLeft, ChevronRight, Bookmark, KeyRound } from 'lucide-react';

interface CatalogViewProps {
  typeFilter: 'movie' | 'series' | 'all' | 'watchlist';
  onSelectMedia: (media: MediaItem) => void;
  onQuickLog: (media: MediaItem) => void;
  onOpenTmdbKeyModal?: () => void;
  tmdbKeyVersion?: number;
  searchQuery: string;
  onSetSearchQuery?: (query: string) => void;
}

const DEFAULT_FILTERS: SearchFilterState = {
  query: '',
  selectedGenre: 'all',
  minRating: 0,
  releaseEra: 'all',
  sortBy: 'trending',
};

export const CatalogView: React.FC<CatalogViewProps> = ({
  typeFilter,
  onSelectMedia,
  onQuickLog,
  onOpenTmdbKeyModal,
  tmdbKeyVersion = 0,
  searchQuery,
  onSetSearchQuery,
}) => {
  const { registerMediaItems, getWatchlistMedia } = useMedia();
  const { lang, tmdbLanguage, t } = useLanguage();
  const isFr = lang === 'fr';

  const [items, setItems] = useState<MediaItem[]>([]);
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [loading, setLoading] = useState<boolean>(
    () => typeFilter !== 'watchlist' && hasTmdbApiKey()
  );
  const [keyInvalid, setKeyInvalid] = useState<boolean>(false);

  const keyConfigured = hasTmdbApiKey() && !keyInvalid;

  const [filterState, setFilterState] = useState<SearchFilterState>({
    ...DEFAULT_FILTERS,
    query: searchQuery || '',
  });

  // Sync external searchQuery prop (e.g., clicking a genre or actor in MediaDetailModal)
  useEffect(() => {
    setFilterState((prev) =>
      prev.query !== searchQuery ? { ...prev, query: searchQuery } : prev
    );
    setPage(1);
  }, [searchQuery]);

  // Reset filters cleanly when switching between Movies / Series / Watchlist
  const prevTypeFilterRef = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (prevTypeFilterRef.current !== undefined && prevTypeFilterRef.current !== typeFilter) {
      setSelectedTags([]);
      setFilterState({ ...DEFAULT_FILTERS });
      setPage(1);
      if (onSetSearchQuery && searchQuery) {
        onSetSearchQuery('');
      }
    }
    prevTypeFilterRef.current = typeFilter;
  }, [typeFilter]);

  const handleFilterChange = (updated: Partial<SearchFilterState>) => {
    setFilterState((prev) => ({ ...prev, ...updated }));
    setPage(1);
    if (updated.query !== undefined && onSetSearchQuery) {
      onSetSearchQuery(updated.query);
    }
  };

  const handleResetFilters = () => {
    setFilterState({ ...DEFAULT_FILTERS });
    setSelectedTags([]);
    setPage(1);
    onSetSearchQuery?.('');
  };

  // Debounced TMDB fetch with single-flight stale protection
  const fetchIdRef = useRef(0);

  useEffect(() => {
    if (typeFilter === 'watchlist') {
      setLoading(false);
      return;
    }

    if (!hasTmdbApiKey()) {
      setItems([]);
      setTotalPages(1);
      setKeyInvalid(false);
      setLoading(false);
      return;
    }

    let isMounted = true;
    const currentFetchId = ++fetchIdRef.current;
    setLoading(true);
    setKeyInvalid(false);

    const debounceMs = filterState.query.trim() ? 280 : 0;

    const timer = setTimeout(async () => {
      try {
        let res: { items: MediaItem[]; totalPages: number };

        if (filterState.query.trim()) {
          res = await searchTmdb(filterState.query.trim(), page, typeFilter);
        } else if (selectedTags.length > 0 || filterState.selectedGenre !== 'all') {
          const combinedTags = [
            ...selectedTags,
            filterState.selectedGenre !== 'all' ? filterState.selectedGenre : '',
          ].filter(Boolean);
          res = await fetchMediaByTags(combinedTags, page, typeFilter, filterState.sortBy);
        } else if (typeFilter === 'series') {
          res = await fetchSeries(page, undefined, filterState.sortBy);
        } else {
          res = await fetchMovies(page, undefined, filterState.sortBy);
        }

        if (!isMounted || fetchIdRef.current !== currentFetchId) return;

        // Deduplicate & apply client-side refinements
        const seen = new Set<string>();
        let list = res.items.filter((m) => {
          if (seen.has(m.id)) return false;
          seen.add(m.id);
          return true;
        });

        if (filterState.selectedGenre !== 'all') {
          list = list.filter((m) =>
            m.genres?.some(
              (g) => g.toLowerCase() === filterState.selectedGenre.toLowerCase()
            )
          );
        }

        if (filterState.minRating > 0) {
          list = list.filter((m) => (m.averageRating || 0) >= filterState.minRating);
        }

        if (filterState.releaseEra !== 'all') {
          list = list.filter((m) => {
            if (!m.year) return true;
            if (filterState.releaseEra === '2020s') return m.year >= 2020;
            if (filterState.releaseEra === '2010s') return m.year >= 2010 && m.year < 2020;
            if (filterState.releaseEra === '2000s') return m.year >= 2000 && m.year < 2010;
            if (filterState.releaseEra === 'classics') return m.year < 2000;
            return true;
          });
        }

        // Only apply client-side sorting when searching or merging multiple sources;
        // preserve TMDB's exact Trending order when browsing Trending without a search query.
        const shouldPreserveServerOrder =
          filterState.sortBy === 'trending' && !filterState.query.trim() && selectedTags.length === 0;

        if (!shouldPreserveServerOrder) {
          if (filterState.sortBy === 'vote_average.desc' && filterState.query.trim()) {
            const withEnoughVotes = list.filter((m) => (m.voteCount || 0) >= 50);
            if (withEnoughVotes.length > 0) {
              list = withEnoughVotes;
            }
          }

          list = [...list].sort((a, b) => {
            if (filterState.sortBy === 'vote_average.desc') {
              const ratingDiff = (b.averageRating || 0) - (a.averageRating || 0);
              if (ratingDiff !== 0) return ratingDiff;
              return (b.voteCount || 0) - (a.voteCount || 0);
            }
            if (filterState.sortBy === 'vote_count.desc') {
              const votesDiff = (b.voteCount || 0) - (a.voteCount || 0);
              if (votesDiff !== 0) return votesDiff;
              return (b.popularity || 0) - (a.popularity || 0);
            }
            if (filterState.sortBy === 'primary_release_date.desc') {
              const dateA = a.releaseDate || `${a.year || 0}-01-01`;
              const dateB = b.releaseDate || `${b.year || 0}-01-01`;
              return dateB.localeCompare(dateA);
            }
            if (filterState.sortBy === 'title.asc') {
              return a.title.localeCompare(b.title);
            }
            const popA = a.popularity ?? a.voteCount ?? 0;
            const popB = b.popularity ?? b.voteCount ?? 0;
            if (popB !== popA) return popB - popA;
            return (b.voteCount || 0) - (a.voteCount || 0);
          });
        }

        const pageSlice = list.slice(0, 24);
        setItems(pageSlice);
        setTotalPages(Math.max(1, res.totalPages));
        setKeyInvalid(getLastTmdbError() === 'invalid');
        registerMediaItems(pageSlice);
      } finally {
        if (isMounted && fetchIdRef.current === currentFetchId) {
          setLoading(false);
        }
      }
    }, debounceMs);

    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [typeFilter, page, selectedTags, filterState, registerMediaItems, tmdbLanguage, tmdbKeyVersion]);

  // Watchlist filtered view (if typeFilter === 'watchlist')
  const displayedItems = useMemo(() => {
    if (typeFilter !== 'watchlist') return items;
    let wl = getWatchlistMedia();
    if (filterState.query.trim()) {
      const q = filterState.query.trim().toLowerCase();
      wl = wl.filter(
        (m) =>
          m.title.toLowerCase().includes(q) ||
          m.director?.toLowerCase().includes(q) ||
          m.author?.toLowerCase().includes(q)
      );
    }
    if (filterState.selectedGenre !== 'all') {
      wl = wl.filter((m) =>
        m.genres?.some((g) => g.toLowerCase() === filterState.selectedGenre.toLowerCase())
      );
    }
    if (filterState.minRating > 0) {
      wl = wl.filter((m) => (m.averageRating || 0) >= filterState.minRating);
    }
    return [...wl].sort((a, b) => {
      if (filterState.sortBy === 'vote_average.desc') {
        return (b.averageRating || 0) - (a.averageRating || 0);
      }
      if (filterState.sortBy === 'vote_count.desc') {
        return (b.voteCount || 0) - (a.voteCount || 0);
      }
      if (filterState.sortBy === 'primary_release_date.desc') {
        return (b.year || 0) - (a.year || 0);
      }
      if (filterState.sortBy === 'title.asc') {
        return a.title.localeCompare(b.title);
      }
      return (b.popularity || 0) - (a.popularity || 0);
    });
  }, [typeFilter, items, getWatchlistMedia, filterState]);

  const handleToggleTag = (tag: string) => {
    setSelectedTags((prev) => {
      const exists = prev.some((tagItem) => tagItem.toLowerCase() === tag.toLowerCase());
      return exists
        ? prev.filter((tagItem) => tagItem.toLowerCase() !== tag.toLowerCase())
        : [...prev, tag];
    });
    setPage(1);
  };

  const handleSelectMultipleTags = (tags: string[]) => {
    setSelectedTags(tags);
    setPage(1);
  };

  const titleLabel =
    typeFilter === 'movie'
      ? t('catalog.moviesTitle')
      : typeFilter === 'series'
      ? t('catalog.seriesTitle')
      : typeFilter === 'watchlist'
      ? t('catalog.watchlistTitle')
      : t('catalog.allTitle');

  const HeaderIcon =
    typeFilter === 'movie' ? Film : typeFilter === 'series' ? Tv : Bookmark;

  return (
    <div className="space-y-5 pb-12">
      {/* Page Header */}
      <div className="flex items-end justify-between gap-4 flex-wrap border-b border-[var(--border-subtle)] pb-4">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-bold text-slate-50 flex items-center gap-2.5 tracking-tight">
            <HeaderIcon size={20} className="cb-accent-text" />
            <span>{titleLabel}</span>
          </h1>
          <p className="text-xs text-slate-400">
            {typeFilter === 'watchlist'
              ? isFr
                ? `${displayedItems.length} titres enregistrés à voir ou lire`
                : `${displayedItems.length} saved titles waiting to watch or read`
              : isFr
              ? `Propulsé par TMDB · Page ${page} sur ${totalPages}`
              : `Powered by TMDB · Page ${page} of ${totalPages}`}
          </p>
        </div>
      </div>

      {/* Missing Key Guard for TMDB views */}
      {typeFilter !== 'watchlist' && !keyConfigured ? (
        <div className="cb-panel p-10 text-center space-y-4 border-amber-500/30">
          <div className="w-11 h-11 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center mx-auto">
            <KeyRound size={20} className="text-amber-400" />
          </div>
          <div className="space-y-1.5 max-w-md mx-auto">
            <h2 className="text-base font-bold text-slate-100">{t('explore.missingKeyTitle')}</h2>
            <p className="text-xs text-slate-400 leading-relaxed">{t('explore.missingKeyDesc')}</p>
          </div>
          {onOpenTmdbKeyModal && (
            <button
              type="button"
              onClick={onOpenTmdbKeyModal}
              className="btn-term btn-term-primary text-xs py-2.5 px-4"
            >
              <KeyRound size={14} />
              <span>{t('explore.setupKeyBtn')}</span>
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Search & Filters */}
          <SearchBarAndFilters
            filters={filterState}
            onFilterChange={handleFilterChange}
            onResetFilters={handleResetFilters}
            totalResultsCount={displayedItems.length}
            isSearching={loading}
            placeholder={
              isFr
                ? `Rechercher ${
                    typeFilter === 'movie'
                      ? 'un film'
                      : typeFilter === 'series'
                      ? 'une série'
                      : typeFilter === 'watchlist'
                      ? 'dans la watchlist'
                      : 'dans le catalogue'
                  } par titre, réalisateur ou acteur...`
                : `Search ${
                    typeFilter === 'movie'
                      ? 'movies'
                      : typeFilter === 'series'
                      ? 'TV series'
                      : typeFilter === 'watchlist'
                      ? 'your watchlist'
                      : 'catalog'
                  } by title, director, or cast...`
            }
          />

          {/* Multi-Tag Selector */}
          {typeFilter !== 'watchlist' && (
            <TagSelectorDropdown
              selectedTags={selectedTags}
              onToggleTag={handleToggleTag}
              onClearTags={() => {
                setSelectedTags([]);
                setPage(1);
              }}
              onSelectMultipleTags={handleSelectMultipleTags}
            />
          )}

          {/* Results Area */}
          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
              {Array.from({ length: 12 }).map((_, idx) => (
                <div key={idx} className="cb-panel p-2 space-y-2.5">
                  <div className="w-full aspect-[2/3] rounded bg-white/[0.04] animate-pulse" />
                  <div className="space-y-1.5 px-0.5">
                    <div className="h-3.5 w-3/4 rounded bg-white/[0.06]" />
                    <div className="h-3 w-1/2 rounded bg-white/[0.04]" />
                  </div>
                </div>
              ))}
            </div>
          ) : displayedItems.length === 0 ? (
            <div className="cb-panel p-12 text-center space-y-3">
              <p className="text-sm text-slate-300 font-medium">
                {typeFilter === 'watchlist'
                  ? isFr
                    ? 'Votre watchlist est vide.'
                    : 'Your watchlist is empty.'
                  : isFr
                  ? 'Aucun titre ne correspond à votre recherche.'
                  : 'No titles match your current search or filter criteria.'}
              </p>
              <p className="text-xs text-slate-500">
                {typeFilter === 'watchlist'
                  ? isFr
                    ? 'Cliquez sur le cœur d’un film, série ou livre pour l’ajouter ici.'
                    : 'Click the heart icon on any film, series, or book card to save it here.'
                  : isFr
                  ? 'Essayez de réinitialiser certains filtres ou d’élargir votre recherche.'
                  : 'Try clearing some filters or broadening your search query.'}
              </p>
              {typeFilter !== 'watchlist' && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="btn-term btn-term-primary text-xs py-2 px-4 mt-1"
                >
                  {t('common.reset')}
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
                {displayedItems.map((m) => (
                  <MediaCard
                    key={m.id}
                    media={m}
                    onSelect={onSelectMedia}
                    onQuickLog={onQuickLog}
                  />
                ))}
              </div>

              {typeFilter !== 'watchlist' && (
                <div className="flex items-center justify-between cb-panel px-4 py-3 text-xs">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => {
                      setPage((p) => Math.max(1, p - 1));
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="btn-term text-xs py-1.5 px-3 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft size={14} />
                    <span>{t('common.previous')}</span>
                  </button>

                  <span className="font-mono tabular-nums text-slate-300 font-semibold">
                    Page <span className="cb-accent-text">{page}</span>{' '}
                    {isFr ? 'sur' : 'of'} {totalPages}
                  </span>

                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => {
                      setPage((p) => Math.min(totalPages, p + 1));
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="btn-term text-xs py-1.5 px-3 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <span>{t('common.next')}</span>
                    <ChevronRight size={14} />
                  </button>
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
};
