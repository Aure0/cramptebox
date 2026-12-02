import React from 'react';
import { Star } from 'lucide-react';

interface RatingStarsProps {
  rating: number; // 0.5 to 5.0
  maxRating?: number;
  size?: number;
  interactive?: boolean;
  onRatingChange?: (rating: number) => void;
  showText?: boolean;
}

export const RatingStars: React.FC<RatingStarsProps> = ({
  rating,
  maxRating = 5,
  size = 13,
  interactive = false,
  onRatingChange,
  showText = false,
}) => {
  const safeRating = typeof rating === 'number' && !Number.isNaN(rating) ? rating : 0;

  return (
    <div className="inline-flex items-center gap-1.5">
      <div className="flex items-center gap-0.5" role={interactive ? 'radiogroup' : undefined}>
        {Array.from({ length: maxRating }, (_, idx) => {
          const i = idx + 1;
          const isFull = safeRating >= i;
          const isHalf = safeRating >= i - 0.5 && safeRating < i;

          return (
            <button
              key={i}
              type="button"
              disabled={!interactive}
              onClick={() => interactive && onRatingChange?.(i)}
              onContextMenu={(e) => {
                if (interactive && onRatingChange) {
                  e.preventDefault();
                  onRatingChange(i - 0.5);
                }
              }}
              title={
                interactive
                  ? `Click: ${i} stars · Right-click: ${i - 0.5} stars`
                  : `${safeRating.toFixed(1)} out of ${maxRating}`
              }
              className={`relative inline-flex items-center justify-center leading-none p-0 bg-transparent border-0 ${
                interactive
                  ? 'cursor-pointer hover:scale-110 transition-transform duration-150'
                  : 'cursor-default'
              }`}
            >
              <Star
                size={size}
                className={
                  isFull
                    ? 'text-amber-400 fill-amber-400'
                    : isHalf
                    ? 'text-amber-400 fill-amber-400/50'
                    : 'text-slate-600'
                }
              />
            </button>
          );
        })}
      </div>

      {showText && (
        <span className="font-mono tabular-nums text-xs font-semibold text-amber-400">
          {safeRating.toFixed(1)}
        </span>
      )}
    </div>
  );
};
