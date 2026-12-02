import React, { useMemo, useState } from 'react';
import { useMedia } from '../../context/MediaContext';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { LogEntry, MediaItem } from '../../types';
import { RatingStars } from '../RatingStars';
import {
  Calendar,
  Heart,
  Trash2,
  RotateCcw,
  Plus,
  Pencil,
  ArrowDownUp,
  Tv,
  BookOpen,
} from 'lucide-react';

interface DiaryViewProps {
  onSelectMedia: (media: MediaItem) => void;
  onOpenLogModal?: () => void;
  onEditLog?: (log: LogEntry) => void;
  onOpenImportExport?: () => void;
}

export const DiaryView: React.FC<DiaryViewProps> = ({
  onSelectMedia,
  onOpenLogModal,
  onEditLog,
  onOpenImportExport,
}) => {
  const { logs, getMediaById, deleteLog } = useMedia();
  const { user } = useAuth();
  const { lang, t } = useLanguage();
  const isFr = lang === 'fr';
  const [scope, setScope] = useState<'all' | 'mine'>('all');

  const visibleLogs = useMemo(() => {
    if (scope === 'mine' && user) {
      return logs.filter((l) => l.userId === user.id);
    }
    return logs;
  }, [logs, scope, user]);

  const renderProgressBadge = (log: LogEntry) => {
    if (log.mediaType === 'series' && (log.watchStatus || log.currentSeason || log.currentEpisode)) {
      const seasonEp =
        log.currentSeason || log.currentEpisode
          ? `S${log.currentSeason || 1} · E${log.currentEpisode || 1}`
          : '';
      const statusText =
        log.watchStatus === 'watching'
          ? isFr
            ? 'En cours'
            : 'Watching'
          : log.watchStatus === 'completed'
          ? isFr
            ? 'Terminée'
            : 'Completed'
          : log.watchStatus === 'plan_to_watch'
          ? isFr
            ? 'À voir'
            : 'Plan to watch'
          : log.watchStatus === 'dropped'
          ? isFr
            ? 'Abandonnée'
            : 'Dropped'
          : '';
      const label = [statusText, seasonEp].filter(Boolean).join(' · ');
      return (
        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent)] font-mono tabular-nums text-[11px] font-medium">
          <Tv size={11} />
          {label}
        </span>
      );
    }

    if (log.mediaType === 'book' && (log.readingStatus || log.pagesRead)) {
      const statusText =
        log.readingStatus === 'currently_reading'
          ? isFr
            ? 'En cours'
            : 'Reading'
          : log.readingStatus === 'read'
          ? isFr
            ? 'Lu'
            : 'Finished'
          : log.readingStatus === 'want_to_read'
          ? isFr
            ? 'À lire'
            : 'Want to read'
          : '';
      const pagesText =
        log.pagesRead && log.totalPages
          ? `${log.pagesRead}/${log.totalPages} p.`
          : log.pagesRead
          ? `${log.pagesRead} p.`
          : '';
      const label = [statusText, pagesText].filter(Boolean).join(' · ');
      return (
        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-mono tabular-nums text-[11px] font-medium">
          <BookOpen size={11} />
          {label}
        </span>
      );
    }

    return null;
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="cb-panel p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Calendar size={18} className="cb-accent-text" />
            <h1 className="text-xl font-bold tracking-tight text-slate-100">{t('diary.title')}</h1>
          </div>
          <p className="text-xs text-slate-400">
            {isFr
              ? `Historique chronologique de vos films, séries et livres (${visibleLogs.length} ${
                  visibleLogs.length === 1 ? 'entrée' : 'entrées'
                }).`
              : `Chronological log of films, series, and books (${visibleLogs.length} ${
                  visibleLogs.length === 1 ? 'entry' : 'entries'
                }).`}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {user && (
            <div className="inline-flex cb-inset p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setScope('all')}
                className={`px-3 py-1 rounded transition-colors cursor-pointer ${
                  scope === 'all'
                    ? 'bg-[var(--accent)] text-[var(--accent-contrast)] font-semibold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {t('diary.allActivity')}
              </button>
              <button
                type="button"
                onClick={() => setScope('mine')}
                className={`px-3 py-1 rounded transition-colors cursor-pointer ${
                  scope === 'mine'
                    ? 'bg-[var(--accent)] text-[var(--accent-contrast)] font-semibold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {t('diary.myDiary')}
              </button>
            </div>
          )}

          {onOpenImportExport && (
            <button
              type="button"
              onClick={onOpenImportExport}
              className="btn-term text-xs"
            >
              <ArrowDownUp size={13} className="cb-accent-text" />
              <span>{t('diary.importExport')}</span>
            </button>
          )}

          {onOpenLogModal && (
            <button
              type="button"
              onClick={onOpenLogModal}
              className="btn-term btn-term-primary text-xs"
            >
              <Plus size={14} /> {t('nav.logEntry')}
            </button>
          )}
        </div>
      </div>

      {/* Entries */}
      {visibleLogs.length === 0 ? (
        <div className="cb-panel p-12 text-center space-y-3 border-dashed">
          <Calendar size={28} className="mx-auto text-slate-600" />
          <p className="text-sm font-medium text-slate-300">{t('diary.emptyTitle')}</p>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">{t('diary.emptyDesc')}</p>
          {onOpenLogModal && (
            <button
              type="button"
              onClick={onOpenLogModal}
              className="btn-term btn-term-primary text-xs mt-1"
            >
              <Plus size={14} /> {t('diary.logFirst')}
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-2.5">
          {visibleLogs.map((log) => {
            const media = getMediaById(log.mediaId);
            const progressBadge = renderProgressBadge(log);
            return (
              <article
                key={log.id}
                className="cb-panel p-3.5 flex items-start justify-between gap-4 hover:border-[var(--border-strong)] transition-colors"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => media && onSelectMedia(media)}
                    disabled={!media}
                    className="w-12 h-[72px] rounded overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-inset)] flex-shrink-0 focus-visible:outline-none hover:border-[var(--accent-border)] transition-colors disabled:cursor-default"
                  >
                    <img
                      src={log.mediaPoster}
                      alt={log.mediaTitle}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </button>

                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap text-[11px]">
                      <span className="font-mono tabular-nums cb-accent-text font-semibold">
                        {log.watchedDate}
                      </span>
                      <span className="text-slate-600">·</span>
                      <span className="text-slate-400">@{log.userName}</span>
                      {log.rewatch && (
                        <>
                          <span className="text-slate-600">·</span>
                          <span className="inline-flex items-center gap-1 text-amber-400 font-medium">
                            <RotateCcw size={11} /> {isFr ? 'Revisionnage' : 'Rewatch'}
                          </span>
                        </>
                      )}
                    </div>

                    <h3
                      onClick={() => media && onSelectMedia(media)}
                      className={`text-sm font-semibold text-slate-100 truncate ${
                        media ? 'cursor-pointer hover:text-[var(--accent)] transition-colors' : ''
                      }`}
                    >
                      {log.mediaTitle}{' '}
                      <span className="text-xs font-normal font-mono tabular-nums text-slate-500">
                        ({log.mediaYear})
                      </span>
                    </h3>

                    <div className="flex items-center gap-2.5 flex-wrap">
                      <RatingStars rating={log.rating} size={13} showText={true} />
                      {log.liked && <Heart size={13} className="text-rose-400 fill-rose-400" />}
                      {progressBadge}
                    </div>

                    {log.review && (
                      <p className="text-xs text-slate-300 leading-relaxed line-clamp-3 pt-0.5">
                        “{log.review}”
                      </p>
                    )}

                    {log.tags && log.tags.length > 0 && (
                      <div className="flex items-center gap-2 flex-wrap pt-1 text-[11px] text-slate-500">
                        {log.tags.map((tag) => (
                          <span key={tag} className="font-mono">
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {user?.id === log.userId && (
                  <div className="flex items-center gap-1 flex-shrink-0">
                    {onEditLog && (
                      <button
                        type="button"
                        onClick={() => onEditLog(log)}
                        className="p-1.5 rounded text-slate-500 hover:text-[var(--accent)] hover:bg-[var(--accent-soft)] transition-colors cursor-pointer"
                        title={t('diary.edit')}
                        aria-label={`${t('diary.edit')} ${log.mediaTitle}`}
                      >
                        <Pencil size={15} />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => deleteLog(log.id)}
                      className="p-1.5 rounded text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                      title={t('diary.delete')}
                      aria-label={`${t('diary.delete')} ${log.mediaTitle}`}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
