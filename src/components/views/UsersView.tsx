import React, { useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useMedia } from '../../context/MediaContext';
import { MediaItem } from '../../types';
import { Users, User, Star, Pin, UserPlus, UserCheck, Search } from 'lucide-react';

interface UsersViewProps {
  onSelectUser: (userId: string) => void;
  onSelectMedia: (media: MediaItem) => void;
  onOpenAuthModal?: () => void;
}

export const UsersView: React.FC<UsersViewProps> = ({
  onSelectUser,
  onSelectMedia,
  onOpenAuthModal,
}) => {
  const { allUsers, user, toggleFollowUser } = useAuth();
  const { logs, getMediaById } = useMedia();
  const [search, setSearch] = useState('');

  // Precompute log counts per user in O(n) instead of filtering on every card
  const logCountByUser = useMemo(() => {
    const map = new Map<string, number>();
    for (const log of logs) {
      map.set(log.userId, (map.get(log.userId) || 0) + 1);
    }
    return map;
  }, [logs]);

  const filteredUsers = useMemo(() => {
    const term = search.toLowerCase().trim();
    if (!term) return allUsers;
    return allUsers.filter(
      (u) =>
        u.username.toLowerCase().includes(term) ||
        u.bio.toLowerCase().includes(term) ||
        u.email.toLowerCase().includes(term)
    );
  }, [allUsers, search]);

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="cb-panel p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Users size={18} className="cb-accent-text" />
              <h1 className="text-xl font-bold tracking-tight text-slate-100">Members</h1>
            </div>
            <p className="text-xs text-slate-400">
              Browse registered readers and film enthusiasts on Cramptebox.
            </p>
          </div>

          <span className="text-xs font-mono tabular-nums cb-accent-soft border px-3 py-1 rounded self-start sm:self-auto font-semibold">
            {allUsers.length} {allUsers.length === 1 ? 'member' : 'members'}
          </span>
        </div>

        {/* Search */}
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter members by username or bio..."
            className="input-term pl-9 text-xs"
          />
        </div>
      </div>

      {/* Empty Directory State */}
      {allUsers.length === 0 ? (
        <div className="cb-panel p-12 text-center space-y-3 border-dashed">
          <Users size={28} className="mx-auto text-slate-600" />
          <p className="text-sm font-medium text-slate-300">No members registered yet</p>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Create the first profile on this device to log films, series, and books.
          </p>
          {onOpenAuthModal && (
            <button
              type="button"
              onClick={onOpenAuthModal}
              className="btn-term btn-term-primary text-xs mt-1"
            >
              Create account
            </button>
          )}
        </div>
      ) : filteredUsers.length === 0 ? (
        <div className="cb-panel p-10 text-center text-xs text-slate-500 border-dashed">
          No members match “{search}”.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredUsers.map((member) => {
            const isCurrentActive = user?.id === member.id;
            const memberLogCount = logCountByUser.get(member.id) || 0;
            const isFollowing = (user?.following || []).includes(member.id);

            const favoritePosters = (member.favoriteMediaIds || [])
              .map((id) => getMediaById(id))
              .filter((m): m is MediaItem => m !== undefined);

            return (
              <article
                key={member.id}
                className={`cb-panel p-4 flex flex-col justify-between gap-4 transition-colors ${
                  isCurrentActive
                    ? 'border-[var(--accent-border)]'
                    : 'hover:border-[var(--border-strong)]'
                }`}
              >
                <div className="space-y-3">
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onSelectUser(member.id)}
                      className="flex items-center gap-3 text-left group min-w-0"
                    >
                      <img
                        src={member.avatar}
                        alt={member.username}
                        referrerPolicy="no-referrer"
                        className="w-12 h-12 rounded-md object-cover border border-[var(--border-subtle)] flex-shrink-0 group-hover:border-[var(--accent-border)] transition-colors bg-[var(--bg-inset)]"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h2 className="text-sm font-bold text-slate-100 group-hover:text-[var(--accent)] transition-colors truncate">
                            @{member.username}
                          </h2>
                          {isCurrentActive && (
                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded cb-accent-soft border">
                              You
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 font-mono tabular-nums">
                          Joined {member.joinedDate}
                        </p>
                      </div>
                    </button>

                    {user && !isCurrentActive && (
                      <button
                        type="button"
                        onClick={() => toggleFollowUser(member.id)}
                        className={`btn-term py-1 px-2.5 text-xs ${isFollowing ? '' : 'btn-term-primary'}`}
                      >
                        {isFollowing ? (
                          <>
                            <UserCheck size={13} className="cb-accent-text" /> Following
                          </>
                        ) : (
                          <>
                            <UserPlus size={13} /> Follow
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  {/* Bio */}
                  <p className="text-xs text-slate-300 leading-relaxed line-clamp-2 cb-inset px-3 py-2">
                    {member.bio || 'Tracking films, series, and books on Cramptebox.'}
                  </p>
                </div>

                {/* Per-member Stats & Top 4 */}
                <div className="space-y-3 border-t border-[var(--border-subtle)] pt-3">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span className="inline-flex items-center gap-1.5">
                      <Star size={12} className="text-amber-400" />
                      <span className="font-mono tabular-nums font-semibold text-slate-100">
                        {memberLogCount}
                      </span>{' '}
                      logs
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Pin size={12} className="cb-accent-text" />
                      <span className="font-mono tabular-nums font-semibold text-slate-100">
                        {favoritePosters.length}
                      </span>{' '}
                      pinned
                    </span>
                    <span className="font-mono tabular-nums text-slate-400">
                      {(member.followers || []).length} followers
                    </span>
                  </div>

                  {favoritePosters.length > 0 && (
                    <div className="grid grid-cols-4 gap-2">
                      {favoritePosters.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => onSelectMedia(m)}
                          title={m.title}
                          className="aspect-[2/3] rounded overflow-hidden border border-[var(--border-subtle)] hover:border-[var(--accent-border)] transition-colors bg-[var(--bg-inset)]"
                        >
                          <img
                            src={m.posterUrl}
                            alt={m.title}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => onSelectUser(member.id)}
                    className="btn-term w-full text-xs py-1.5"
                  >
                    <User size={13} /> View profile
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
