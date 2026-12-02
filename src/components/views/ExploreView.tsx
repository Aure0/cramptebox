import React, { useState, useEffect, useMemo } from 'react';
import { useMedia } from '../../context/MediaContext';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { LogEntry, MediaItem } from '../../types';
import { MediaCard } from '../MediaCard';
import { RatingStars } from '../RatingStars';
import {
  fetchNowPlayingInFrance,
  fetchUpcomingInFrance,
  fetchUpcomingSeries,
  hasTmdbApiKey,
  getLastTmdbError,
} from '../../services/tmdb';
import {
  Film,
  Tv,
  Calendar,
  Clock,
  ThumbsUp,
  BookOpen,
  KeyRound,
  Pencil,
  PlayCircle,
} from 'lucide-react';

interface ExploreViewProps {
  onSelectMedia: (media: MediaItem) => void;
  onQuickLog: (media: MediaItem) => void;
  onEditLog?: (log: LogEntry) => void;
  onOpenTmdbKeyModal?: () => void;
  tmdbKeyVersion?: number;
  searchQuery?: string;
  onSetSearchQuery?: (query: string) => void;
  onOpenBooksView?: () => void;
}

const PosterSkeletonGrid: React.FC<{ count?: number }> = ({ count = 6 }) => (
  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
    {Array.from({ length: count }).map((_, idx) => (
      <div key={idx} className="cb-panel p-2 space-y-2.5">
        <div className="w-full aspect-[2/3] rounded bg-white/[0.04] animate-pulse" />
        <div className="space-y-1.5 px-0.5">
          <div className="h-3.5 w-3/4 rounded bg-white/[0.06]" />
          <div className="h-3 w-1/2 rounded bg-white/[0.04]" />
        </div>
      </div>
    ))}
  </div>
);

