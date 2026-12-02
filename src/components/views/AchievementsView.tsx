import React, { useState, useMemo } from 'react';
import { useMedia } from '../../context/MediaContext';
import { useAuth } from '../../context/AuthContext';
import { MediaItem } from '../../types';
import {
  Award,
  Trophy,
  CheckCircle2,
  Lock,
  Sparkles,
  Zap,
  Film,
  Tv,
  BookOpen,
  Clock,
  Heart,
  Star,
  FileText,
  Tag,
  List,
  Bookmark,
  Calendar,
  Flame,
  Shield,
  Layers,
  ShieldAlert,
} from 'lucide-react';

interface AchievementsViewProps {
  onSelectMedia: (media: MediaItem) => void;
  onOpenAuthModal?: () => void;
}

export interface Achievement {
  id: string;
  title: string;
  category: 'volume' | 'genre' | 'journaling' | 'curation';
  categoryLabel: string;
  desc: string;
  points: number;
  icon: React.ElementType;
  currentValue: number;
  targetValue: number;
  unit: string;
  unlocked: boolean;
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

export const AchievementsView: React.FC<AchievementsViewProps> = ({
  onOpenAuthModal,
}) => {
  const { logs, watchlist, userLists, getMediaById } = useMedia();
  const { user } = useAuth();

  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'unlocked' | 'locked'>('all');

  const userLogs = useMemo(() => {
    if (!user) return logs;
    return logs.filter((l) => l.userId === user.id || l.userName === user.username);
  }, [logs, user]);

  const metrics = useMemo(() => {
    let totalMinutes = 0;
    let movieCount = 0;
    let seriesCount = 0;
    let bookCount = 0;
    let rewatchCount = 0;
    let likedCount = 0;
    let reviewCount = 0;
    let totalReviewWords = 0;
    let hasFiveStar = false;
    let hasLowRating = false;
    let taggedCount = 0;
    let pre1980Count = 0;
    let retroCount = 0;
    let recentReleaseCount = 0;
    let actionCount = 0;
    let sciFiCount = 0;
    let comedyCount = 0;

    const uniqueGenres = new Set<string>();
    const uniqueDecades = new Set<number>();
    const dateCounts: Record<string, number> = {};

    for (const log of userLogs) {
      const media = getMediaById(log.mediaId);
      if (log.mediaType !== 'book') {
        totalMinutes += parseRuntimeMinutes(media?.runtime, log.mediaType);
      }

      if (log.mediaType === 'movie') movieCount++;
      else if (log.mediaType === 'series') seriesCount++;
      else if (log.mediaType === 'book') bookCount++;

      if (log.rewatch) rewatchCount++;
      if (log.liked) likedCount++;

      if (log.review && log.review.trim()) {
        reviewCount++;
        totalReviewWords += log.review.trim().split(/\s+/).length;
      }

      if (log.rating >= 5.0) hasFiveStar = true;
      if (log.rating <= 2.0) hasLowRating = true;
      if (log.tags && log.tags.length > 0) taggedCount++;

      const dStr = log.watchedDate || log.createdAt.split('T')[0];
      if (dStr) {
        dateCounts[dStr] = (dateCounts[dStr] || 0) + 1;
      }

      const year = media?.year || log.mediaYear;
      if (year) {
        if (year < 1980) pre1980Count++;
        if (year >= 1980 && year <= 1999) retroCount++;
        if (year >= 2024) recentReleaseCount++;
        uniqueDecades.add(Math.floor(year / 10) * 10);
      }

      if (media?.genres) {
        for (const g of media.genres) {
          uniqueGenres.add(g);
          const lowerG = g.toLowerCase();
          if (lowerG.includes('action')) actionCount++;
          if (lowerG.includes('sci-fi') || lowerG.includes('science fiction')) sciFiCount++;
          if (lowerG.includes('comedy')) comedyCount++;
        }
      }
    }

    return {
      totalLogs: userLogs.length,
      totalHours: Math.floor(totalMinutes / 60),
      movieCount,
      seriesCount,
      bookCount,
      rewatchCount,
      likedCount,
      reviewCount,
      totalReviewWords,
      hasFiveStar,
      hasLowRating,
      taggedCount,
      pre1980Count,
      retroCount,
      recentReleaseCount,
      actionCount,
      sciFiCount,
      comedyCount,
      uniqueGenresCount: uniqueGenres.size,
      uniqueDecadesCount: uniqueDecades.size,
      maxTitlesInOneDay: Math.max(...Object.values(dateCounts), 0),
      watchlistCount: watchlist.length,
      userListsCount: userLists.length,
    };
  }, [userLogs, getMediaById, watchlist, userLists]);

  const achievements: Achievement[] = useMemo(() => {
    const m = metrics;
    return [
      // Volume & Screen Time
      {
        id: 'first_cut',
        title: 'First Cut',
        category: 'volume',
        categoryLabel: 'Volume',
        desc: 'Log your very first film, series, or book',
        points: 10,
        icon: Film,
        currentValue: m.totalLogs,
        targetValue: 1,
        unit: 'logs',
        unlocked: m.totalLogs >= 1,
      },
      {
        id: 'film_buff',
        title: 'Avid Tracker',
        category: 'volume',
        categoryLabel: 'Volume',
        desc: 'Log 10 titles into your diary',
        points: 25,
        icon: Film,
        currentValue: m.totalLogs,
        targetValue: 10,
        unit: 'logs',
        unlocked: m.totalLogs >= 10,
      },
      {
        id: 'cinephile',
        title: 'Cinephile',
        category: 'volume',
        categoryLabel: 'Volume',
        desc: 'Log 25 titles into your diary',
        points: 50,
        icon: Flame,
        currentValue: m.totalLogs,
        targetValue: 25,
        unit: 'logs',
        unlocked: m.totalLogs >= 25,
      },
      {
        id: 'silver_screen',
        title: 'Silver Screen Legend',
        category: 'volume',
        categoryLabel: 'Volume',
        desc: 'Log 50 titles into your diary',
        points: 100,
        icon: Trophy,
        currentValue: m.totalLogs,
        targetValue: 50,
        unit: 'logs',
        unlocked: m.totalLogs >= 50,
      },
      {
        id: 'marathon_24h',
        title: '24-Hour Marathon',
        category: 'volume',
        categoryLabel: 'Volume',
        desc: 'Accumulate 24 hours of total screen time',
        points: 40,
        icon: Clock,
        currentValue: m.totalHours,
        targetValue: 24,
        unit: 'hours',
        unlocked: m.totalHours >= 24,
      },
      {
        id: 'screen_addict_100h',
        title: 'Century Watchman',
        category: 'volume',
        categoryLabel: 'Volume',
        desc: 'Accumulate 100 hours of total screen time',
        points: 120,
        icon: Clock,
        currentValue: m.totalHours,
        targetValue: 100,
        unit: 'hours',
        unlocked: m.totalHours >= 100,
      },
      {
        id: 'binge_master',
        title: 'Series Devotee',
        category: 'volume',
        categoryLabel: 'Volume',
        desc: 'Log 5 or more TV series',
        points: 35,
        icon: Tv,
        currentValue: m.seriesCount,
        targetValue: 5,
        unit: 'series',
        unlocked: m.seriesCount >= 5,
      },
      {
        id: 'literary_scholar',
        title: 'Literary Scholar',
        category: 'volume',
        categoryLabel: 'Volume',
        desc: 'Log 3 or more books in your reading diary',
        points: 35,
        icon: BookOpen,
        currentValue: m.bookCount,
        targetValue: 3,
        unit: 'books',
        unlocked: m.bookCount >= 3,
      },
      {
        id: 'double_feature',
        title: 'Double Feature',
        category: 'volume',
        categoryLabel: 'Volume',
        desc: 'Log 2 or more titles on a single day',
        points: 20,
        icon: Zap,
        currentValue: m.maxTitlesInOneDay,
        targetValue: 2,
        unit: 'titles/day',
        unlocked: m.maxTitlesInOneDay >= 2,
      },
      {
        id: 'rewatch_royalty',
        title: 'Re-watch Royalty',
        category: 'volume',
        categoryLabel: 'Volume',
        desc: 'Mark 3 or more logged titles as re-watches or re-reads',
        points: 30,
        icon: Layers,
        currentValue: m.rewatchCount,
        targetValue: 3,
        unit: 're-visits',
        unlocked: m.rewatchCount >= 3,
      },

      // Genres & Eras
      {
        id: 'genre_polymath',
        title: 'Genre Polymath',
        category: 'genre',
        categoryLabel: 'Genres & Eras',
        desc: 'Log titles spanning at least 5 different genres',
        points: 45,
        icon: Sparkles,
        currentValue: m.uniqueGenresCount,
        targetValue: 5,
        unit: 'genres',
        unlocked: m.uniqueGenresCount >= 5,
      },
      {
        id: 'action_hero',
        title: 'Action Hero',
        category: 'genre',
        categoryLabel: 'Genres & Eras',
        desc: 'Log 3 or more Action titles',
        points: 25,
        icon: Zap,
        currentValue: m.actionCount,
        targetValue: 3,
        unit: 'titles',
        unlocked: m.actionCount >= 3,
      },
      {
        id: 'sci_fi_explorer',
        title: 'Sci-Fi Explorer',
        category: 'genre',
        categoryLabel: 'Genres & Eras',
        desc: 'Log 3 or more Science Fiction titles',
        points: 25,
        icon: Shield,
        currentValue: m.sciFiCount,
        targetValue: 3,
        unit: 'titles',
        unlocked: m.sciFiCount >= 3,
      },
      {
        id: 'laughter_therapy',
        title: 'Comedy Regular',
        category: 'genre',
        categoryLabel: 'Genres & Eras',
        desc: 'Log 3 or more Comedy titles',
        points: 25,
        icon: Sparkles,
        currentValue: m.comedyCount,
        targetValue: 3,
        unit: 'titles',
        unlocked: m.comedyCount >= 3,
      },
      {
        id: 'classic_connoisseur',
        title: 'Classic Connoisseur',
        category: 'genre',
        categoryLabel: 'Genres & Eras',
        desc: 'Log a classic released before 1980',
        points: 40,
        icon: Calendar,
        currentValue: m.pre1980Count,
        targetValue: 1,
        unit: 'classics',
        unlocked: m.pre1980Count >= 1,
      },
      {
        id: 'retro_nostalgia',
        title: 'Retro Specialist',
        category: 'genre',
        categoryLabel: 'Genres & Eras',
        desc: 'Log a title released in the 1980s or 1990s',
        points: 30,
        icon: Calendar,
        currentValue: m.retroCount,
        targetValue: 1,
        unit: 'titles',
        unlocked: m.retroCount >= 1,
      },
      {
        id: 'fresh_premiere',
        title: 'Fresh Premiere',
        category: 'genre',
        categoryLabel: 'Genres & Eras',
        desc: 'Log a modern release from 2024 or later',
        points: 20,
        icon: Flame,
        currentValue: m.recentReleaseCount,
        targetValue: 1,
        unit: 'new releases',
        unlocked: m.recentReleaseCount >= 1,
      },
      {
        id: 'time_traveler',
        title: 'Chrono Traveler',
        category: 'genre',
        categoryLabel: 'Genres & Eras',
        desc: 'Log titles spanning at least 3 distinct decades',
        points: 50,
        icon: Calendar,
        currentValue: m.uniqueDecadesCount,
        targetValue: 3,
        unit: 'decades',
        unlocked: m.uniqueDecadesCount >= 3,
      },

      // Reviews & Ratings
      {
        id: 'film_critic',
        title: 'First Review',
        category: 'journaling',
        categoryLabel: 'Reviews',
        desc: 'Write your first written review',
        points: 15,
        icon: FileText,
        currentValue: m.reviewCount,
        targetValue: 1,
        unit: 'reviews',
        unlocked: m.reviewCount >= 1,
      },
      {
        id: 'ebert_heir',
        title: 'Seasoned Critic',
        category: 'journaling',
        categoryLabel: 'Reviews',
        desc: 'Write 5 or more reviews',
        points: 60,
        icon: FileText,
        currentValue: m.reviewCount,
        targetValue: 5,
        unit: 'reviews',
        unlocked: m.reviewCount >= 5,
      },
      {
        id: 'wordsmith',
        title: 'Wordsmith',
        category: 'journaling',
        categoryLabel: 'Reviews',
        desc: 'Write 300+ total words across your reviews',
        points: 45,
        icon: FileText,
        currentValue: m.totalReviewWords,
        targetValue: 300,
        unit: 'words',
        unlocked: m.totalReviewWords >= 300,
      },
      {
        id: 'perfectionist',
        title: 'Masterpiece',
        category: 'journaling',
        categoryLabel: 'Reviews',
        desc: 'Award a 5.0 star rating',
        points: 25,
        icon: Star,
        currentValue: m.hasFiveStar ? 1 : 0,
        targetValue: 1,
        unit: 'rating',
        unlocked: m.hasFiveStar,
      },
      {
        id: 'harsh_judge',
        title: 'Harsh Judge',
        category: 'journaling',
        categoryLabel: 'Reviews',
        desc: 'Award a rating of 2.0 stars or lower',
        points: 20,
        icon: Star,
        currentValue: m.hasLowRating ? 1 : 0,
        targetValue: 1,
        unit: 'rating',
        unlocked: m.hasLowRating,
      },
      {
        id: 'tag_architect',
        title: 'Tag Architect',
        category: 'journaling',
        categoryLabel: 'Reviews',
        desc: 'Add tags to 3 or more diary entries',
        points: 30,
        icon: Tag,
        currentValue: m.taggedCount,
        targetValue: 3,
        unit: 'tagged logs',
        unlocked: m.taggedCount >= 3,
      },
      {
        id: 'heart_collector',
        title: 'Hearted',
        category: 'journaling',
        categoryLabel: 'Reviews',
        desc: 'Like 5 or more titles',
        points: 30,
        icon: Heart,
        currentValue: m.likedCount,
        targetValue: 5,
        unit: 'likes',
        unlocked: m.likedCount >= 5,
      },

      // Curation & Lists
      {
        id: 'collection_curator',
        title: 'Collection Curator',
        category: 'curation',
        categoryLabel: 'Curation',
        desc: 'Create at least 1 custom collection',
        points: 30,
        icon: List,
        currentValue: m.userListsCount,
        targetValue: 1,
        unit: 'lists',
        unlocked: m.userListsCount >= 1,
      },
      {
        id: 'playlist_architect',
        title: 'List Architect',
        category: 'curation',
        categoryLabel: 'Curation',
        desc: 'Create 3 or more custom collections',
        points: 75,
        icon: List,
        currentValue: m.userListsCount,
        targetValue: 3,
        unit: 'lists',
        unlocked: m.userListsCount >= 3,
      },
      {
        id: 'backlog_king',
        title: 'Backlog Builder',
        category: 'curation',
        categoryLabel: 'Curation',
        desc: 'Save 5 or more titles to your watchlist',
        points: 25,
        icon: Bookmark,
        currentValue: m.watchlistCount,
        targetValue: 5,
        unit: 'items',
        unlocked: m.watchlistCount >= 5,
      },
      {
        id: 'vault_keeper',
        title: 'Vault Keeper',
        category: 'curation',
        categoryLabel: 'Curation',
        desc: 'Save 15 or more titles to your watchlist',
        points: 60,
        icon: Bookmark,
        currentValue: m.watchlistCount,
        targetValue: 15,
        unit: 'items',
        unlocked: m.watchlistCount >= 15,
      },
    ];
  }, [metrics]);

  const totalUnlockedPoints = useMemo(
    () => achievements.filter((a) => a.unlocked).reduce((acc, a) => acc + a.points, 0),
    [achievements]
  );
  const maxPoints = useMemo(
    () => achievements.reduce((acc, a) => acc + a.points, 0),
    [achievements]
  );

  const unlockedCount = achievements.filter((a) => a.unlocked).length;
  const progressPercent = Math.round((unlockedCount / achievements.length) * 100);

  const userRank = useMemo(() => {
    if (totalUnlockedPoints >= 800) return { title: 'Grandmaster', level: 5 };
    if (totalUnlockedPoints >= 500) return { title: 'Master Curator', level: 4 };
    if (totalUnlockedPoints >= 250) return { title: 'Senior Critic', level: 3 };
    if (totalUnlockedPoints >= 100) return { title: 'Enthusiast', level: 2 };
    return { title: 'Newcomer', level: 1 };
  }, [totalUnlockedPoints]);

  const filteredAchievements = useMemo(
    () =>
      achievements.filter((item) => {
        if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
        if (statusFilter === 'unlocked' && !item.unlocked) return false;
        if (statusFilter === 'locked' && item.unlocked) return false;
        return true;
      }),
    [achievements, categoryFilter, statusFilter]
  );

  return (
    <div className="space-y-6 pb-8">
      {/* Banner */}
      <section className="cb-panel p-5 sm:p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Award size={18} className="cb-accent-text" />
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-100">
                {user ? `@${user.username}’s Achievements` : 'Achievements'}
              </h1>
            </div>
            <p className="text-xs text-slate-400 max-w-xl">
              Track watching, reading, reviewing, and curation milestones as you grow your diary.
            </p>
          </div>

          <div className="cb-inset px-4 py-3 flex items-center gap-3.5 border border-[var(--accent-border)] flex-shrink-0">
            <Trophy size={24} className="text-amber-400 flex-shrink-0" />
            <div>
              <div className="text-[11px] text-slate-400 font-medium">Level {userRank.level}</div>
              <div className="text-sm font-bold text-slate-100">{userRank.title}</div>
              <div className="text-[11px] font-mono tabular-nums cb-accent-text font-semibold">
                {totalUnlockedPoints} / {maxPoints} XP
              </div>
            </div>
          </div>
        </div>

        {!user && (
          <div className="p-3 rounded-md bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ShieldAlert size={15} className="text-amber-400 flex-shrink-0" />
              <span>Sign in to save your personal achievements and XP progress.</span>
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

        {/* Progress Bar */}
        <div className="space-y-2 pt-3 border-t border-[var(--border-subtle)]">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-300">
              Overall progress{' '}
              <span className="font-mono tabular-nums cb-accent-text font-semibold ml-1">
                {unlockedCount} / {achievements.length} ({progressPercent}%)
              </span>
            </span>
            <span className="font-mono tabular-nums text-slate-400">
              {totalUnlockedPoints} XP earned
            </span>
          </div>
          <div className="w-full bg-[var(--bg-inset)] h-2.5 rounded-full overflow-hidden">
            <div
              className="bg-[var(--accent)] h-full rounded-full transition-all duration-500"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </section>

      {/* Filter Bar */}
      <div className="cb-panel p-3 flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-1 flex-wrap">
          {[
            { id: 'all', label: `All (${achievements.length})` },
            { id: 'volume', label: 'Volume' },
            { id: 'genre', label: 'Genres & Eras' },
            { id: 'journaling', label: 'Reviews' },
            { id: 'curation', label: 'Curation' },
          ].map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryFilter(cat.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                categoryFilter === cat.id
                  ? 'bg-[var(--accent)] text-[var(--accent-contrast)] font-semibold'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-[var(--bg-surface-elevated)]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="inline-flex cb-inset p-0.5 text-xs ml-auto">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'unlocked', label: `Unlocked (${unlockedCount})` },
              { id: 'locked', label: `Locked (${achievements.length - unlockedCount})` },
            ] as const
          ).map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setStatusFilter(st.id)}
              className={`px-2.5 py-1 rounded transition-colors ${
                statusFilter === st.id
                  ? 'bg-[var(--bg-surface-elevated)] text-slate-100 font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      {/* Achievement Grid */}
      {filteredAchievements.length === 0 ? (
        <div className="cb-panel p-10 text-center text-slate-500 space-y-2 border-dashed">
          <Award size={24} className="mx-auto text-slate-600" />
          <p className="text-xs">No achievements match your current filter.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredAchievements.map((item) => {
            const Icon = item.icon;
            const pct = Math.min(100, Math.round((item.currentValue / item.targetValue) * 100));

            return (
              <article
                key={item.id}
                className={`cb-panel p-4 flex flex-col justify-between gap-4 transition-colors ${
                  item.unlocked ? 'border-[var(--accent-border)]' : 'opacity-80'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`p-2 rounded-md border flex-shrink-0 ${
                          item.unlocked
                            ? 'cb-accent-soft border-[var(--accent-border)]'
                            : 'bg-[var(--bg-inset)] border-[var(--border-subtle)] text-slate-500'
                        }`}
                      >
                        <Icon size={16} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[11px] text-slate-500">{item.categoryLabel}</div>
                        <h3 className="text-sm font-bold text-slate-100 truncate">{item.title}</h3>
                      </div>
                    </div>

                    {item.unlocked ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold cb-accent-text flex-shrink-0">
                        <CheckCircle2 size={13} /> Done
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 flex-shrink-0">
                        <Lock size={12} /> Locked
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-400 leading-relaxed">{item.desc}</p>
                </div>

                <div className="space-y-1.5 pt-3 border-t border-[var(--border-subtle)]">
                  <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                    <span className={item.unlocked ? 'cb-accent-text font-semibold' : 'text-slate-500'}>
                      {Math.min(item.currentValue, item.targetValue)} / {item.targetValue} {item.unit}
                    </span>
                    <span className="text-amber-400 font-semibold">+{item.points} XP</span>
                  </div>
                  <div className="w-full bg-[var(--bg-inset)] h-1.5 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        item.unlocked ? 'bg-[var(--accent)]' : 'bg-slate-600'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
