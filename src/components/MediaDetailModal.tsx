import React, { useState, useEffect, useMemo } from 'react';
import Markdown from 'react-markdown';
import { AeroWindow } from './AeroWindow';
import { MediaItem } from '../types';
import { RatingStars } from './RatingStars';
import { useMedia } from '../context/MediaContext';
import { useAuth } from '../context/AuthContext';
import { fetchMediaDetails } from '../services/tmdb';
import { fetchBookDetails } from '../services/books';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import {
  Heart,
  Plus,
  ThumbsUp,
  Pin,
  Loader2,
  Sliders,
  DollarSign,
  Calendar,
  Building,
  Film,
  Camera,
  BarChart2,
  Star,
  AlertTriangle,
  X,
  BookOpen,
  FileText,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Tv,
  RotateCcw,
} from 'lucide-react';

interface RatingTooltipProps {
  active?: boolean;
  payload?: Array<{
    payload: {
      rawRating: number;
      count: number;
      userLogs: number;
    };
  }>;
}

const RatingTooltip: React.FC<RatingTooltipProps> = ({ active, payload }) => {
  if (!active || !payload || !payload.length) return null;
  const data = payload[0].payload;
  return (
    <div className="cb-panel-elevated px-3 py-2 text-xs shadow-xl space-y-0.5">
      <div className="font-semibold text-slate-100 flex items-center gap-1.5 font-mono tabular-nums">
        <Star size={12} className="text-amber-400 fill-amber-400" /> {data.rawRating} / 5
      </div>
      <div className="text-[11px] text-slate-300 font-mono tabular-nums">
        {data.count.toLocaleString()} ratings
      </div>
      {data.userLogs > 0 && (
        <div className="text-[11px] cb-accent-text font-medium">
          {data.userLogs} member {data.userLogs === 1 ? 'log' : 'logs'}
        </div>
      )}
    </div>
  );
};

interface MediaDetailModalProps {
  media: MediaItem;
  onClose: () => void;
  onLogMedia: (media: MediaItem) => void;
  onSelectGenre?: (genre: string) => void;
  onSelectPerson?: (personName: string) => void;
}