export const ExploreView: React.FC<ExploreViewProps> = ({
  onSelectMedia,
  onQuickLog,
  onEditLog,
  onOpenTmdbKeyModal,
  tmdbKeyVersion = 0,
  searchQuery,
  onSetSearchQuery,
  onOpenBooksView,
}) => {
  const { logs, toggleLikeLog, registerMediaItems, getMediaById } = useMedia();
  const { user } = useAuth();
  const { lang, tmdbLanguage, t } = useLanguage();
  const isFr = lang === 'fr';

  const [activeTab, setActiveTab] = useState<
    'all' | 'now_playing' | 'upcoming_movies' | 'upcoming_series'
  >('all');
  const [nowPlayingFrance, setNowPlayingFrance] = useState<MediaItem[]>([]);
  const [upcomingFrance, setUpcomingFrance] = useState<MediaItem[]>([]);
  const [upcomingSeries, setUpcomingSeries] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState<boolean>(() => hasTmdbApiKey());
  const [keyInvalid, setKeyInvalid] = useState<boolean>(false);

  const keyConfigured = hasTmdbApiKey() && !keyInvalid;

  useEffect(() => {
    if (searchQuery && onSetSearchQuery) {
      onSetSearchQuery('');
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    if (!hasTmdbApiKey()) {
      setNowPlayingFrance([]);
      setUpcomingFrance([]);
      setUpcomingSeries([]);
      setKeyInvalid(false);
      setLoading(false);
      return;
    }

    setLoading(true);
    setKeyInvalid(false);

    async function loadExploreData() {
      try {
        const [nowPlaying, upcomingMovies, seriesData] = await Promise.all([
          fetchNowPlayingInFrance(18),
          fetchUpcomingInFrance(18),
          fetchUpcomingSeries(12),
        ]);

        if (isMounted) {
          setNowPlayingFrance(nowPlaying);
          setUpcomingFrance(upcomingMovies);
          setUpcomingSeries(seriesData);
          setKeyInvalid(getLastTmdbError() === 'invalid');
          registerMediaItems([...nowPlaying, ...upcomingMovies, ...seriesData]);
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadExploreData();
    return () => {
      isMounted = false;
    };
  }, [registerMediaItems, tmdbLanguage, tmdbKeyVersion]);

  // Deduplicated active "Currently Reading" books & "Currently Watching" TV series
  const inProgressEntries = useMemo(() => {
    const scopedLogs = user ? logs.filter((l) => l.userId === user.id) : logs;
    const seen = new Set<string>();
    const active: LogEntry[] = [];

    for (const entry of scopedLogs) {
      if (seen.has(entry.mediaId)) continue;
      const isReading = entry.readingStatus === 'currently_reading';
      const isWatching = entry.watchStatus === 'watching';
      if (isReading || isWatching) {
        seen.add(entry.mediaId);
        active.push(entry);
      }
      if (active.length >= 6) break;
    }

    return active;
  }, [logs, user]);

  const endingSoonCount = nowPlayingFrance.filter((m) => m.isEndingSoonInTheaters).length;
  const totalLoaded =
    nowPlayingFrance.length + upcomingFrance.length + upcomingSeries.length;

  const filterTabs = [
    { id: 'all', label: t('explore.allReleases') },
    { id: 'now_playing', label: `${t('explore.nowPlayingTab')} (${nowPlayingFrance.length || 18})` },
    { id: 'upcoming_movies', label: `${t('explore.upcomingFilmsTab')} (${upcomingFrance.length || 18})` },
    { id: 'upcoming_series', label: `${t('explore.upcomingSeriesTab')} (${upcomingSeries.length || 12})` },
  ] as const;

  return (
    <div className="space-y-8 pb-12">
      {/* Editorial Hero Header */}
      <section className="cb-panel p-6 sm:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <p className="text-xs font-medium text-slate-400 tracking-wide">
              {t('explore.eyebrow')}
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-50 tracking-tight [text-wrap:balance]">
              {t('explore.title')}
            </h1>
            <p className="text-sm text-slate-400 leading-relaxed">
              {t('explore.subtitle')}
            </p>
          </div>

          {onOpenBooksView && (
            <button
              type="button"
              onClick={onOpenBooksView}
              className="btn-term text-xs py-2 px-3.5 self-start lg:self-end shrink-0"
            >
              <BookOpen size={14} className="cb-accent-text" />
              <span>{t('explore.browseBooks')}</span>
            </button>
          )}
        </div>

        {/* Real Live Summary Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-[var(--border-subtle)]">
          <div className="cb-inset px-3.5 py-2.5">
            <div className="text-[11px] text-slate-400 font-medium">{t('explore.inTheaters')}</div>
            <div className="mt-0.5 font-mono tabular-nums text-lg font-bold text-slate-100">
              {!keyConfigured || loading ? '—' : nowPlayingFrance.length}
            </div>
          </div>
          <div className="cb-inset px-3.5 py-2.5">
            <div className="text-[11px] text-slate-400 font-medium">{t('explore.leavingSoon')}</div>
            <div className="mt-0.5 font-mono tabular-nums text-lg font-bold text-amber-400">
              {!keyConfigured || loading ? '—' : endingSoonCount}
            </div>
          </div>
          <div className="cb-inset px-3.5 py-2.5">
            <div className="text-[11px] text-slate-400 font-medium">{t('explore.upcomingReleases')}</div>
            <div className="mt-0.5 font-mono tabular-nums text-lg font-bold text-slate-100">
              {!keyConfigured || loading ? '—' : upcomingFrance.length}
            </div>
          </div>
          <div className="cb-inset px-3.5 py-2.5">
            <div className="text-[11px] text-slate-400 font-medium">{t('explore.returningSeries')}</div>
            <div className="mt-0.5 font-mono tabular-nums text-lg font-bold cb-accent-text">
              {!keyConfigured || loading ? '—' : upcomingSeries.length}
            </div>
          </div>
        </div>
      </section>

      {/* Currently Reading & Watching Shelf */}
      {inProgressEntries.length > 0 && (
        <section className="space-y-3.5">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
            <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
              <PlayCircle size={16} className="cb-accent-text" />
              <span>{t('explore.inProgress')}</span>
            </h2>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {inProgressEntries.length} {isFr ? 'en cours' : 'active'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {inProgressEntries.map((entry) => {
              const item = getMediaById(entry.mediaId);
              const isBook = entry.mediaType === 'book' || entry.readingStatus === 'currently_reading';
              const totalP = entry.totalPages || item?.pageCount || 0;
              const readP = entry.pagesRead || 0;
              const pct = totalP > 0 ? Math.min(100, Math.round((readP / totalP) * 100)) : 0;
              const canEdit = Boolean(onEditLog && user && user.id === entry.userId);

              return (
                <div
                  key={entry.id}
                  className="cb-panel p-3.5 flex items-start gap-3.5 hover:border-[var(--border-strong)] transition-colors"
                >
                  <img
                    src={item?.posterUrl || entry.mediaPoster}
                    alt={entry.mediaTitle}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    onClick={() => item && onSelectMedia(item)}
                    className={`w-12 h-[72px] rounded object-cover border border-[var(--border-subtle)] shrink-0 ${
                      item ? 'cursor-pointer' : ''
                    }`}
                  />
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <h3
                        onClick={() => item && onSelectMedia(item)}
                        className={`text-sm font-semibold text-slate-100 truncate ${
                          item ? 'cursor-pointer hover:text-[var(--accent)] transition-colors' : ''
                        }`}
                      >
                        {entry.mediaTitle}
                      </h3>
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => onEditLog?.(entry)}
                          className="text-[11px] font-medium cb-accent-text hover:underline inline-flex items-center gap-1 shrink-0 cursor-pointer"
                        >
                          <Pencil size={11} />
                          <span>{t('explore.updateProgress')}</span>
                        </button>
                      )}
                    </div>

                    {isBook ? (
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-400">
                          <span className="inline-flex items-center gap-1 text-emerald-400">
                            <BookOpen size={11} />
                            {isFr ? 'Lecture' : 'Reading'}
                          </span>
                          <span>
                            {totalP > 0
                              ? `${readP} / ${totalP} p. (${pct}%)`
                              : readP > 0
                              ? `${readP} p.`
                              : isFr
                              ? 'En cours'
                              : 'In progress'}
                          </span>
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
                    ) : (
                      <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums text-slate-300">
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent)] font-semibold">
                          <Tv size={11} />
                          S{entry.currentSeason || 1} · E{entry.currentEpisode || 1}
                        </span>
                        {entry.totalSeasons && (
                          <span className="text-slate-500">
                            / {entry.totalSeasons} {isFr ? 'sais.' : 'seasons'}
                          </span>
                        )}
                      </div>
                    )}

                    <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                      @{entry.userName} · {entry.watchedDate}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Missing TMDB Key Inline Setup Banner */}
      {!keyConfigured ? (
        <section className="cb-panel p-8 sm:p-10 text-center space-y-4 border-amber-500/30">
          <div className="w-11 h-11 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center mx-auto">
            <KeyRound size={20} className="text-amber-400" />
          </div>
          <div className="space-y-1.5 max-w-lg mx-auto">
            <h2 className="text-base sm:text-lg font-bold text-slate-100">
              {t('explore.missingKeyTitle')}
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
              {t('explore.missingKeyDesc')}
            </p>
          </div>
          <div className="flex items-center justify-center gap-3 flex-wrap pt-1">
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
            {onOpenBooksView && (
              <button
                type="button"
                onClick={onOpenBooksView}
                className="btn-term text-xs py-2.5 px-4"
              >
                <BookOpen size={14} className="cb-accent-text" />
                <span>{t('explore.browseBooks')}</span>
              </button>
            )}
          </div>
        </section>
      ) : (
        <>
          {/* Segmented Section Filter Bar */}
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div
              role="tablist"
              aria-label="Explore sections"
              className="inline-flex items-center gap-1 p-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] overflow-x-auto max-w-full"
            >
              {filterTabs.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    role="tab"
                    aria-selected={isActive}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 ${
                      isActive
                        ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <span className="text-xs font-mono tabular-nums text-slate-400">
              {loading
                ? t('common.loading')
                : isFr
                ? `${totalLoaded} titres chargés`
                : `${totalLoaded} titles curated`}
            </span>
          </div>

          {/* SECTION 1: Currently Screening in France */}
          {(activeTab === 'all' || activeTab === 'now_playing') && (
            <section className="space-y-4">
              <div className="flex items-end justify-between gap-3 flex-wrap border-b border-[var(--border-subtle)] pb-3">
                <div className="space-y-0.5">
                  <h2 className="text-base sm:text-lg font-bold text-slate-100 flex items-center gap-2">
                    <Film size={17} className="cb-accent-text" />
                    <span>{t('explore.nowPlayingTitle')}</span>
                  </h2>
                  <p className="text-xs text-slate-400">{t('explore.nowPlayingDesc')}</p>
                </div>
                {endingSoonCount > 0 && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-400">
                    <Clock size={13} />
                    <span className="font-mono tabular-nums">{endingSoonCount}</span>{' '}
                    {isFr ? 'bientôt retirés' : 'leaving soon'}
                  </span>
                )}
              </div>

              {loading && nowPlayingFrance.length === 0 ? (
                <PosterSkeletonGrid count={6} />
              ) : nowPlayingFrance.length === 0 ? (
                <div className="cb-panel p-8 text-center text-sm text-slate-400">
                  {isFr
                    ? 'Aucune sortie en salle trouvée pour le moment.'
                    : 'No theatrical releases found right now. Try refreshing in a moment.'}
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
                  {nowPlayingFrance.map((m) => (
                    <MediaCard
                      key={m.id}
                      media={m}
                      onSelect={onSelectMedia}
                      onQuickLog={onQuickLog}
                    />
                  ))}
                </div>
              )}
            </section>
          )}

          {/* SECTION 2: Upcoming Releases in France */}
          {(activeTab === 'all' || activeTab === 'upcoming_movies') && (
            <section className="space-y-4">
              <div className="flex items-end justify-between gap-3 flex-wrap border-b border-[var(--border-subtle)] pb-3">
                <div className="space-y-0.5">
                  <h2 className="text-base sm:text-lg font-bold text-slate-100 flex items-center gap-2">
                    <Calendar size={17} className="cb-accent-text" />
                    <span>{t('explore.upcomingTitle')}</span>
                  </h2>
                  <p className="text-xs text-slate-400">{t('explore.upcomingDesc')}</p>
                </div>
              </div>

              {loading && upcomingFrance.length === 0 ? (
                <PosterSkeletonGrid count={6} />
              ) : upcomingFrance.length === 0 ? (
                <div className="cb-panel p-8 text-center text-sm text-slate-400">
                  {isFr
                    ? 'Aucune prochaine sortie cinéma trouvée.'
                    : 'No upcoming French cinema releases returned.'}
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
                  {upcomingFrance.map((m) => (
                    <MediaCard
                      key={m.id}
                      media={m}
                      onSelect={onSelectMedia}
                      onQuickLog={onQuickLog}
                    />
                  ))}
                </div>
              )}
            </section>
          )}

          {/* SECTION 3: Upcoming TV Series & New Seasons */}
          {(activeTab === 'all' || activeTab === 'upcoming_series') && (
            <section className="space-y-4">
              <div className="flex items-end justify-between gap-3 flex-wrap border-b border-[var(--border-subtle)] pb-3">
                <div className="space-y-0.5">
                  <h2 className="text-base sm:text-lg font-bold text-slate-100 flex items-center gap-2">
                    <Tv size={17} className="cb-accent-text" />
                    <span>{t('explore.seriesTitle')}</span>
                  </h2>
                  <p className="text-xs text-slate-400">{t('explore.seriesDesc')}</p>
                </div>
              </div>

              {loading && upcomingSeries.length === 0 ? (
                <PosterSkeletonGrid count={6} />
              ) : upcomingSeries.length === 0 ? (
                <div className="cb-panel p-8 text-center text-sm text-slate-400">
                  {isFr ? 'Aucune série à venir trouvée.' : 'No upcoming TV series returned.'}
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
                  {upcomingSeries.map((m) => (
                    <MediaCard
                      key={m.id}
                      media={m}
                      onSelect={onSelectMedia}
                      onQuickLog={onQuickLog}
                    />
                  ))}
                </div>
              )}
            </section>
          )}
        </>
      )}

      {/* Recent Community Logs */}
      <section className="space-y-4 pt-4 border-t border-[var(--border-subtle)]">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-100">{t('explore.recentLogs')}</h2>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {logs.length} {isFr ? 'entrées au total' : 'total entries'}
          </span>
        </div>

        {logs.length === 0 ? (
          <div className="cb-panel p-8 text-center text-sm text-slate-400">
            {isFr
              ? 'Aucune entrée enregistrée pour le moment. Cliquez sur Ajouter pour noter votre premier film, série ou livre.'
              : 'No community reviews logged yet. Click Log entry to record your first film, series, or book.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {logs.slice(0, 4).map((log) => {
              const item = getMediaById(log.mediaId);
              return (
                <div
                  key={log.id}
                  className="cb-panel p-3.5 flex items-start gap-3.5"
                >
                  <img
                    src={item?.posterUrl || log.mediaPoster}
                    alt={log.mediaTitle}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-12 h-18 rounded object-cover border border-[var(--border-subtle)] shrink-0 cursor-pointer"
                    onClick={() => item && onSelectMedia(item)}
                  />
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold cb-accent-text truncate">
                        @{log.userName}
                      </span>
                      <RatingStars rating={log.rating} size={11} showText={true} />
                    </div>
                    <h3
                      onClick={() => item && onSelectMedia(item)}
                      className="font-semibold text-slate-100 hover:text-[var(--accent)] cursor-pointer truncate text-sm transition-colors"
                    >
                      {log.mediaTitle}{' '}
                      <span className="font-mono tabular-nums text-xs text-slate-500 font-normal">
                        ({log.mediaYear})
                      </span>
                    </h3>
                    {log.review && (
                      <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed">
                        &ldquo;{log.review}&rdquo;
                      </p>
                    )}
                    <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                      <span className="font-mono tabular-nums">{log.watchedDate}</span>
                      <button
                        type="button"
                        onClick={() => toggleLikeLog(log.id)}
                        className="inline-flex items-center gap-1 hover:text-[var(--accent)] cursor-pointer transition-colors font-mono tabular-nums"
                      >
                        <ThumbsUp size={11} />
                        <span>{log.likesCount}</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
