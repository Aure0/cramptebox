import React, { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useMedia } from '../../context/MediaContext';
import { LogEntry, MediaItem } from '../../types';
import { MediaCard } from '../MediaCard';
import { RatingStars } from '../RatingStars';
import {
  Heart,
  Calendar,
  Star,
  Pin,
  ListFilter,
  Edit3,
  Trash2,
  Activity,
  User,
  UserCheck,
  UserPlus,
  ArrowLeft,
  BarChart2,
  Check,
  X,
  Pencil,
  Tv,
  BookOpen,
} from 'lucide-react';

interface ProfileViewProps {
  onSelectMedia: (media: MediaItem) => void;
  onQuickLog: (media: MediaItem) => void;
  onEditLog?: (log: LogEntry) => void;
  onOpenAuthModal: () => void;
  viewingUserId?: string | null;
  onClearViewingUser?: () => void;
  onOpenStats?: () => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  onSelectMedia,
  onQuickLog,
  onEditLog,
  onOpenAuthModal,
  viewingUserId,
  onClearViewingUser,
  onOpenStats,
}) => {
  const { user, getUserById, updateProfile, toggleFollowUser } = useAuth();
  const { logs, watchlist, userLists, getMediaById, deleteLog } = useMedia();

  const [activeTab, setActiveTab] = useState<'overview' | 'diary' | 'watchlist' | 'lists'>('overview');
  const [isEditingBio, setIsEditingBio] = useState(false);

  const targetUser = viewingUserId ? getUserById(viewingUserId) || user : user;
  const isOwnProfile = Boolean(user && targetUser && user.id === targetUser.id);

  const [newBio, setNewBio] = useState(targetUser?.bio || '');

  // Keep bio editor synced when switching viewed profiles
  useEffect(() => {
    setNewBio(targetUser?.bio || '');
    setIsEditingBio(false);
    setActiveTab('overview');
  }, [targetUser?.id, targetUser?.bio]);

  const targetUserLogs = useMemo(
    () => (targetUser ? logs.filter((l) => l.userId === targetUser.id) : []),
    [logs, targetUser]
  );

  const targetUserLists = useMemo(
    () => (targetUser ? userLists.filter((list) => list.userId === targetUser.id) : []),
    [userLists, targetUser]
  );

  const ratingCounts = useMemo(() => {
    const counts: Record<number, number> = {
      0.5: 0, 1: 0, 1.5: 0, 2: 0, 2.5: 0, 3: 0, 3.5: 0, 4: 0, 4.5: 0, 5: 0,
    };
    targetUserLogs.forEach((l) => {
      const rounded = Math.round(l.rating * 2) / 2;
      if (counts[rounded] !== undefined) {
        counts[rounded]++;
      }
    });
    return counts;
  }, [targetUserLogs]);

  const maxCount = Math.max(...Object.values(ratingCounts), 1);

  if (!targetUser) {
    return (
      <div className="max-w-md mx-auto my-12 cb-panel p-8 text-center space-y-4">
        <User size={32} className="mx-auto cb-accent-text" />
        <h1 className="text-lg font-bold text-slate-100">Sign in to view your profile</h1>
        <p className="text-xs text-slate-400 leading-relaxed">
          Create an account or sign in to pin your Top 4 favorites, manage your watchlist, and track your rating breakdown.
        </p>
        <button type="button" onClick={onOpenAuthModal} className="btn-term btn-term-primary text-xs">
          Sign in / Create account
        </button>
      </div>
    );
  }

  const isFollowing = (user?.following || []).includes(targetUser.id);

  const favoriteMedia = (targetUser.favoriteMediaIds || [])
    .map((id) => getMediaById(id))
    .filter((m): m is MediaItem => m !== undefined);

  const watchlistMedia = isOwnProfile
    ? watchlist.map((id) => getMediaById(id)).filter((m): m is MediaItem => m !== undefined)
    : favoriteMedia;

  const handleSaveBio = () => {
    if (isOwnProfile) {
      updateProfile({ bio: newBio.trim() });
      setIsEditingBio(false);
    }
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Return button when viewing another member */}
      {!isOwnProfile && onClearViewingUser && (
        <button
          type="button"
          onClick={onClearViewingUser}
          className="btn-term py-1.5 px-3 text-xs text-slate-300"
        >
          <ArrowLeft size={14} /> Back to my profile
        </button>
      )}

      {/* Profile Header */}
      <section className="cb-panel p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
          <img
            src={targetUser.avatar}
            alt={targetUser.username}
            referrerPolicy="no-referrer"
            className="w-20 h-20 rounded-lg border border-[var(--border-strong)] object-cover flex-shrink-0 bg-[var(--bg-inset)]"
          />

          <div className="flex-1 text-center sm:text-left space-y-2 min-w-0">
            <div className="flex items-center justify-center sm:justify-start gap-2.5 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-100">
                @{targetUser.username}
              </h1>
              <span className="text-[11px] font-medium px-2 py-0.5 rounded border cb-accent-soft">
                {isOwnProfile ? 'Your profile' : 'Member'}
              </span>
            </div>

            {/* Bio */}
            {isEditingBio && isOwnProfile ? (
              <div className="flex items-center gap-2 max-w-lg pt-1">
                <input
                  type="text"
                  value={newBio}
                  onChange={(e) => setNewBio(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSaveBio();
                    if (e.key === 'Escape') setIsEditingBio(false);
                  }}
                  placeholder="Write a short bio..."
                  className="input-term text-xs py-1.5"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={handleSaveBio}
                  className="btn-term btn-term-primary text-xs py-1.5 px-3"
                >
                  <Check size={13} /> Save
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNewBio(targetUser.bio || '');
                    setIsEditingBio(false);
                  }}
                  className="btn-term text-xs py-1.5 px-2.5"
                  aria-label="Cancel bio edit"
                >
                  <X size={13} />
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-center sm:justify-start gap-2 text-sm text-slate-300">
                <p className="leading-relaxed">
                  {targetUser.bio || 'No bio added yet.'}
                </p>
                {isOwnProfile && (
                  <button
                    type="button"
                    onClick={() => {
                      setNewBio(targetUser.bio || '');
                      setIsEditingBio(true);
                    }}
                    className="p-1 rounded text-slate-400 hover:text-[var(--accent)] hover:bg-[var(--bg-surface-elevated)] transition-colors"
                    title="Edit bio"
                    aria-label="Edit bio"
                  >
                    <Edit3 size={13} />
                  </button>
                )}
              </div>
            )}

            {/* Meta row */}
            <div className="flex items-center justify-center sm:justify-start gap-3 text-xs text-slate-400 pt-1 flex-wrap">
              <span>
                Joined <span className="font-mono tabular-nums text-slate-300">{targetUser.joinedDate}</span>
              </span>
              <span className="text-slate-600">·</span>
              <span>
                <span className="font-mono tabular-nums font-semibold text-slate-100">{targetUserLogs.length}</span>{' '}
                {targetUserLogs.length === 1 ? 'log' : 'logs'}
              </span>
              <span className="text-slate-600">·</span>
              <span>
                <span className="font-mono tabular-nums font-semibold text-slate-100">
                  {(targetUser.followers || []).length}
                </span>{' '}
                followers
              </span>
            </div>
          </div>

          {/* Follow / Stats CTA */}
          <div className="flex items-center gap-2 flex-shrink-0">
            {isOwnProfile && onOpenStats && (
              <button type="button" onClick={onOpenStats} className="btn-term text-xs">
                <BarChart2 size={14} className="cb-accent-text" /> View stats
              </button>
            )}

            {!isOwnProfile && user && (
              <button
                type="button"
                onClick={() => toggleFollowUser(targetUser.id)}
                className={`btn-term text-xs ${isFollowing ? '' : 'btn-term-primary'}`}
              >
                {isFollowing ? (
                  <>
                    <UserCheck size={14} className="cb-accent-text" /> Following
                  </>
                ) : (
                  <>
                    <UserPlus size={14} /> Follow
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Profile Tabs */}
        <div className="flex items-center gap-1 border-t border-[var(--border-subtle)] pt-4 flex-wrap">
          {[
            { id: 'overview', label: 'Overview', icon: Activity },
            { id: 'diary', label: `Diary (${targetUserLogs.length})`, icon: Calendar },
            { id: 'watchlist', label: `Watchlist (${watchlistMedia.length})`, icon: Heart },
            { id: 'lists', label: `Collections (${targetUserLists.length})`, icon: ListFilter },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as 'overview' | 'diary' | 'watchlist' | 'lists')}
                className={`px-3.5 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                  isActive
                    ? 'bg-[var(--accent)] text-[var(--accent-contrast)] font-semibold'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-[var(--bg-surface-elevated)]'
                }`}
              >
                <Icon size={13} />
                {tab.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* OVERVIEW TAB */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Top 4 Favorites */}
          <section className="cb-panel p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <h2 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                <Pin size={15} className="cb-accent-text" />
                Top 4 Favorites
              </h2>
              <span className="text-[11px] text-slate-500">Pinned on profile</span>
            </div>

            {favoriteMedia.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500 cb-inset border-dashed">
                No favorites pinned yet. Open any movie, series, or book and pin it to your Top 4.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {favoriteMedia.map((media) => (
                  <MediaCard
                    key={media.id}
                    media={media}
                    onSelect={onSelectMedia}
                    onQuickLog={onQuickLog}
                    size="md"
                  />
                ))}
              </div>
            )}
          </section>

          {/* Rating Distribution */}
          <section className="cb-panel p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <h2 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                <Star size={15} className="text-amber-400" />
                Rating Distribution
              </h2>
              {onOpenStats && (
                <button
                  type="button"
                  onClick={onOpenStats}
                  className="text-xs font-medium cb-accent-text hover:underline inline-flex items-center gap-1"
                >
                  <BarChart2 size={13} /> Full analytics
                </button>
              )}
            </div>

            <div className="cb-inset p-4 space-y-3">
              <div className="flex items-end gap-2 h-28 pt-5 justify-between border-b border-[var(--border-subtle)] px-2">
                {Object.entries(ratingCounts).map(([star, count]) => {
                  const heightPercent = count === 0 ? 4 : Math.max(10, (count / maxCount) * 100);
                  return (
                    <div key={star} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end group">
                      <span className="text-[10px] font-mono tabular-nums font-semibold cb-accent-text opacity-0 group-hover:opacity-100 transition-opacity">
                        {count}
                      </span>
                      <div
                        style={{ height: `${heightPercent}%` }}
                        className={`w-full max-w-[20px] rounded-t transition-colors ${
                          count === 0
                            ? 'bg-slate-800/70'
                            : 'bg-[var(--accent)] opacity-85 group-hover:opacity-100'
                        }`}
                      />
                      <span className="text-[10px] font-mono tabular-nums text-slate-500">{star}★</span>
                    </div>
                  );
                })}
              </div>
              <p className="text-[11px] text-slate-500">
                Score histogram across {targetUserLogs.length} logged titles for @{targetUser.username}.
              </p>
            </div>
          </section>

          {/* Recent Logs */}
          <section className="space-y-3">
            <h2 className="text-sm font-bold text-slate-100">Recent Activity</h2>

            {targetUserLogs.length === 0 ? (
              <div className="cb-panel p-8 text-center text-xs text-slate-500 border-dashed">
                No reviews recorded yet.
              </div>
            ) : (
              <div className="space-y-2">
                {targetUserLogs.slice(0, 5).map((log) => {
                  const media = getMediaById(log.mediaId);
                  return (
                    <div
                      key={log.id}
                      className="cb-panel p-3 flex items-center justify-between gap-3 hover:border-[var(--border-strong)] transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={log.mediaPoster}
                          alt={log.mediaTitle}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          onClick={() => media && onSelectMedia(media)}
                          className={`w-10 h-14 object-cover rounded border border-[var(--border-subtle)] flex-shrink-0 ${
                            media ? 'cursor-pointer' : ''
                          }`}
                        />
                        <div className="min-w-0 space-y-0.5">
                          <h4
                            onClick={() => media && onSelectMedia(media)}
                            className={`font-semibold text-slate-100 text-sm truncate ${
                              media ? 'cursor-pointer hover:text-[var(--accent)]' : ''
                            }`}
                          >
                            {log.mediaTitle}
                          </h4>
                          <div className="flex items-center gap-2 text-slate-500 text-xs flex-wrap">
                            <span className="font-mono tabular-nums">{log.watchedDate}</span>
                            <span>·</span>
                            <RatingStars rating={log.rating} size={11} showText={true} />
                            {log.liked && <Heart size={11} className="text-rose-400 fill-rose-400" />}
                            {log.mediaType === 'series' && (log.currentSeason || log.currentEpisode) && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent)] font-mono tabular-nums text-[10px]">
                                <Tv size={10} /> S{log.currentSeason || 1}·E{log.currentEpisode || 1}
                              </span>
                            )}
                            {log.mediaType === 'book' && log.pagesRead ? (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-mono tabular-nums text-[10px]">
                                <BookOpen size={10} /> {log.pagesRead}
                                {log.totalPages ? `/${log.totalPages}` : ''} p.
                              </span>
                            ) : null}
                          </div>
                          {log.review && (
                            <p className="text-xs text-slate-400 line-clamp-2 pt-0.5">
                              “{log.review}”
                            </p>
                          )}
                        </div>
                      </div>

                      {isOwnProfile && (
                        <div className="flex items-center gap-1 flex-shrink-0">
                          {onEditLog && (
                            <button
                              type="button"
                              onClick={() => onEditLog(log)}
                              className="p-1.5 rounded text-slate-500 hover:text-[var(--accent)] hover:bg-[var(--accent-soft)] transition-colors cursor-pointer"
                              title="Edit entry"
                            >
                              <Pencil size={14} />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => deleteLog(log.id)}
                            className="p-1.5 rounded text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                            title="Delete entry"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* DIARY TAB */}
      {activeTab === 'diary' && (
        <section className="space-y-3">
          {targetUserLogs.length === 0 ? (
            <div className="cb-panel p-10 text-center text-xs text-slate-500 border-dashed">
              No diary entries recorded yet.
            </div>
          ) : (
            <div className="space-y-2.5">
              {targetUserLogs.map((log) => {
                const media = getMediaById(log.mediaId);
                return (
                  <div key={log.id} className="cb-panel p-3.5 flex gap-3.5 items-start">
                    <img
                      src={log.mediaPoster}
                      alt={log.mediaTitle}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onClick={() => media && onSelectMedia(media)}
                      className={`w-12 h-[72px] object-cover rounded border border-[var(--border-subtle)] flex-shrink-0 ${
                        media ? 'cursor-pointer' : ''
                      }`}
                    />
                    <div className="flex-1 space-y-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h4
                          onClick={() => media && onSelectMedia(media)}
                          className={`font-semibold text-slate-100 text-sm truncate ${
                            media ? 'cursor-pointer hover:text-[var(--accent)]' : ''
                          }`}
                        >
                          {log.mediaTitle}{' '}
                          <span className="text-xs font-mono tabular-nums text-slate-500 font-normal">
                            ({log.mediaYear})
                          </span>
                        </h4>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <span className="text-[11px] font-mono tabular-nums text-slate-500">
                            {log.watchedDate}
                          </span>
                          {isOwnProfile && onEditLog && (
                            <button
                              type="button"
                              onClick={() => onEditLog(log)}
                              className="p-1 rounded text-slate-500 hover:text-[var(--accent)] hover:bg-[var(--accent-soft)] transition-colors cursor-pointer"
                              title="Edit entry"
                            >
                              <Pencil size={13} />
                            </button>
                          )}
                          {isOwnProfile && (
                            <button
                              type="button"
                              onClick={() => deleteLog(log.id)}
                              className="p-1 rounded text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                              title="Delete entry"
                            >
                              <Trash2 size={13} />
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <RatingStars rating={log.rating} size={12} showText={true} />
                        {log.liked && <Heart size={12} className="text-rose-400 fill-rose-400" />}
                        {log.mediaType === 'series' && (log.currentSeason || log.currentEpisode) && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent)] font-mono tabular-nums text-[10px]">
                            <Tv size={10} /> S{log.currentSeason || 1} · E{log.currentEpisode || 1}
                          </span>
                        )}
                        {log.mediaType === 'book' && log.pagesRead ? (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-mono tabular-nums text-[10px]">
                            <BookOpen size={10} /> {log.pagesRead}
                            {log.totalPages ? `/${log.totalPages}` : ''} p.
                          </span>
                        ) : null}
                      </div>
                      {log.review && <p className="text-xs text-slate-300 pt-1 leading-relaxed">“{log.review}”</p>}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* WATCHLIST TAB */}
      {activeTab === 'watchlist' && (
        <section>
          {watchlistMedia.length === 0 ? (
            <div className="cb-panel p-10 text-center text-xs text-slate-500 border-dashed">
              Your watchlist is empty.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {watchlistMedia.map((m) => (
                <MediaCard key={m.id} media={m} onSelect={onSelectMedia} onQuickLog={onQuickLog} size="sm" />
              ))}
            </div>
          )}
        </section>
      )}

      {/* LISTS TAB */}
      {activeTab === 'lists' && (
        <section>
          {targetUserLists.length === 0 ? (
            <div className="cb-panel p-10 text-center text-xs text-slate-500 border-dashed">
              No custom collections created yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {targetUserLists.map((list) => (
                <div key={list.id} className="cb-panel p-4 space-y-1.5">
                  <h4 className="font-semibold text-slate-100 text-sm">{list.title}</h4>
                  {list.description && (
                    <p className="text-xs text-slate-400 leading-relaxed">{list.description}</p>
                  )}
                  <p className="text-[11px] font-mono tabular-nums text-slate-500 pt-1">
                    {list.mediaIds.length} {list.mediaIds.length === 1 ? 'title' : 'titles'} · {list.createdAt}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