export const MediaDetailModal: React.FC<MediaDetailModalProps> = ({
  media: initialMedia,
  onClose,
  onLogMedia,
  onSelectGenre,
  onSelectPerson,
}) => {
  const { isInWatchlist, toggleWatchlist, getLogsForMedia, toggleLikeLog, registerMediaItem } = useMedia();
  const { user, setFavoriteMedia } = useAuth();

  const [media, setMedia] = useState<MediaItem>(initialMedia);
  const [loadingDetails, setLoadingDetails] = useState<boolean>(false);
  const [showTechnicalSpecs, setShowTechnicalSpecs] = useState<boolean>(false);
  const [favoriteError, setFavoriteError] = useState<string | null>(null);

  const isBook = media.type === 'book';

  useEffect(() => {
    setMedia(initialMedia);
    setFavoriteError(null);
  }, [initialMedia]);

  useEffect(() => {
    let isMounted = true;

    if (initialMedia.id.startsWith('tmdb_')) {
      setLoadingDetails(true);
      fetchMediaDetails(initialMedia.id).then((fullDetails) => {
        if (isMounted && fullDetails) {
          setMedia(fullDetails);
          registerMediaItem(fullDetails);
        }
        if (isMounted) setLoadingDetails(false);
      });
    } else if (
      initialMedia.id.startsWith('ol_') ||
      initialMedia.id.startsWith('gb_') ||
      initialMedia.type === 'book'
    ) {
      // Background Open Library enrichment without resetting or flickering visible title/author/cover
      fetchBookDetails(initialMedia.id, initialMedia).then((fullDetails) => {
        if (isMounted && fullDetails) {
          setMedia((prev) => ({
            ...prev,
            title: prev.title || fullDetails.title,
            author: prev.author || fullDetails.author,
            authors: prev.authors && prev.authors.length > 0 ? prev.authors : fullDetails.authors,
            year: prev.year || fullDetails.year,
            posterUrl: prev.posterUrl || fullDetails.posterUrl,
            pageCount: prev.pageCount || fullDetails.pageCount,
            synopsis:
              fullDetails.synopsis && !fullDetails.synopsis.startsWith('No synopsis')
                ? fullDetails.synopsis
                : prev.synopsis,
            averageRating: fullDetails.averageRating || prev.averageRating,
            voteCount: fullDetails.voteCount || prev.voteCount,
            ratingCounts: fullDetails.ratingCounts || prev.ratingCounts,
            genres:
              fullDetails.genres && fullDetails.genres.length > 0 && fullDetails.genres[0] !== 'Literature'
                ? fullDetails.genres
                : prev.genres,
            infoLink: fullDetails.infoLink || prev.infoLink,
            technicalSpecs: {
              ...prev.technicalSpecs,
              ...fullDetails.technicalSpecs,
            },
          }));
          registerMediaItem(fullDetails);
        }
      });
    }

    return () => {
      isMounted = false;
    };
  }, [initialMedia, registerMediaItem]);

  const inWatchlist = isInWatchlist(media.id);
  const mediaLogs = getLogsForMedia(media.id);
  const isFavorite = user?.favoriteMediaIds.includes(media.id) || false;
  const hasRealRating = Boolean(media.averageRating && media.averageRating > 0 && media.voteCount > 0);

  const ratingHistogramData = useMemo(() => {
    const ratingSteps = [0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 3.5, 4.0, 4.5, 5.0];
    const userLogCounts: Record<number, number> = {};
    for (const s of ratingSteps) userLogCounts[s] = 0;
    for (const l of mediaLogs) {
      const rounded = Math.round(l.rating * 2) / 2;
      if (userLogCounts[rounded] !== undefined) userLogCounts[rounded]++;
    }

    const avgRating = media.averageRating || 4.0;
    const totalVotes = media.voteCount || 0;
    const hasRealCounts = media.ratingCounts && Object.keys(media.ratingCounts).length > 0;

    return ratingSteps.map((step) => {
      const userCount = userLogCounts[step] || 0;
      let baseCount = 0;

      if (hasRealCounts && media.ratingCounts) {
        const wholeStar = Math.round(step);
        const isWhole = step % 1 === 0;
        const countForStar = media.ratingCounts[wholeStar] || 0;
        baseCount = isWhole ? Math.round(countForStar * 0.7) : Math.round(countForStar * 0.3);
        baseCount += userCount * 10;
      } else {
        const diff = Math.abs(step - avgRating);
        const weight = Math.exp(-Math.pow(diff, 2) / (2 * 0.65 * 0.65));
        const scaleMultiplier =
          totalVotes > 0 ? Math.min(5000, Math.max(80, Math.round(totalVotes / 25))) : 100;
        baseCount = Math.round(weight * scaleMultiplier) + userCount * 12;
      }

      return {
        ratingLabel: `${step}`,
        rawRating: step,
        count: baseCount,
        userLogs: userCount,
      };
    });
  }, [media.averageRating, media.voteCount, media.ratingCounts, mediaLogs]);

  const handleToggleFavorite = () => {
    if (!user) {
      setFavoriteError('Sign in to pin titles to your Top 4 favorites.');
      return;
    }
    setFavoriteError(null);
    if (isFavorite) {
      setFavoriteMedia(user.favoriteMediaIds.filter((id) => id !== media.id));
    } else if (user.favoriteMediaIds.length >= 4) {
      setFavoriteError('Your Top 4 Favorites is full (4/4). Unpin a title from your profile first.');
    } else {
      const res = setFavoriteMedia([...user.favoriteMediaIds, media.id]);
      if (res && !res.success) {
        setFavoriteError(res.error || 'Unable to update Top 4 favorites.');
      }
    }
  };

  const handleGenreClick = (genre: string) => {
    if (onSelectGenre) {
      onSelectGenre(genre);
      onClose();
    }
  };

  const handlePersonClick = (person: string) => {
    if (onSelectPerson) {
      onSelectPerson(person);
      onClose();
    }
  };

  const contributors =
    media.authors && media.authors.length > 0
      ? media.authors
      : media.cast && media.cast.length > 0
      ? media.cast
      : media.author
      ? [media.author]
      : [];

  const HeaderIcon = isBook ? BookOpen : media.type === 'series' ? Tv : Film;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-3xl">
        <AeroWindow
          title={media.title}
          icon={<HeaderIcon size={15} className="cb-accent-text" />}
          onClose={onClose}
          maxWidth="max-w-3xl"
        >
          <div className="space-y-4 max-h-[80vh] overflow-y-auto pr-1">
            {/* Backdrop Hero */}
            <div className="relative h-52 sm:h-60 rounded-lg border border-[var(--border-subtle)] overflow-hidden bg-[var(--bg-inset)]">
              <img
                src={media.backdropUrl}
                alt=""
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover opacity-35"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[var(--bg-surface)] via-[var(--bg-surface)]/75 to-transparent" />

              <div className="absolute bottom-4 left-4 right-4 flex items-end gap-4">
                <img
                  src={media.posterUrl}
                  alt={media.title}
                  referrerPolicy="no-referrer"
                  className="w-24 sm:w-28 aspect-[2/3] object-cover rounded-md border border-[var(--border-strong)] shadow-lg flex-shrink-0 bg-[var(--bg-inset)]"
                />

                <div className="flex-1 min-w-0 space-y-1.5 pb-0.5">
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <span className="capitalize font-medium cb-accent-text">{media.type}</span>
                    {media.year > 0 && (
                      <>
                        <span className="text-slate-600">·</span>
                        <span className="font-mono tabular-nums">{media.year}</span>
                      </>
                    )}
                    {media.runtime && (
                      <>
                        <span className="text-slate-600">·</span>
                        <span className="font-mono tabular-nums">{media.runtime}</span>
                      </>
                    )}
                    {media.seasons && (
                      <>
                        <span className="text-slate-600">·</span>
                        <span className="font-mono tabular-nums">
                          {media.seasons} {media.seasons === 1 ? 'season' : 'seasons'}
                        </span>
                      </>
                    )}
                    {media.pageCount && (
                      <>
                        <span className="text-slate-600">·</span>
                        <span className="font-mono tabular-nums">{media.pageCount} pages</span>
                      </>
                    )}
                    {loadingDetails && <Loader2 size={13} className="animate-spin cb-accent-text" />}
                  </div>

                  <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-50 leading-tight line-clamp-2">
                    {media.title}
                  </h1>

                  {/* Creator / Director / Author */}
                  <div className="text-xs text-slate-300 flex flex-wrap items-center gap-x-2">
                    {isBook && (media.author || media.authors?.[0] || media.cast?.[0]) && (
                      <span>
                        By{' '}
                        <button
                          type="button"
                          onClick={() =>
                            handlePersonClick(media.author || media.authors?.[0] || media.cast[0])
                          }
                          className="cb-accent-text hover:underline font-medium"
                        >
                          {media.author || media.authors?.join(', ') || media.cast?.join(', ')}
                        </button>
                      </span>
                    )}
                    {!isBook && media.director && (
                      <span>
                        Directed by{' '}
                        <button
                          type="button"
                          onClick={() => handlePersonClick(media.director!)}
                          className="cb-accent-text hover:underline font-medium"
                        >
                          {media.director}
                        </button>
                      </span>
                    )}
                    {!isBook && media.creator && (
                      <span>
                        Created by{' '}
                        <button
                          type="button"
                          onClick={() => handlePersonClick(media.creator!)}
                          className="cb-accent-text hover:underline font-medium"
                        >
                          {media.creator}
                        </button>
                      </span>
                    )}
                  </div>

                  {hasRealRating && (
                    <div className="flex items-center gap-2 pt-1 flex-wrap text-xs">
                      <RatingStars rating={media.averageRating} size={13} showText={true} />
                      <span className="text-slate-400 font-mono tabular-nums text-[11px]">
                        ({media.voteCount.toLocaleString()} {isBook ? 'ratings' : 'votes'})
                      </span>
                      <span className="text-[10px] text-slate-500">
                        · {media.ratingsSource || (isBook ? 'Open Library' : 'TMDB')}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Action Bar */}
            <div className="space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => onLogMedia(media)}
                  className="btn-term btn-term-primary py-2 text-xs"
                >
                  <Plus size={14} /> {isBook ? 'Log book' : 'Log entry'}
                </button>

                <button
                  type="button"
                  onClick={() => toggleWatchlist(media.id)}
                  className={`btn-term py-2 text-xs ${
                    inWatchlist ? 'border-rose-500/60 bg-rose-500/15 text-rose-300' : ''
                  }`}
                >
                  <Heart size={14} className={inWatchlist ? 'fill-rose-400 text-rose-400' : ''} />
                  {inWatchlist
                    ? isBook
                      ? 'Want to read'
                      : 'In watchlist'
                    : isBook
                    ? 'Want to read'
                    : 'Watchlist'}
                </button>

                <button
                  type="button"
                  onClick={handleToggleFavorite}
                  className={`btn-term py-2 text-xs ${
                    isFavorite ? 'border-amber-500/60 bg-amber-500/15 text-amber-300' : ''
                  }`}
                >
                  <Pin size={14} className={isFavorite ? 'fill-amber-400 text-amber-400' : ''} />
                  {isFavorite ? 'Pinned to Top 4' : 'Pin to Top 4'}
                </button>
              </div>

              {favoriteError && (
                <div className="p-2.5 rounded-md bg-rose-500/10 border border-rose-500/40 text-rose-200 text-xs flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <AlertTriangle size={14} className="text-rose-400 flex-shrink-0" />
                    <span>{favoriteError}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFavoriteError(null)}
                    className="text-rose-300 hover:text-white p-0.5"
                    aria-label="Dismiss error"
                  >
                    <X size={13} />
                  </button>
                </div>
              )}
            </div>

            {/* Tagline */}
            {media.tagline && (
              <p className="text-xs italic text-slate-300 cb-inset px-3.5 py-2.5">
                “{media.tagline}”
              </p>
            )}

            {/* Synopsis & Clickable Metadata */}
            <section className="cb-inset p-4 space-y-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Synopsis
              </h2>
              <div className="text-sm text-slate-200 leading-relaxed">
                <Markdown
                  components={{
                    p: ({ children }) => <p className="mb-2.5 last:mb-0 text-slate-300 leading-relaxed">{children}</p>,
                    strong: ({ children }) => <strong className="font-semibold text-slate-100">{children}</strong>,
                    em: ({ children }) => <em className="italic text-slate-200">{children}</em>,
                    a: ({ href, children }) => (
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="cb-accent-text hover:underline"
                      >
                        {children}
                      </a>
                    ),
                    ul: ({ children }) => <ul className="list-disc list-inside space-y-1 my-2 text-slate-300">{children}</ul>,
                    ol: ({ children }) => <ol className="list-decimal list-inside space-y-1 my-2 text-slate-300">{children}</ol>,
                    blockquote: ({ children }) => (
                      <blockquote className="px-3 py-1.5 my-2 rounded bg-[var(--bg-surface)] text-slate-400 italic text-xs">
                        {children}
                      </blockquote>
                    ),
                    code: ({ children }) => (
                      <code className="px-1.5 py-0.5 rounded bg-[var(--bg-surface)] text-xs font-mono cb-accent-text">
                        {children}
                      </code>
                    ),
                  }}
                >
                  {media.synopsis}
                </Markdown>
              </div>

              {(media.genres.length > 0 || contributors.length > 0) && (
                <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2.5 text-xs">
                  {media.genres.length > 0 && (
                    <div className="flex items-start gap-2 flex-wrap">
                      <span className="text-slate-500 font-medium pt-0.5">
                        {isBook ? 'Subjects' : 'Genres'}:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {media.genres.map((g) => (
                          <button
                            key={g}
                            type="button"
                            onClick={() => handleGenreClick(g)}
                            className="px-2 py-0.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--accent-border)] hover:text-[var(--accent)] text-slate-300 text-[11px] transition-colors"
                          >
                            {g}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {contributors.length > 0 && (
                    <div className="flex items-start gap-2 flex-wrap">
                      <span className="text-slate-500 font-medium pt-0.5">
                        {isBook ? 'Contributors' : 'Cast'}:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {contributors.map((person) => (
                          <button
                            key={person}
                            type="button"
                            onClick={() => handlePersonClick(person)}
                            className="px-2 py-0.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--accent-border)] hover:text-[var(--accent)] text-slate-300 text-[11px] transition-colors"
                          >
                            {person}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* Quick Facts Row */}
            {isBook ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                <div className="cb-inset p-3 space-y-1">
                  <div className="text-[11px] text-slate-500 flex items-center gap-1">
                    <BookOpen size={11} className="cb-accent-text" /> Pages
                  </div>
                  <div className="font-mono tabular-nums font-semibold text-slate-100">
                    {media.pageCount ? `${media.pageCount} pages` : 'Not listed'}
                  </div>
                </div>
                <div className="cb-inset p-3 space-y-1">
                  <div className="text-[11px] text-slate-500 flex items-center gap-1">
                    <FileText size={11} className="cb-accent-text" /> Format
                  </div>
                  <div className="font-semibold text-slate-100 truncate">
                    {media.format || 'Standard edition'}
                  </div>
                </div>
                <div className="cb-inset p-3 space-y-1">
                  <div className="text-[11px] text-slate-500 flex items-center gap-1">
                    <Calendar size={11} className="cb-accent-text" /> First published
                  </div>
                  <div className="font-mono tabular-nums font-semibold text-slate-100">
                    {media.releaseDate || (media.year ? String(media.year) : '—')}
                  </div>
                </div>
                <div className="cb-inset p-3 space-y-1">
                  <div className="text-[11px] text-slate-500 flex items-center gap-1">
                    <Building size={11} className="cb-accent-text" /> Publisher
                  </div>
                  <div className="font-semibold text-slate-100 truncate">
                    {media.publisher || 'Not cataloged'}
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                <div className="cb-inset p-3 space-y-1">
                  <div className="text-[11px] text-slate-500 flex items-center gap-1">
                    <DollarSign size={11} className="cb-accent-text" /> Budget
                  </div>
                  <div className="font-mono tabular-nums font-semibold text-slate-100">
                    {media.budget && media.budget > 0 ? `$${media.budget.toLocaleString()}` : '—'}
                  </div>
                </div>
                <div className="cb-inset p-3 space-y-1">
                  <div className="text-[11px] text-slate-500 flex items-center gap-1">
                    <DollarSign size={11} className="cb-accent-text" /> Revenue
                  </div>
                  <div className="font-mono tabular-nums font-semibold text-slate-100">
                    {media.revenue && media.revenue > 0 ? `$${media.revenue.toLocaleString()}` : '—'}
                  </div>
                </div>
                <div className="cb-inset p-3 space-y-1">
                  <div className="text-[11px] text-slate-500 flex items-center gap-1">
                    <Calendar size={11} className="cb-accent-text" /> Release
                  </div>
                  <div className="font-mono tabular-nums font-semibold text-slate-100">
                    {media.releaseDate || (media.year ? String(media.year) : '—')}
                  </div>
                </div>
                <div className="cb-inset p-3 space-y-1">
                  <div className="text-[11px] text-slate-500 flex items-center gap-1">
                    <Film size={11} className="cb-accent-text" /> Status
                  </div>
                  <div className="font-semibold text-slate-100 truncate">
                    {media.status || 'Released'} · {(media.originalLanguage || 'EN').toUpperCase()}
                  </div>
                </div>
              </div>
            )}

            {/* Rating Distribution Histogram (only when real rating data exists) */}
            {hasRealRating && (
              <section className="cb-inset p-4 space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <BarChart2 size={14} className="cb-accent-text" />
                    Rating Distribution
                  </h2>
                  <div className="flex items-center gap-2 text-xs font-mono tabular-nums text-slate-400">
                    <span className="cb-accent-text font-semibold">{media.averageRating.toFixed(1)} ★</span>
                    <span>·</span>
                    <span>{media.voteCount.toLocaleString()} total</span>
                  </div>
                </div>

                <div className="h-32 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={ratingHistogramData} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                      <XAxis
                        dataKey="ratingLabel"
                        tick={{ fill: '#94a3b8', fontSize: 10, fontFamily: 'monospace' }}
                        axisLine={{ stroke: 'rgba(148,163,184,0.2)' }}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fill: '#64748b', fontSize: 9, fontFamily: 'monospace' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip content={<RatingTooltip />} cursor={{ fill: 'rgba(148, 163, 184, 0.08)' }} />
                      <Bar dataKey="count" radius={[3, 3, 0, 0]}>
                        {ratingHistogramData.map((entry) => {
                          const isPeak = Math.abs(entry.rawRating - media.averageRating) < 0.3;
                          const fill = isPeak
                            ? '#f59e0b'
                            : entry.rawRating < 2.5
                            ? '#475569'
                            : 'var(--accent)';
                          return <Cell key={`cell-${entry.rawRating}`} fill={fill} />;
                        })}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </section>
            )}

            {/* Collapsible Specifications */}
            <section className="cb-inset overflow-hidden">
              <button
                type="button"
                onClick={() => setShowTechnicalSpecs((v) => !v)}
                className="w-full px-4 py-2.5 flex items-center justify-between text-xs font-semibold text-slate-200 hover:bg-[var(--bg-surface)] transition-colors"
              >
                <span className="flex items-center gap-2">
                  <Sliders size={13} className="cb-accent-text" />
                  {isBook ? 'Bibliographic Details' : 'Production & Technical Details'}
                </span>
                {showTechnicalSpecs ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              </button>

              {showTechnicalSpecs && (
                <div className="px-4 pb-4 pt-2 border-t border-[var(--border-subtle)] space-y-3 text-xs">
                  {isBook ? (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <span className="text-[11px] text-slate-500 block">ISBN</span>
                          <span className="font-mono text-slate-200">
                            {media.isbn || media.technicalSpecs?.isbn13 || media.technicalSpecs?.isbn10 || 'Not cataloged'}
                          </span>
                        </div>
                        <div>
                          <span className="text-[11px] text-slate-500 block">Language</span>
                          <span className="font-mono text-slate-200">
                            {(media.originalLanguage || 'EN').toUpperCase()}
                          </span>
                        </div>
                      </div>
                      {media.infoLink && (
                        <div className="pt-1">
                          <a
                            href={media.infoLink}
                            target="_blank"
                            rel="noreferrer noopener"
                            className="btn-term text-xs py-1.5 px-3 inline-flex items-center gap-1.5"
                          >
                            <ExternalLink size={12} /> View on Open Library
                          </a>
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <span className="text-[11px] text-slate-500 flex items-center gap-1">
                            <Camera size={11} className="cb-accent-text" /> Camera &amp; Lenses
                          </span>
                          <span className="text-slate-200">
                            {media.technicalSpecs?.camera || 'Not listed'}
                          </span>
                        </div>
                        <div>
                          <span className="text-[11px] text-slate-500 block">Aspect Ratio</span>
                          <span className="font-mono text-slate-200">
                            {media.technicalSpecs?.aspectRatio || 'Not listed'}
                          </span>
                        </div>
                        <div>
                          <span className="text-[11px] text-slate-500 block">Cinematography</span>
                          {media.technicalSpecs?.cinematography ? (
                            <button
                              type="button"
                              onClick={() => handlePersonClick(media.technicalSpecs!.cinematography!)}
                              className="cb-accent-text hover:underline font-medium"
                            >
                              {media.technicalSpecs.cinematography}
                            </button>
                          ) : (
                            <span className="text-slate-300">—</span>
                          )}
                        </div>
                        <div>
                          <span className="text-[11px] text-slate-500 block">Editing</span>
                          <span className="text-slate-200">{media.technicalSpecs?.editing || '—'}</span>
                        </div>
                      </div>

                      {media.technicalSpecs?.keywords && media.technicalSpecs.keywords.length > 0 && (
                        <div className="pt-2 border-t border-[var(--border-subtle)] space-y-1.5">
                          <span className="text-[11px] text-slate-500 block">Keywords</span>
                          <div className="flex flex-wrap gap-1.5">
                            {media.technicalSpecs.keywords.map((kw) => (
                              <button
                                key={kw}
                                type="button"
                                onClick={() => handlePersonClick(kw)}
                                className="px-2 py-0.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--accent-border)] text-slate-300 hover:text-[var(--accent)] text-[11px] font-mono transition-colors"
                              >
                                #{kw}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </section>

            {/* Member Reviews */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Member Logs ({mediaLogs.length})
                </h2>
              </div>

              {mediaLogs.length === 0 ? (
                <div className="cb-inset p-6 text-center text-xs text-slate-500 border-dashed">
                  No member logs yet. Click “{isBook ? 'Log book' : 'Log entry'}” to record your thoughts.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {mediaLogs.map((log) => (
                    <div key={log.id} className="cb-inset p-3.5 text-xs space-y-2">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-100">@{log.userName}</span>
                          <span className="text-slate-500 font-mono tabular-nums text-[11px]">
                            {log.watchedDate}
                          </span>
                          {log.rewatch && (
                            <span className="inline-flex items-center gap-1 text-amber-400 text-[11px]">
                              <RotateCcw size={10} /> {isBook ? 'Re-read' : 'Rewatch'}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <RatingStars rating={log.rating} size={12} showText={true} />
                          {log.liked && <Heart size={12} className="text-rose-400 fill-rose-400" />}
                        </div>
                      </div>

                      {log.notes && (
                        <div className="p-2.5 rounded bg-[var(--bg-surface)] text-slate-300 space-y-1">
                          <span className="text-[10px] font-semibold uppercase tracking-wider cb-accent-text block">
                            Reading notes &amp; passages
                          </span>
                          <p className="leading-relaxed">“{log.notes}”</p>
                        </div>
                      )}

                      {log.review && (
                        <p className="text-slate-300 leading-relaxed">“{log.review}”</p>
                      )}

                      <div className="flex items-center justify-between pt-1 text-[11px] text-slate-500">
                        <div className="flex gap-2 flex-wrap font-mono">
                          {log.tags.map((t) => (
                            <span key={t} className="cb-accent-text">
                              #{t}
                            </span>
                          ))}
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleLikeLog(log.id)}
                          className="inline-flex items-center gap-1 text-slate-400 hover:text-[var(--accent)] font-mono tabular-nums transition-colors"
                        >
                          <ThumbsUp size={11} /> {log.likesCount}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </AeroWindow>
      </div>
    </div>
  );
};
