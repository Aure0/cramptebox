import React, { useState } from 'react';
import { MediaItem } from '../types';
import { useMedia } from '../context/MediaContext';
import { Plus, Heart, Star, Film, Tv, BookOpen } from 'lucide-react';

interface MediaCardProps {
  media: MediaItem;
  onSelect: (media: MediaItem) => void;
  onQuickLog: (media: MediaItem) => void;
  size?: 'sm' | 'md' | 'lg';
}

export const MediaCard: React.FC<MediaCardProps> = React.memo(
  ({ media, onSelect, onQuickLog }) => {
    const { isInWatchlist, toggleWatchlist } = useMedia();
    const inWatchlist = isInWatchlist(media.id);
    const [imgError, setImgError] = useState(false);

    const hasRating = Boolean(
      media.averageRating &&
        media.averageRating > 0 &&
        (media.voteCount === undefined || media.voteCount > 0)
    );

    const isUpcoming =
      Boolean(media.releaseDate) && new Date(media.releaseDate as string) > new Date();

    const FallbackIcon =
      media.type === 'book' ? BookOpen : media.type === 'series' ? Tv : Film;

    const typeLabel =
      media.type === 'series' ? 'Series' : media.type === 'book' ? 'Book' : 'Film';

    return (
      <article
        onClick={() => onSelect(media)}
        className="group relative flex flex-col w-full select-none cursor-pointer cb-panel p-2 transition-colors duration-150 hover:border-[var(--accent-border)]"
      >
        {/* Poster Frame */}
        <div className="relative w-full aspect-[2/3] overflow-hidden rounded bg-[var(--bg-inset)] border border-[var(--border-subtle)]">
          {!imgError && media.posterUrl ? (
            <img
              src={media.posterUrl}
              alt={media.title}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover transition-transform duration-200 ease-out group-hover:scale-[1.03]"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-3 text-center gap-2 bg-gradient-to-b from-slate-900 to-slate-950 text-slate-400">
              <FallbackIcon size={24} className="cb-accent-text opacity-70" />
              <span className="text-xs font-medium line-clamp-3 text-slate-300">
                {media.title}
              </span>
            </div>
          )}

          {/* Subtle bottom gradient scrim for legible rating */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />

          {/* Top Controls & Time-Sensitive Indicator */}
          <div className="absolute top-2 left-2 right-2 flex items-start justify-between gap-1.5 z-10">
            <div className="flex flex-col gap-1 items-start">
              {media.isEndingSoonInTheaters && (
                <span className="bg-amber-950/90 text-amber-300 border border-amber-500/50 rounded px-1.5 py-0.5 text-[10px] font-semibold tracking-tight">
                  Leaving soon
                </span>
              )}
              {isUpcoming && media.releaseDate && (
                <span className="bg-slate-950/90 text-sky-300 border border-sky-500/40 rounded px-1.5 py-0.5 font-mono tabular-nums text-[10px] font-medium">
                  {media.releaseDate}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                toggleWatchlist(media.id);
              }}
              aria-label={inWatchlist ? 'Remove from watchlist' : 'Add to watchlist'}
              title={inWatchlist ? 'Remove from Watchlist' : 'Add to Watchlist'}
              className={`p-1.5 rounded border transition-colors duration-150 cursor-pointer ${
                inWatchlist
                  ? 'bg-rose-950/90 text-rose-300 border-rose-500/60'
                  : 'bg-black/70 text-slate-300 border-white/15 hover:text-white hover:bg-black/90 opacity-0 group-hover:opacity-100 focus:opacity-100'
              }`}
            >
              <Heart size={12} className={inWatchlist ? 'fill-rose-400' : ''} />
            </button>
          </div>

          {/* Bottom Rating Overlay */}
          {hasRating && (
            <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between text-xs z-10 pointer-events-none">
              <span className="inline-flex items-center gap-1 font-mono tabular-nums text-[11px] font-semibold text-amber-300">
                <Star size={11} className="fill-amber-400 text-amber-400" />
                <span>
                  {media.averageRating.toFixed(1)}
                  <span className="text-[9px] text-amber-300/70 font-normal">/5</span>
                </span>
              </span>
              <span className="text-[10px] font-medium text-slate-300/90">
                {typeLabel}
              </span>
            </div>
          )}

          {/* Hover Quick-Log Overlay */}
          <div className="absolute inset-0 bg-black/75 opacity-0 group-hover:opacity-100 transition-opacity duration-150 flex flex-col items-center justify-center p-3 gap-2 z-20">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onQuickLog(media);
              }}
              className="btn-term btn-term-primary text-xs py-1.5 px-3"
            >
              <Plus size={13} />
              Log entry
            </button>
            <span className="text-[11px] text-slate-300 font-medium">View details</span>
          </div>
        </div>

        {/* Clean Unboxed Metadata Underneath */}
        <div className="mt-2.5 px-0.5 space-y-0.5">
          <h3 className="text-xs sm:text-[13px] font-semibold text-slate-100 line-clamp-1 group-hover:text-[var(--accent)] transition-colors duration-150">
            {media.title}
          </h3>

          {media.nextSeasonInfo ? (
            <p className="text-[11px] cb-accent-text font-medium truncate">
              {media.nextSeasonInfo}
            </p>
          ) : (
            <p className="text-[11px] text-slate-400 flex items-center gap-1.5 truncate">
              <span className="font-mono tabular-nums shrink-0">{media.year}</span>
              {media.type === 'book' && media.author && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">{media.author}</span>
                </>
              )}
              {media.type === 'book' && media.pageCount && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums shrink-0">{media.pageCount}p</span>
                </>
              )}
              {media.type !== 'book' && media.director && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">{media.director}</span>
                </>
              )}
              {media.type === 'series' && media.seasons && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums shrink-0">{media.seasons}S</span>
                </>
              )}
            </p>
          )}
        </div>
      </article>
    );
  }
);

MediaCard.displayName = 'MediaCard';
