import React, { useState, useMemo } from 'react';
import { useMedia } from '../../context/MediaContext';
import { useAuth } from '../../context/AuthContext';
import { MediaItem } from '../../types';
import { RatingStars } from '../RatingStars';
import {
  BarChart2,
  Clock,
  Film,
  Tv,
  Star,
  Award,
  Calendar,
  Heart,
  List,
  Bookmark,
  Sparkles,
  Activity,
  FileText,
  RotateCcw,
  Tag,
  PieChart,
  User,
  ShieldAlert,
  BookOpen,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';

interface StatsViewProps {
  onSelectMedia: (media: MediaItem) => void;
  onQuickLog: (media: MediaItem) => void;
  onOpenAuthModal?: () => void;
  onOpenAchievements?: () => void;
}

function parseRuntimeMinutes(runtimeStr?: string, type: string = 'movie'): number {
  if (!runtimeStr) return type === 'movie' ? 110 : 45;
  const lower = runtimeStr.toLowerCase();

  let totalMin = 0;
  const hourMatch = lower.match(/(\d+)\s*h/);
  const minMatch = lower.match(/(\d+)\s*m/);

  if (hourMatch) totalMin += parseInt(hourMatch[1], 10) * 60;
  if (minMatch) totalMin += parseInt(minMatch[1], 10);
  if (totalMin > 0) return totalMin;

  const pureNumMatch = lower.match(/(\d+)/);
  if (pureNumMatch) {
    const val = parseInt(pureNumMatch[1], 10);
    if (val > 0) return val;
  }

  return type === 'movie' ? 110 : 45;
}

export const StatsView: React.FC<StatsViewProps> = ({
  onSelectMedia,
  onOpenAuthModal,
  onOpenAchievements,
}) => {
  const { logs, watchlist, userLists, getMediaById } = useMedia();
  const { user } = useAuth();

  const [timeFilter, setTimeFilter] = useState<'all' | 'year' | 'month'>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'movie' | 'series' | 'book'>('all');

  const userLogs = useMemo(() => {
    if (!user) return logs;
    return logs.filter((l) => l.userId === user.id || l.userName === user.username);
  }, [logs, user]);

  const filteredLogs = useMemo(() => {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();

    return userLogs.filter((log) => {
      if (typeFilter !== 'all' && log.mediaType !== typeFilter) return false;

      if (timeFilter !== 'all') {
        const logDate = new Date(log.watchedDate || log.createdAt);
        if (timeFilter === 'year' && logDate.getFullYear() !== currentYear) return false;
        if (
          timeFilter === 'month' &&
          (logDate.getFullYear() !== currentYear || logDate.getMonth() !== currentMonth)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [userLogs, timeFilter, typeFilter]);

  const loggedMediaItems = useMemo(
    () => filteredLogs.map((log) => ({ log, media: getMediaById(log.mediaId) })),
    [filteredLogs, getMediaById]
  );

  const stats = useMemo(() => {
    let totalMinutes = 0;
    let movieCount = 0;
    let seriesCount = 0;
    let bookCount = 0;
    let totalPagesRead = 0;
    let rewatchCount = 0;
    let likedCount = 0;
    let reviewCount = 0;
    let totalReviewWords = 0;
    let sumRatings = 0;

    const ratingBuckets: Record<number, number> = {
      0.5: 0, 1.0: 0, 1.5: 0, 2.0: 0, 2.5: 0,
      3.0: 0, 3.5: 0, 4.0: 0, 4.5: 0, 5.0: 0,
    };

    const genreCounts: Record<string, number> = {};
    const decadeCounts: Record<string, number> = {};
    const creatorCounts: Record<string, { count: number; ratingsSum: number }> = {};
    const tagCounts: Record<string, number> = {};

    for (const log of filteredLogs) {
      const media = getMediaById(log.mediaId);

      if (log.mediaType !== 'book') {
        totalMinutes += parseRuntimeMinutes(media?.runtime, log.mediaType);
      }

      if (log.mediaType === 'movie') movieCount++;
      else if (log.mediaType === 'series') seriesCount++;
      else if (log.mediaType === 'book') {
        bookCount++;
        const pages = log.pagesRead || log.totalPages || media?.pageCount || 0;
        totalPagesRead += pages;
      }

      if (log.rewatch) rewatchCount++;
      if (log.liked) likedCount++;

      if (log.review && log.review.trim()) {
        reviewCount++;
        totalReviewWords += log.review.trim().split(/\s+/).length;
      }

      sumRatings += log.rating;
      const roundedRating = Math.round(log.rating * 2) / 2;
      if (ratingBuckets[roundedRating] !== undefined) {
        ratingBuckets[roundedRating]++;
      }

      if (media?.genres) {
        for (const g of media.genres) {
          genreCounts[g] = (genreCounts[g] || 0) + 1;
        }
      }

      const year = media?.year || log.mediaYear;
      if (year) {
        const decade = Math.floor(year / 10) * 10;
        const decadeLabel = decade < 1970 ? 'Pre-1970s' : `${decade}s`;
        decadeCounts[decadeLabel] = (decadeCounts[decadeLabel] || 0) + 1;
      }

      const creator = media?.director || media?.creator || media?.author;
      if (creator) {
        if (!creatorCounts[creator]) {
          creatorCounts[creator] = { count: 0, ratingsSum: 0 };
        }
        creatorCounts[creator].count++;
        creatorCounts[creator].ratingsSum += log.rating;
      }

      if (log.tags) {
        for (const t of log.tags) {
          tagCounts[t] = (tagCounts[t] || 0) + 1;
        }
      }
    }

    const totalLogsCount = filteredLogs.length;
    const avgRating = totalLogsCount > 0 ? (sumRatings / totalLogsCount).toFixed(1) : '0.0';
    const hoursWatched = (totalMinutes / 60).toFixed(1);
    const daysWatched = (totalMinutes / 1440).toFixed(1);

    let watchlistTotalMinutes = 0;
    for (const id of watchlist) {
      const m = getMediaById(id);
      if (m && m.type !== 'book') {
        watchlistTotalMinutes += parseRuntimeMinutes(m.runtime, m.type);
      }
    }
    const watchlistHours = (watchlistTotalMinutes / 60).toFixed(1);

    const sortedGenres = Object.entries(genreCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([name, count]) => ({
        name,
        count,
        percentage: totalLogsCount > 0 ? Math.round((count / totalLogsCount) * 100) : 0,
      }));
    const maxGenreCount = sortedGenres[0]?.count || 1;

    const sortedDecades = Object.entries(decadeCounts).sort((a, b) => {
      if (a[0] === 'Pre-1970s') return -1;
      if (b[0] === 'Pre-1970s') return 1;
      return parseInt(a[0], 10) - parseInt(b[0], 10);
    });

    const topCreators = Object.entries(creatorCounts)
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 5)
      .map(([name, data]) => ({
        name,
        count: data.count,
        avgRating: (data.ratingsSum / data.count).toFixed(1),
      }));

    const topTags = Object.entries(tagCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);

    const maxRatingBucket = Math.max(...Object.values(ratingBuckets), 1);

    return {
      hoursWatched,
      daysWatched,
      totalLogsCount,
      movieCount,
      seriesCount,
      bookCount,
      totalPagesRead,
      rewatchCount,
      likedCount,
      reviewCount,
      totalReviewWords,
      avgRating,
      ratingBuckets,
      maxRatingBucket,
      sortedGenres,
      maxGenreCount,
      sortedDecades,
      topCreators,
      topTags,
      watchlistCount: watchlist.length,
      watchlistHours,
      userListsCount: userLists.length,
    };
  }, [filteredLogs, getMediaById, watchlist, userLists]);

  const achievements = useMemo(
    () => [
      {
        id: 'first_log',
        title: 'First Cut',
        desc: 'Logged your first title',
        unlocked: stats.totalLogsCount >= 1,
        icon: Film,
      },
      {
        id: 'marathoner',
        title: 'Screen Marathoner',
        desc: 'Over 24 hours of watch time',
        unlocked: Number(stats.hoursWatched) >= 24,
        icon: Clock,
      },
      {
        id: 'binge_master',
        title: 'Series Regular',
        desc: 'Logged 3 or more TV series',
        unlocked: stats.seriesCount >= 3,
        icon: Tv,
      },
      {
        id: 'bookworm',
        title: 'Literary Scholar',
        desc: 'Logged 1 or more books',
        unlocked: stats.bookCount >= 1,
        icon: BookOpen,
      },
      {
        id: 'critic',
        title: 'Critic',
        desc: 'Written 3 or more reviews',
        unlocked: stats.reviewCount >= 3,
        icon: FileText,
      },
      {
        id: 'heart_collector',
        title: 'Hearted',
        desc: 'Liked 5 or more titles',
        unlocked: stats.likedCount >= 5,
        icon: Heart,
      },
      {
        id: 'five_star',
        title: 'Masterpiece',
        desc: 'Awarded a 5.0 star rating',
        unlocked: (stats.ratingBuckets[5.0] || 0) >= 1,
        icon: Star,
      },
      {
        id: 'curator',
        title: 'Curator',
        desc: 'Created a custom collection',
        unlocked: stats.userListsCount >= 1,
        icon: List,
      },
      {
        id: 'backlog',
        title: 'Backlog Keeper',
        desc: 'Saved 3 or more items to Watchlist',
        unlocked: stats.watchlistCount >= 3,
        icon: Bookmark,
      },
    ],
    [stats]
  );

  const unlockedCount = achievements.filter((a) => a.unlocked).length;
  const highestRatedLogs = useMemo(
    () => loggedMediaItems.filter(({ log, media }) => log.rating >= 4.0 && Boolean(media)).slice(0, 6),
    [loggedMediaItems]
  );

  return (
    <div className="space-y-6 pb-8">
      {/* Header & Filters */}
      <section className="cb-panel p-5 sm:p-6 space-y-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <BarChart2 size={18} className="cb-accent-text" />
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-100">
              {user ? `@${user.username}’s Insights` : 'Viewing & Reading Insights'}
            </h1>
          </div>
          <p className="text-xs text-slate-400 max-w-2xl">
            Breakdown of screen time, pages read, genre balance, rating distribution, and milestones.
          </p>
        </div>

        {!user && (
          <div className="p-3 rounded-md bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ShieldAlert size={15} className="text-amber-400 flex-shrink-0" />
              <span>Viewing community activity. Sign in to track your own personal stats.</span>
            </div>
            {onOpenAuthModal && (
              <button
                type="button"
                onClick={onOpenAuthModal}
                className="btn-term btn-term-primary text-xs py-1 px-3 self-start sm:self-auto"
              >
                Sign in
              </button>
            )}
          </div>
        )}

        {/* Filter Toolbar */}
        <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[11px] font-medium text-slate-500">Timeframe</span>
            <div className="inline-flex cb-inset p-0.5 text-xs">
              {(
                [
                  { id: 'all', label: 'All time' },
                  { id: 'year', label: 'This year' },
                  { id: 'month', label: 'This month' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTimeFilter(opt.id)}
                  className={`px-2.5 py-1 rounded transition-colors ${
                    timeFilter === opt.id
                      ? 'bg-[var(--accent)] text-[var(--accent-contrast)] font-semibold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[11px] font-medium text-slate-500">Medium</span>
            <div className="inline-flex cb-inset p-0.5 text-xs">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'movie', label: 'Movies' },
                  { id: 'series', label: 'Series' },
                  { id: 'book', label: 'Books' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTypeFilter(opt.id)}
                  className={`px-2.5 py-1 rounded transition-colors ${
                    typeFilter === opt.id
                      ? 'bg-[var(--accent)] text-[var(--accent-contrast)] font-semibold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="cb-panel p-4 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-slate-400 font-medium">
            <span>Screen Time</span>
            <Clock size={14} className="cb-accent-text" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums cb-accent-text">
            {stats.hoursWatched}
            <span className="text-xs font-normal text-slate-400 ml-1">h</span>
          </div>
          <div className="text-[11px] text-slate-500 font-mono tabular-nums">
            {stats.totalPagesRead > 0
              ? `+ ${stats.totalPagesRead.toLocaleString()} pages`
              : `≈ ${stats.daysWatched} days`}
          </div>
        </div>

        <div className="cb-panel p-4 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-slate-400 font-medium">
            <span>Total Logs</span>
            <Activity size={14} className="cb-accent-text" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-100">
            {stats.totalLogsCount}
          </div>
          <div className="text-[11px] text-slate-500 font-mono tabular-nums flex items-center gap-2">
            <span className="inline-flex items-center gap-0.5"><Film size={10} /> {stats.movieCount}</span>
            <span className="inline-flex items-center gap-0.5"><Tv size={10} /> {stats.seriesCount}</span>
            <span className="inline-flex items-center gap-0.5"><BookOpen size={10} /> {stats.bookCount}</span>
          </div>
        </div>

        <div className="cb-panel p-4 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-slate-400 font-medium">
            <span>Avg Rating</span>
            <Star size={14} className="text-amber-400" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-amber-400">
            {stats.avgRating}
            <span className="text-xs font-normal text-slate-500 ml-1">/ 5</span>
          </div>
          <div>
            <RatingStars rating={Number(stats.avgRating)} size={11} showText={false} />
          </div>
        </div>

        <div className="cb-panel p-4 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-slate-400 font-medium">
            <span>Re-visits</span>
            <RotateCcw size={14} className="cb-accent-text" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-100">
            {stats.rewatchCount}
          </div>
          <div className="text-[11px] text-slate-500 font-mono tabular-nums">
            {stats.totalLogsCount > 0
              ? `${Math.round((stats.rewatchCount / stats.totalLogsCount) * 100)}% of logs`
              : '0% of logs'}
          </div>
        </div>

        <div className="cb-panel p-4 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-slate-400 font-medium">
            <span>Reviews</span>
            <FileText size={14} className="cb-accent-text" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-100">
            {stats.reviewCount}
          </div>
          <div className="text-[11px] text-slate-500 font-mono tabular-nums">
            {stats.totalReviewWords.toLocaleString()} words
          </div>
        </div>

        <div className="cb-panel p-4 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-slate-400 font-medium">
            <span>Backlog</span>
            <Bookmark size={14} className="text-rose-400" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-rose-400">
            {stats.watchlistHours}
            <span className="text-xs font-normal text-slate-400 ml-1">h</span>
          </div>
          <div className="text-[11px] text-slate-500 font-mono tabular-nums">
            {stats.watchlistCount} saved
          </div>
        </div>
      </div>

      {/* Genres & Rating Histogram */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="cb-panel p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
            <h2 className="text-sm font-bold text-slate-100 flex items-center gap-2">
              <PieChart size={15} className="cb-accent-text" /> Genre Breakdown
            </h2>
            <span className="text-[11px] text-slate-500">Top genres</span>
          </div>

          {stats.sortedGenres.length === 0 ? (
            <p className="text-slate-500 text-xs py-8 text-center">
              No genre data in the current filter yet.
            </p>
          ) : (
            <div className="space-y-3">
              {stats.sortedGenres.slice(0, 7).map((genre) => (
                <div key={genre.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-200">{genre.name}</span>
                    <span className="text-slate-400 font-mono tabular-nums text-[11px]">
                      {genre.count} ({genre.percentage}%)
                    </span>
                  </div>
                  <div className="w-full bg-[var(--bg-inset)] h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-[var(--accent)] h-full rounded-full transition-all duration-300"
                      style={{ width: `${Math.max(6, Math.round((genre.count / stats.maxGenreCount) * 100))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="cb-panel p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
            <h2 className="text-sm font-bold text-slate-100 flex items-center gap-2">
              <BarChart2 size={15} className="cb-accent-text" /> Rating Spread
            </h2>
            <span className="text-xs font-mono tabular-nums text-amber-400 font-semibold">
              Avg {stats.avgRating} ★
            </span>
          </div>

          <div className="flex items-end justify-between gap-1.5 h-36 pt-5 px-1 border-b border-[var(--border-subtle)]">
            {Object.entries(stats.ratingBuckets).map(([ratingKey, count]) => {
              const ratingVal = parseFloat(ratingKey);
              const countNum = Number(count);
              const heightPercent =
                countNum > 0 ? Math.max(12, Math.round((countNum / stats.maxRatingBucket) * 100)) : 4;

              return (
                <div key={ratingKey} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end group">
                  <span className="text-[10px] font-mono tabular-nums text-slate-300 font-semibold opacity-0 group-hover:opacity-100 transition-opacity">
                    {countNum}
                  </span>
                  <div className="w-full h-full flex items-end justify-center">
                    <div
                      className={`w-full max-w-[24px] rounded-t transition-all duration-200 ${
                        countNum === 0
                          ? 'bg-slate-800/70'
                          : ratingVal >= 4.0
                          ? 'bg-[var(--accent)]'
                          : ratingVal >= 2.5
                          ? 'bg-amber-400'
                          : 'bg-rose-500'
                      }`}
                      style={{ height: `${heightPercent}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-slate-500 font-mono tabular-nums">{ratingVal}</span>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span className="text-rose-400">0.5–2.0 Harsh</span>
            <span className="text-amber-400">2.5–3.5 Solid</span>
            <span className="cb-accent-text font-medium">4.0–5.0 Favorite</span>
          </div>
        </section>
      </div>

      {/* Decades & Top Creators */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="cb-panel p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
            <h2 className="text-sm font-bold text-slate-100 flex items-center gap-2">
              <Calendar size={15} className="cb-accent-text" /> Release Eras
            </h2>
            <span className="text-[11px] text-slate-500">By decade</span>
          </div>

          {stats.sortedDecades.length === 0 ? (
            <p className="text-slate-500 text-xs py-6 text-center">No release year data yet.</p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {stats.sortedDecades.map(([decade, count]) => (
                <div key={decade} className="cb-inset p-3 space-y-0.5">
                  <div className="text-xs font-mono font-semibold cb-accent-text">{decade}</div>
                  <div className="text-base font-bold font-mono tabular-nums text-slate-100">
                    {count} <span className="text-xs font-sans font-normal text-slate-400">titles</span>
                  </div>
                  <div className="text-[11px] font-mono tabular-nums text-slate-500">
                    {stats.totalLogsCount > 0 ? `${Math.round((count / stats.totalLogsCount) * 100)}%` : '0%'}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="cb-panel p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
            <h2 className="text-sm font-bold text-slate-100 flex items-center gap-2">
              <User size={15} className="cb-accent-text" /> Top Directors &amp; Authors
            </h2>
            <span className="text-[11px] text-slate-500">Most logged</span>
          </div>

          {stats.topCreators.length === 0 ? (
            <p className="text-slate-500 text-xs py-6 text-center">No creator data logged yet.</p>
          ) : (
            <div className="space-y-2">
              {stats.topCreators.map((creator, idx) => (
                <div
                  key={creator.name}
                  className="cb-inset px-3 py-2.5 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-mono tabular-nums font-bold cb-accent-text">#{idx + 1}</span>
                    <span className="font-semibold text-slate-100 truncate">{creator.name}</span>
                  </div>
                  <div className="flex items-center gap-3 font-mono tabular-nums flex-shrink-0">
                    <span className="text-slate-400">{creator.count} logged</span>
                    <span className="text-amber-400 font-semibold">{creator.avgRating} ★</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Frequent Tags */}
      {stats.topTags.length > 0 && (
        <section className="cb-panel p-4 flex items-center gap-3 flex-wrap">
          <span className="text-xs font-semibold text-slate-300 inline-flex items-center gap-1.5">
            <Tag size={13} className="cb-accent-text" /> Frequent tags
          </span>
          <div className="flex flex-wrap gap-2">
            {stats.topTags.map(([tag, count]) => (
              <span
                key={tag}
                className="px-2.5 py-0.5 cb-inset text-xs font-mono text-slate-300"
              >
                #{tag} <span className="cb-accent-text font-semibold tabular-nums">({count})</span>
              </span>
            ))}
          </div>
        </section>
      )}

      {/* Achievements Preview */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-100 flex items-center gap-2">
            <Award size={16} className="cb-accent-text" />
            Milestones
            <span className="text-xs font-mono tabular-nums font-normal text-slate-400">
              {unlockedCount} / {achievements.length}
            </span>
          </h2>
          {onOpenAchievements && (
            <button
              type="button"
              onClick={onOpenAchievements}
              className="text-xs font-medium cb-accent-text hover:underline inline-flex items-center gap-1"
            >
              All achievements <ArrowRight size={13} />
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {achievements.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.id}
                className={`cb-panel p-4 flex items-start justify-between gap-3 transition-colors ${
                  item.unlocked ? 'border-[var(--accent-border)]' : 'opacity-60'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className={`p-2 rounded-md border flex-shrink-0 ${
                      item.unlocked
                        ? 'cb-accent-soft border-[var(--accent-border)]'
                        : 'bg-[var(--bg-inset)] border-[var(--border-subtle)] text-slate-500'
                    }`}
                  >
                    <Icon size={15} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-xs font-semibold text-slate-100">{item.title}</h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">{item.desc}</p>
                  </div>
                </div>

                {item.unlocked && (
                  <CheckCircle2 size={15} className="cb-accent-text flex-shrink-0 mt-0.5" />
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Highest Rated Logs */}
      {highestRatedLogs.length > 0 && (
        <section className="space-y-3 pt-2">
          <h2 className="text-sm font-bold text-slate-100 flex items-center gap-2">
            <Sparkles size={15} className="text-amber-400" /> Highest-Rated Logs
          </h2>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {highestRatedLogs.map(({ log, media }) => {
              if (!media) return null;
              return (
                <button
                  key={log.id}
                  type="button"
                  onClick={() => onSelectMedia(media)}
                  className="text-left group space-y-2 focus-visible:outline-none"
                >
                  <div className="aspect-[2/3] rounded-md overflow-hidden border border-[var(--border-subtle)] group-hover:border-[var(--accent-border)] transition-colors bg-[var(--bg-inset)]">
                    <img
                      src={media.posterUrl}
                      alt={media.title}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-xs font-semibold text-slate-100 truncate group-hover:text-[var(--accent)] transition-colors">
                      {media.title}
                    </p>
                    <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono tabular-nums">
                      <span>{media.year}</span>
                      <RatingStars rating={log.rating} size={10} showText={true} />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
