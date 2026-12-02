import React, { useState, useEffect } from 'react';
import { AeroWindow } from './AeroWindow';
import { RatingStars } from './RatingStars';
import { LogEntry, MediaItem, ReadingStatus, WatchStatus } from '../types';
import { useMedia } from '../context/MediaContext';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { searchTmdb } from '../services/tmdb';
import { searchBooks } from '../services/books';
import {
  Heart,
  Star,
  Calendar,
  Tag,
  CheckCircle,
  MessageSquare,
  Search,
  Loader2,
  BookOpen,
  Clock,
  Bookmark,
  PenLine,
  X,
  Tv,
  Plus,
} from 'lucide-react';

interface LogMediaModalProps {
  initialMedia?: MediaItem;
  editingLog?: LogEntry;
  onClose: () => void;
  onOpenAuthModal?: () => void;
}

export const LogMediaModal: React.FC<LogMediaModalProps> = ({
  initialMedia,
  editingLog,
  onClose,
  onOpenAuthModal,
}) => {
  const { mediaList, logMedia, updateLog, registerMediaItem, getMediaById } = useMedia();
  const { user } = useAuth();
  const { lang } = useLanguage();
  const isFr = lang === 'fr';

  const resolvedEditMedia = editingLog
    ? getMediaById(editingLog.mediaId) || {
        id: editingLog.mediaId,
        title: editingLog.mediaTitle,
        type: editingLog.mediaType,
        year: editingLog.mediaYear,
        genres: [],
        synopsis: '',
        posterUrl: editingLog.mediaPoster,
        backdropUrl: editingLog.mediaPoster,
        cast: [],
        averageRating: 0,
        voteCount: 0,
        pageCount: editingLog.totalPages,
        seasons: editingLog.totalSeasons,
      }
    : undefined;

  const [selectedMedia, setSelectedMedia] = useState<MediaItem | undefined>(
    resolvedEditMedia || initialMedia || mediaList[0]
  );

  const [searchCategory, setSearchCategory] = useState<'all' | 'movie' | 'series' | 'book'>(
    (resolvedEditMedia || initialMedia)?.type === 'book'
      ? 'book'
      : (resolvedEditMedia || initialMedia)?.type === 'series'
      ? 'series'
      : 'all'
  );
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchResults, setSearchResults] = useState<MediaItem[]>([]);
  const [isSearching, setIsSearching] = useState<boolean>(false);

  const [rating, setRating] = useState<number>(editingLog?.rating ?? 4.0);
  const [liked, setLiked] = useState<boolean>(editingLog?.liked ?? true);
  const [watchedDate, setWatchedDate] = useState<string>(
    editingLog?.watchedDate || new Date().toISOString().split('T')[0]
  );
  const [rewatch, setRewatch] = useState<boolean>(editingLog?.rewatch ?? false);
  const [review, setReview] = useState<string>(editingLog?.review || '');
  const [readingNotes, setReadingNotes] = useState<string>(editingLog?.notes || '');

  // Book progress
  const [readingStatus, setReadingStatus] = useState<ReadingStatus>(
    editingLog?.readingStatus || 'read'
  );
  const [pagesRead, setPagesRead] = useState<number>(
    editingLog?.pagesRead ?? initialMedia?.pageCount ?? 0
  );
  const [totalPages, setTotalPages] = useState<number>(
    editingLog?.totalPages ?? initialMedia?.pageCount ?? 300
  );

  // TV Series progress
  const [watchStatus, setWatchStatus] = useState<WatchStatus>(
    editingLog?.watchStatus || 'watching'
  );
  const [currentSeason, setCurrentSeason] = useState<number>(editingLog?.currentSeason ?? 1);
  const [currentEpisode, setCurrentEpisode] = useState<number>(editingLog?.currentEpisode ?? 1);
  const [totalSeasons, setTotalSeasons] = useState<number>(
    editingLog?.totalSeasons ?? initialMedia?.seasons ?? 1
  );

  const [tagInput, setTagInput] = useState<string>('');
  const [tags, setTags] = useState<string[]>(editingLog?.tags || []);

  useEffect(() => {
    if (editingLog) return;
    if (selectedMedia?.type === 'book' && selectedMedia.pageCount) {
      setTotalPages(selectedMedia.pageCount);
      if (readingStatus === 'read') {
        setPagesRead(selectedMedia.pageCount);
      }
    }
    if (selectedMedia?.type === 'series' && selectedMedia.seasons) {
      setTotalSeasons(selectedMedia.seasons);
    }
  }, [selectedMedia, readingStatus, editingLog]);

  // Debounced live search across TMDB and Open Library
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    let isMounted = true;
    setIsSearching(true);
    const timer = setTimeout(async () => {
      try {
        let results: MediaItem[] = [];

        if (searchCategory === 'book') {
          const bookRes = await searchBooks(trimmed, 1);
          results = bookRes.items.slice(0, 8);
        } else if (searchCategory === 'movie' || searchCategory === 'series') {
          const tmdbRes = await searchTmdb(trimmed, 1, searchCategory);
          results = tmdbRes.items.slice(0, 8);
        } else {
          const [tmdbRes, bookRes] = await Promise.allSettled([
            searchTmdb(trimmed, 1, 'all'),
            searchBooks(trimmed, 1),
          ]);
          const movieItems = tmdbRes.status === 'fulfilled' ? tmdbRes.value.items.slice(0, 5) : [];
          const bookItems = bookRes.status === 'fulfilled' ? bookRes.value.items.slice(0, 5) : [];
          results = [...movieItems, ...bookItems];
        }

        if (isMounted) setSearchResults(results);
      } catch (err) {
        console.error('Modal search failed:', err);
      } finally {
        if (isMounted) setIsSearching(false);
      }
    }, 300);

    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [searchQuery, searchCategory]);

  const handleSelectMediaItem = (item: MediaItem) => {
    registerMediaItem(item);
    setSelectedMedia(item);
    setSearchQuery('');
    setSearchResults([]);
    if (item.type === 'book' && item.pageCount) {
      setTotalPages(item.pageCount);
      setPagesRead(readingStatus === 'read' ? item.pageCount : 0);
    }
    if (item.type === 'series' && item.seasons) {
      setTotalSeasons(item.seasons);
    }
  };

  const handleAddTag = () => {
    const cleaned = tagInput.trim().replace(/^#/, '');
    if (cleaned && !tags.includes(cleaned)) {
      setTags([...tags, cleaned]);
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter((t) => t !== tagToRemove));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMedia || !user) return;

    const isBook = selectedMedia.type === 'book';
    const isSeries = selectedMedia.type === 'series';

    const payload = {
      mediaId: selectedMedia.id,
      mediaTitle: selectedMedia.title,
      mediaType: selectedMedia.type,
      mediaPoster: selectedMedia.posterUrl,
      mediaYear: selectedMedia.year,
      rating,
      liked,
      watchedDate,
      rewatch,
      review: review.trim() || undefined,
      notes: isBook && readingNotes.trim() ? readingNotes.trim() : undefined,
      readingStatus: isBook ? readingStatus : undefined,
      pagesRead: isBook ? pagesRead : undefined,
      totalPages: isBook ? totalPages : undefined,
      watchStatus: isSeries ? watchStatus : undefined,
      currentSeason: isSeries ? currentSeason : undefined,
      currentEpisode: isSeries ? currentEpisode : undefined,
      totalSeasons: isSeries ? totalSeasons : undefined,
      tags,
    };

    if (editingLog) {
      updateLog(editingLog.id, payload);
    } else {
      logMedia({
        userId: user.id,
        userName: user.username,
        userAvatar: user.avatar,
        ...payload,
      });
    }

    onClose();
  };

  if (!user) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
        onClick={onClose}
      >
        <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md">
          <AeroWindow
            title={isFr ? 'Connexion requise' : 'Sign in required'}
            icon={<PenLine size={15} className="cb-accent-text" />}
            onClose={onClose}
            maxWidth="max-w-md"
          >
            <div className="p-2 text-center space-y-4">
              <p className="text-sm text-slate-300 leading-relaxed">
                {isFr
                  ? 'Connectez-vous ou créez un compte pour noter vos titres, suivre votre avancement et tenir votre journal.'
                  : 'Sign in or create an account to log ratings, track reading & episode progress, and keep your diary.'}
              </p>
              <div className="flex justify-center gap-2">
                <button type="button" onClick={onClose} className="btn-term text-xs">
                  {isFr ? 'Annuler' : 'Cancel'}
                </button>
                {onOpenAuthModal && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAuthModal();
                    }}
                    className="btn-term btn-term-primary text-xs"
                  >
                    {isFr ? 'Connexion' : 'Sign in'}
                  </button>
                )}
              </div>
            </div>
          </AeroWindow>
        </div>
      </div>
    );
  }

  const isBook = selectedMedia?.type === 'book';
  const isSeries = selectedMedia?.type === 'series';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-xl">
        <AeroWindow
          title={
            editingLog
              ? `${isFr ? 'Modifier' : 'Edit'}: ${selectedMedia?.title || editingLog.mediaTitle}`
              : selectedMedia
              ? `${isFr ? 'Journal' : 'Log'}: ${selectedMedia.title}`
              : isFr
              ? 'Nouvelle entrée'
              : 'Log Diary Entry'
          }
          icon={<PenLine size={15} className="cb-accent-text" />}
          onClose={onClose}
          maxWidth="max-w-xl"
        >
          <form onSubmit={handleSubmit} className="space-y-4 text-xs max-h-[80vh] overflow-y-auto pr-1">
            {/* Search Database (hidden when editing an existing entry) */}
            {!editingLog && (
              <div className="relative space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="font-semibold text-slate-300">
                    {isFr ? 'Rechercher un titre' : 'Find title'}
                  </label>
                  <div className="inline-flex cb-inset p-0.5 text-[11px]">
                    {(
                      [
                        { id: 'all', label: isFr ? 'Tout' : 'All' },
                        { id: 'movie', label: isFr ? 'Films' : 'Movies' },
                        { id: 'series', label: isFr ? 'Séries' : 'Series' },
                        { id: 'book', label: isFr ? 'Livres' : 'Books' },
                      ] as const
                    ).map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setSearchCategory(cat.id)}
                        className={`px-2 py-0.5 rounded transition-colors ${
                          searchCategory === cat.id
                            ? 'bg-[var(--accent)] text-[var(--accent-contrast)] font-semibold'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="relative">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={
                      searchCategory === 'book'
                        ? isFr
                          ? 'Rechercher sur Open Library (ex. "Le Petit Prince", "Dune")...'
                          : 'Search Open Library (e.g. "Le Petit Prince", "Dune")...'
                        : isFr
                        ? 'Rechercher sur TMDB et Open Library...'
                        : 'Search TMDB & Open Library...'
                    }
                    className="input-term pl-9 pr-9 text-xs"
                  />
                  {isSearching && (
                    <Loader2 size={14} className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin cb-accent-text" />
                  )}
                </div>

                {searchResults.length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-1 max-h-52 overflow-y-auto cb-panel-elevated shadow-2xl z-30 p-1.5 space-y-1">
                    {searchResults.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectMediaItem(item)}
                        className="w-full p-2 rounded text-left flex items-center gap-2.5 hover:bg-[var(--bg-surface)] transition-colors"
                      >
                        <img
                          src={item.posterUrl}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          className="w-8 h-12 object-cover rounded-sm border border-[var(--border-subtle)] flex-shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="font-semibold text-slate-100 truncate">{item.title}</div>
                          <div className="text-[11px] text-slate-400 font-mono tabular-nums truncate">
                            {item.year || '—'} · {item.type}
                            {item.author ? ` · ${item.author}` : ''}
                            {item.averageRating > 0 && item.voteCount > 0 ? ` · ${item.averageRating.toFixed(1)}★` : ''}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Selected Media Card */}
            {selectedMedia && (
              <div className="cb-inset p-3 flex gap-3 items-start">
                <img
                  src={selectedMedia.posterUrl}
                  alt={selectedMedia.title}
                  referrerPolicy="no-referrer"
                  className="w-12 h-[72px] object-cover rounded border border-[var(--border-subtle)] flex-shrink-0"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-medium capitalize px-1.5 py-0.5 rounded cb-accent-soft border">
                      {selectedMedia.type}
                    </span>
                    <h4 className="font-bold text-slate-100 text-sm truncate">{selectedMedia.title}</h4>
                  </div>
                  <p className="text-[11px] text-slate-400 font-mono tabular-nums">
                    {selectedMedia.author ? `${selectedMedia.author} · ` : ''}
                    {selectedMedia.year || '—'}
                    {selectedMedia.pageCount
                      ? ` · ${selectedMedia.pageCount} pages`
                      : selectedMedia.seasons
                      ? ` · ${selectedMedia.seasons} ${isFr ? 'saisons' : 'seasons'}`
                      : selectedMedia.runtime
                      ? ` · ${selectedMedia.runtime}`
                      : ''}
                  </p>
                  {selectedMedia.synopsis && (
                    <p className="text-[11px] text-slate-400 line-clamp-2">{selectedMedia.synopsis}</p>
                  )}
                </div>
              </div>
            )}

            {/* Book Reading Status & Page Progress */}
            {isBook && (
              <div className="cb-inset p-3.5 space-y-3">
                <label className="font-semibold text-slate-200 flex items-center gap-1.5">
                  <BookOpen size={13} className="cb-accent-text" />
                  {isFr ? 'Statut et progression de lecture' : 'Reading Status & Progress'}
                </label>

                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'read', label: isFr ? 'Terminé' : 'Finished', icon: CheckCircle },
                      { id: 'currently_reading', label: isFr ? 'En cours' : 'Reading', icon: Clock },
                      { id: 'want_to_read', label: isFr ? 'À lire' : 'Want to read', icon: Bookmark },
                    ] as const
                  ).map((st) => {
                    const Icon = st.icon;
                    const active = readingStatus === st.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => {
                          setReadingStatus(st.id);
                          if (st.id === 'read') setPagesRead(totalPages);
                        }}
                        className={`py-2 px-2 rounded-md border text-xs font-medium flex items-center justify-center gap-1.5 transition-colors ${
                          active
                            ? 'bg-[var(--accent)] text-[var(--accent-contrast)] border-[var(--accent)] font-semibold'
                            : 'bg-[var(--bg-surface)] text-slate-300 border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <Icon size={12} /> {st.label}
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1 font-mono tabular-nums">
                      {isFr ? 'Pages lues' : 'Pages read'} ({Math.min(100, Math.round((pagesRead / (totalPages || 1)) * 100))}%)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={totalPages}
                      value={pagesRead}
                      onChange={(e) => setPagesRead(parseInt(e.target.value, 10) || 0)}
                      className="input-term font-mono text-xs py-1.5"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">
                      {isFr ? 'Total de pages' : 'Total pages'}
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={totalPages}
                      onChange={(e) => setTotalPages(parseInt(e.target.value, 10) || 1)}
                      className="input-term font-mono text-xs py-1.5"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* TV Series Season & Episode Progress */}
            {isSeries && (
              <div className="cb-inset p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <label className="font-semibold text-slate-200 flex items-center gap-1.5">
                    <Tv size={13} className="cb-accent-text" />
                    {isFr ? 'Suivi de saison & épisode' : 'Season & Episode Progress'}
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setWatchStatus('watching');
                      setCurrentEpisode((ep) => ep + 1);
                    }}
                    className="btn-term py-0.5 px-2 text-[11px]"
                  >
                    <Plus size={11} /> {isFr ? '+1 ép.' : '+1 ep'}
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'watching', label: isFr ? 'En cours' : 'Watching', icon: Clock },
                      { id: 'completed', label: isFr ? 'Terminée' : 'Completed', icon: CheckCircle },
                      { id: 'plan_to_watch', label: isFr ? 'À voir' : 'Plan to watch', icon: Bookmark },
                    ] as const
                  ).map((st) => {
                    const Icon = st.icon;
                    const active = watchStatus === st.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setWatchStatus(st.id)}
                        className={`py-2 px-2 rounded-md border text-xs font-medium flex items-center justify-center gap-1.5 transition-colors ${
                          active
                            ? 'bg-[var(--accent)] text-[var(--accent-contrast)] border-[var(--accent)] font-semibold'
                            : 'bg-[var(--bg-surface)] text-slate-300 border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <Icon size={12} /> {st.label}
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">
                      {isFr ? 'Saison' : 'Season'}
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={currentSeason}
                      onChange={(e) => setCurrentSeason(Math.max(1, parseInt(e.target.value, 10) || 1))}
                      className="input-term font-mono text-xs py-1.5"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">
                      {isFr ? 'Épisode' : 'Episode'}
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={currentEpisode}
                      onChange={(e) => setCurrentEpisode(Math.max(1, parseInt(e.target.value, 10) || 1))}
                      className="input-term font-mono text-xs py-1.5"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">
                      {isFr ? 'Total saisons' : 'Total seasons'}
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={totalSeasons}
                      onChange={(e) => setTotalSeasons(Math.max(1, parseInt(e.target.value, 10) || 1))}
                      className="input-term font-mono text-xs py-1.5"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Rating, Like & Rewatch */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 cb-inset p-3.5 items-center">
              <div>
                <label className="text-[11px] font-medium text-slate-400 mb-1.5 flex items-center gap-1">
                  <Star size={12} className="text-amber-400" /> {isFr ? 'Note' : 'Rating'}
                </label>
                <RatingStars
                  rating={rating}
                  interactive={true}
                  onRatingChange={(r) => setRating(r)}
                  size={17}
                  showText={true}
                />
              </div>

              <button
                type="button"
                onClick={() => setLiked(!liked)}
                className={`btn-term py-2 text-xs ${
                  liked ? 'border-rose-500/60 bg-rose-500/15 text-rose-300' : ''
                }`}
              >
                <Heart size={13} className={liked ? 'fill-rose-400 text-rose-400' : ''} />
                {liked ? (isFr ? 'Coup de cœur' : 'Liked') : isFr ? 'Aimer' : 'Like'}
              </button>

              <label className="flex items-center justify-center sm:justify-start gap-2 text-xs font-medium text-slate-200 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rewatch}
                  onChange={(e) => setRewatch(e.target.checked)}
                  className="w-4 h-4 rounded accent-[var(--accent)]"
                />
                {isBook ? (isFr ? 'Relecture' : 'Re-read') : isFr ? 'Revu' : 'Rewatch'}
              </label>
            </div>

            {/* Date */}
            <div>
              <label className="font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Calendar size={13} className="cb-accent-text" />
                {isBook ? (isFr ? 'Date de lecture' : 'Date finished') : isFr ? 'Date de visionnage' : 'Watch date'}
              </label>
              <input
                type="date"
                value={watchedDate}
                onChange={(e) => setWatchedDate(e.target.value)}
                className="input-term font-mono text-xs py-1.5"
              />
            </div>

            {/* Reading Notes */}
            {isBook && (
              <div>
                <label className="font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                  <MessageSquare size={13} className="cb-accent-text" />
                  {isFr ? 'Notes de lecture & citations' : 'Reading notes & favorite quotes'}
                </label>
                <textarea
                  rows={2}
                  value={readingNotes}
                  onChange={(e) => setReadingNotes(e.target.value)}
                  placeholder={
                    isFr
                      ? 'Notez vos passages favoris ou idées de chapitres...'
                      : 'Save memorable passages or chapter notes...'
                  }
                  className="input-term text-xs resize-none"
                />
              </div>
            )}

            {/* Review */}
            <div>
              <label className="font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                <MessageSquare size={13} className="cb-accent-text" />
                {isFr ? 'Critique' : 'Review'}
              </label>
              <textarea
                rows={3}
                value={review}
                onChange={(e) => setReview(e.target.value)}
                placeholder={
                  isBook
                    ? isFr
                      ? 'Partagez votre avis sur ce livre...'
                      : 'Share your thoughts on this book...'
                    : isFr
                    ? 'Écrivez votre critique ou impressions...'
                    : 'Write your review or impressions...'
                }
                className="input-term text-xs resize-none"
              />
            </div>

            {/* Tags */}
            <div>
              <label className="font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Tag size={13} className="cb-accent-text" /> Tags
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddTag();
                    }
                  }}
                  placeholder={isBook ? 'sci-fi, classique, club-lecture' : 'cinéma, imax, favori'}
                  className="input-term text-xs py-1.5 flex-1"
                />
                <button type="button" onClick={handleAddTag} className="btn-term text-xs py-1.5 px-3">
                  {isFr ? 'Ajouter' : 'Add'}
                </button>
              </div>

              {tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {tags.map((t) => (
                    <span
                      key={t}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded cb-inset text-xs font-mono cb-accent-text"
                    >
                      #{t}
                      <button
                        type="button"
                        onClick={() => handleRemoveTag(t)}
                        className="text-slate-500 hover:text-rose-400"
                        aria-label={`Remove tag ${t}`}
                      >
                        <X size={11} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border-subtle)]">
              <button type="button" onClick={onClose} className="btn-term text-xs">
                {isFr ? 'Annuler' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={!selectedMedia}
                className="btn-term btn-term-primary text-xs disabled:opacity-45 disabled:cursor-not-allowed"
              >
                {editingLog ? (isFr ? 'Enregistrer les modifications' : 'Save changes') : isFr ? 'Enregistrer' : 'Save entry'}
              </button>
            </div>
          </form>
        </AeroWindow>
      </div>
    </div>
  );
};
