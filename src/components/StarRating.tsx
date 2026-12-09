import React from 'react';
import { Star } from 'lucide-react';

interface StarRatingProps {
  rating: number;
  reviewCount?: number;
  size?: 'sm' | 'md';
  onClick?: () => void;
}

export const StarRating: React.FC<StarRatingProps> = ({
  rating,
  reviewCount,
  size = 'sm',
  onClick,
}) => {
  const iconSize = size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4';
  const fullStars = Math.floor(rating);
  const hasHalf = rating - fullStars >= 0.4;

  return (
    <div className="inline-flex items-center gap-1.5">
      <div className="flex items-center gap-0.5" aria-label={`Rated ${rating} out of 5 stars`}>
        {[0, 1, 2, 3, 4].map((idx) => {
          const filled = idx < fullStars || (idx === fullStars && hasHalf);
          return (
            <Star
              key={idx}
              className={`${iconSize} ${
                filled ? 'fill-amber-400 text-amber-500' : 'fill-slate-200 text-slate-300'
              }`}
            />
          );
        })}
      </div>
      {typeof reviewCount === 'number' && (
        <button
          type="button"
          onClick={onClick}
          className={`tabular-nums text-sky-700 hover:text-amber-700 hover:underline transition-colors ${
            size === 'sm' ? 'text-xs' : 'text-sm'
          } ${onClick ? 'cursor-pointer' : 'cursor-default'}`}
        >
          {reviewCount.toLocaleString()}
        </button>
      )}
    </div>
  );
};
