import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useMedia } from '../../context/MediaContext';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { LogEntry, MediaItem } from '../../types';
import { MediaCard } from '../MediaCard';
import {
  fetchBooksByCategory,
  searchBooks,
  BOOK_GENRE_CATEGORIES,
} from '../../services/books';
import {
  BookOpen,
  Search,
  X,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Pencil,
} from 'lucide-react';

interface BooksViewProps {
  onSelectMedia: (media: MediaItem) => void;
  onQuickLog: (media: MediaItem) => void;
  onEditLog?: (log: LogEntry) => void;
  searchQuery?: string;
  onSetSearchQuery?: (query: string) => void;
  onOpenAuthModal?: () => void;
}

const QUICK_TRENDING_BOOKS = [
  'Dune',
  '1984',
  'Project Hail Mary',
  'The Hobbit',
  'Three-Body Problem',
  'Neuromancer',
];

export const BooksView: React.FC<BooksViewProps> = ({
  onSelectMedia,
  onQuickLog,
  onEditLog,
  searchQuery = '',
  onSetSearchQuery,
}) => {
  const { registerMediaItems, logs, getMediaById } = useMedia();
  const { user } = useAuth();
  const { lang, t } = useLanguage();
  const isFr = lang === 'fr';

  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('relevance');
  const [minRating, setMinRating] = useState<number>(0);

  const [books, setBooks] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalBooksCount, setTotalBooksCount] = useState<number>(0);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [localQuery, setLocalQuery] = useState<string>(searchQuery);
  const fetchIdRef = useRef(0);

  useEffect(() => {
    setLocalQuery(searchQuery);
  }, [searchQuery]);

  // Currently reading shelf (deduplicated latest reading logs)
  const currentlyReadingLogs = useMemo(() => {
    const scopedLogs = user ? logs.filter((l) => l.userId === user.id) : logs;
    const seen = new Set<string>();
    const active: LogEntry[] = [];
    for (const entry of scopedLogs) {
      if (entry.readingStatus === 'currently_reading' && !seen.has(entry.mediaId)) {
        seen.add(entry.mediaId);
        active.push(entry);
      }
    }
    return active;
  }, [logs, user]);

  const handleSearchChange = (val: string) => {
    setLocalQuery(val);
    setPage(1);
    onSetSearchQuery?.(val);
  };

  const handleQuickSearch = (term: string) => {
    setLocalQuery(term);
    setSelectedCategory('all');
    setPage(1);
    onSetSearchQuery?.(term);
  };

  const handleResetFilters = () => {
    setLocalQuery('');
    onSetSearchQuery?.('');
    setSelectedCategory('all');
    setMinRating(0);
    setSortBy('relevance');
    setPage(1);
    setSearchError(null);
  };

  useEffect(() => {
    let isMounted = true;
    const currentFetchId = ++fetchIdRef.current;
    setLoading(true);
    setSearchError(null);

    const timer = setTimeout(async () => {
      try {
        const result = localQuery.trim()
          ? await searchBooks(localQuery.trim(), page, selectedCategory, sortBy)
          : await fetchBooksByCategory(selectedCategory, page, sortBy);

        if (!isMounted || fetchIdRef.current !== currentFetchId) return;

        let fetchedItems = [...result.items];

        if (minRating > 0) {
          fetchedItems = fetchedItems.filter((b) => (b.averageRating || 0) >= minRating);
        }

        if (sortBy === 'rating') {
          fetchedItems.sort((a, b) => (b.averageRating || 0) - (a.averageRating || 0));
        } else if (sortBy === 'newest') {
          fetchedItems.sort((a, b) => (b.year || 0) - (a.year || 0));
        }

        setBooks(fetchedItems);
        setTotalPages(Math.max(1, result.totalPages));
        setTotalBooksCount(result.totalItems);
        registerMediaItems(fetchedItems);
      } catch (err) {
        console.error('Failed to load books catalog:', err);
        if (isMounted && fetchIdRef.current === currentFetchId) {
          setSearchError(
            isFr
              ? 'Impossible de contacter Open Library pour le moment. Réessayez bientôt.'
              : 'Could not reach Open Library right now. Please try again shortly.'
          );
        }
      } finally {
        if (isMounted && fetchIdRef.current === currentFetchId) {
          setLoading(false);
        }
      }
    }, localQuery.trim() ? 280 : 0);

    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [selectedCategory, sortBy, minRating, page, localQuery, registerMediaItems, isFr]);

  const hasActiveFilters =
    Boolean(localQuery.trim()) ||
    selectedCategory !== 'all' ||
    minRating > 0 ||
    sortBy !== 'relevance';

  return (
    <div className="space-y-5 pb-12">
      {/* Page Header */}
      <div className="flex items-end justify-between gap-4 flex-wrap border-b border-[var(--border-subtle)] pb-4">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-bold text-slate-50 flex items-center gap-2.5 tracking-tight">
            <BookOpen size={20} className="cb-accent-text" />
            <span>{t('books.title')}</span>
          </h1>
          <p className="text-xs text-slate-400">
            {isFr ? 'Propulsé par Open Library · ' : 'Powered by Open Library · '}
            <span className="font-mono tabular-nums">
              {totalBooksCount.toLocaleString()}
            </span>{' '}
            {isFr ? 'œuvres · Page ' : 'matching works · Page '}
            <span className="font-mono tabular-nums">{page}</span>{' '}
            {isFr ? 'sur ' : 'of '}
            <span className="font-mono tabular-nums">{totalPages}</span>
          </p>
        </div>

        {/* Quick Popular Queries */}
        <div className="hidden lg:flex items-center gap-2 text-xs text-slate-400">
          <span className="text-slate-500">{isFr ? 'Populaires :' : 'Popular:'}</span>
          {QUICK_TRENDING_BOOKS.slice(0, 5).map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => handleQuickSearch(q)}
              className="hover:text-[var(--accent)] transition-colors cursor-pointer"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* Currently Reading Shelf */}
      {currentlyReadingLogs.length > 0 && (
        <section className="cb-panel p-4 sm:p-5 space-y-3.5">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
            <h2 className="text-sm font-bold text-slate-100 flex items-center gap-2">
              <BookOpen size={15} className="cb-accent-text" />
              <span>{t('books.currentlyReading')}</span>
            </h2>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {currentlyReadingLogs.length}{' '}
              {isFr
                ? currentlyReadingLogs.length === 1
                  ? 'livre'
                  : 'livres'
                : currentlyReadingLogs.length === 1
                ? 'book'
                : 'books'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {currentlyReadingLogs.map((entry) => {
              const bookItem = getMediaById(entry.mediaId);
              const totalP = entry.totalPages || bookItem?.pageCount || 0;
              const readP = entry.pagesRead || 0;
              const pct = totalP > 0 ? Math.min(100, Math.round((readP / totalP) * 100)) : 0;
              const canEdit = Boolean(onEditLog && user && user.id === entry.userId);

              return (
                <div
                  key={entry.id}
                  className="cb-inset p-3 flex items-start gap-3 hover:border-[var(--border-strong)] transition-colors"
                >
                  <img
                    src={bookItem?.posterUrl || entry.mediaPoster}
                    alt={entry.mediaTitle}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    onClick={() => bookItem && onSelectMedia(bookItem)}
                    className={`w-11 h-16 rounded object-cover border border-[var(--border-subtle)] shrink-0 ${
                      bookItem ? 'cursor-pointer' : ''
                    }`}
                  />
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3
                          onClick={() => bookItem && onSelectMedia(bookItem)}
                          className={`text-xs font-semibold text-slate-100 truncate ${
                            bookItem ? 'cursor-pointer hover:text-[var(--accent)]' : ''
                          }`}
                        >
                          {entry.mediaTitle}
                        </h3>
                        {bookItem?.author && (
                          <p className="text-[11px] text-slate-400 truncate">{bookItem.author}</p>
                        )}
                      </div>

                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => onEditLog?.(entry)}
                          className="text-[11px] font-medium cb-accent-text hover:underline inline-flex items-center gap-1 shrink-0 cursor-pointer"
                          title={isFr ? 'Mettre à jour la progression' : 'Update reading progress'}
                        >
                          <Pencil size={11} />
                          <span>{t('explore.updateProgress')}</span>
                        </button>
                      )}
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-400">
                        <span>
                          {totalP > 0
                            ? `${readP} / ${totalP} p.`
                            : readP > 0
                            ? `${readP} p.`
                            : isFr
                            ? 'En cours'
                            : 'Reading'}
                        </span>
                        {totalP > 0 && <span className="cb-accent-text font-semibold">{pct}%</span>}
                      </div>
                      {totalP > 0 && (
                        <div className="h-1.5 w-full rounded-full bg-white/[0.06] overflow-hidden">
                          <div
                            className="h-full bg-[var(--accent)] rounded-full transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Category Filter Row */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {BOOK_GENRE_CATEGORIES.map((cat) => {
          const isActive = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setSelectedCategory(cat.id);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                isActive
                  ? 'bg-[var(--accent)] text-[var(--accent-contrast)] border-[var(--accent)]'
                  : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-slate-300 hover:border-[var(--border-strong)] hover:text-slate-100'
              }`}
            >
              {cat.name
                .toLowerCase()
                .replace(/\b\w/g, (c) => c.toUpperCase())}
            </button>
          );
        })}
      </div>

      {/* Search & Controls Panel */}
      <div className="cb-panel p-3 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="relative flex-1 flex items-center">
          <Search
            size={15}
            className="absolute left-3 text-slate-400 pointer-events-none"
          />
          <input
            type="text"
            value={localQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder={t('books.searchPlaceholder')}
            className="input-term pl-9 pr-9 py-2 text-xs sm:text-sm"
          />
          {localQuery && (
            <button
              type="button"
              onClick={() => handleSearchChange('')}
              aria-label="Clear book search"
              className="absolute right-2.5 p-1 text-slate-400 hover:text-slate-100 cursor-pointer"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <select
            aria-label="Sort books"
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value);
              setPage(1);
            }}
            className="input-term w-auto py-2 px-3 text-xs cursor-pointer"
          >
            <option value="relevance">{isFr ? 'Pertinence' : 'Relevance'}</option>
            <option value="rating">{isFr ? 'Mieux notés' : 'Highest rated'}</option>
            <option value="newest">{isFr ? 'Plus récents' : 'Newest published'}</option>
          </select>

          <select
            aria-label="Minimum book rating"
            value={minRating}
            onChange={(e) => {
              setMinRating(parseFloat(e.target.value));
              setPage(1);
            }}
            className="input-term w-auto py-2 px-3 text-xs cursor-pointer"
          >
            <option value={0}>{isFr ? 'Toutes notes' : 'Any rating'}</option>
            <option value={3.5}>3.5+ ★</option>
            <option value={4.0}>4.0+ ★</option>
            <option value={4.4}>4.4+ ★</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="px-2.5 py-2 text-xs font-medium text-slate-400 hover:text-rose-400 flex items-center gap-1 cursor-pointer transition-colors"
            >
              <RotateCcw size={13} />
              <span>{t('common.reset')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Error Notice */}
      {searchError && (
        <div className="cb-panel border-amber-500/40 bg-amber-950/20 p-3.5 text-amber-300 text-xs flex items-center justify-between gap-3">
          <span>{searchError}</span>
          <button
            type="button"
            onClick={handleResetFilters}
            className="font-semibold underline hover:text-amber-200 cursor-pointer shrink-0"
          >
            {isFr ? 'Réessayer' : 'Retry'}
          </button>
        </div>
      )}

      {/* Book Catalog Grid */}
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
      ) : books.length === 0 ? (
        <div className="cb-panel p-12 text-center space-y-3">
          <BookOpen size={28} className="mx-auto text-slate-500" />
          <p className="text-sm font-medium text-slate-300">
            {isFr
              ? 'Aucun livre ne correspond à votre recherche.'
              : 'No books matched your search or filters.'}
          </p>
          <div className="flex items-center justify-center gap-2 flex-wrap text-xs pt-1">
            <span className="text-slate-500">{isFr ? 'Essayez :' : 'Try searching:'}</span>
            {QUICK_TRENDING_BOOKS.slice(0, 4).map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => handleQuickSearch(q)}
                className="btn-term text-xs py-1 px-2.5"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
            {books.map((book) => (
              <MediaCard
                key={book.id}
                media={book}
                onSelect={onSelectMedia}
                onQuickLog={onQuickLog}
              />
            ))}
          </div>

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
        </>
      )}
    </div>
  );
};
