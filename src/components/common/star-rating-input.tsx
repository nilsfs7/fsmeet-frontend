'use client';

import { useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { IconStar, IconStarFilled } from '@tabler/icons-react';
import { cn } from '@/lib/utils';
import { STAR_COUNT } from './star-rating';

interface IStarRatingInput {
  /** Selected rating (1-5) or 0 for none. */
  value: number;
  onChange: (value: number) => void;
  /** Accessible label of the whole group, e.g. "Overall rating". */
  label: string;
  /** Accessible label of a single star button, e.g. "3 stars". */
  starLabel: (stars: number) => string;
  className?: string;
}

/** Star picker: a radio group (arrow keys move + select, Home/End jump), with hover preview. */
export function StarRatingInput({ value, onChange, label, starLabel, className }: IStarRatingInput) {
  const [hover, setHover] = useState(0);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const shown = hover || value;

  const select = (stars: number) => {
    onChange(stars);
    refs.current[stars - 1]?.focus();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, stars: number) => {
    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowUp':
        event.preventDefault();
        select(Math.min(STAR_COUNT, stars + 1));
        break;
      case 'ArrowLeft':
      case 'ArrowDown':
        event.preventDefault();
        select(Math.max(1, stars - 1));
        break;
      case 'Home':
        event.preventDefault();
        select(1);
        break;
      case 'End':
        event.preventDefault();
        select(STAR_COUNT);
        break;
    }
  };

  return (
    <div role="radiogroup" aria-label={label} className={cn('inline-flex items-center gap-1', className)} onMouseLeave={() => setHover(0)}>
      {Array.from({ length: STAR_COUNT }, (_, index) => {
        const stars = index + 1;
        const checked = value === stars;
        const filled = stars <= shown;

        return (
          <button
            key={stars}
            ref={element => {
              refs.current[index] = element;
            }}
            type="button"
            role="radio"
            aria-checked={checked}
            aria-label={starLabel(stars)}
            title={starLabel(stars)}
            // roving tabindex: one tab stop, on the selected star (or the first one if nothing is selected)
            tabIndex={checked || (value === 0 && stars === 1) ? 0 : -1}
            className="rounded-md p-0.5 outline-none transition-transform hover:scale-110 focus-visible:ring-2 focus-visible:ring-ring"
            onClick={() => onChange(stars)}
            onMouseEnter={() => setHover(stars)}
            onKeyDown={event => onKeyDown(event, stars)}
          >
            {filled ? <IconStarFilled className="h-9 w-9 text-amber-400" /> : <IconStar className="h-9 w-9 text-muted-foreground/50" stroke={1.5} />}
          </button>
        );
      })}
    </div>
  );
}
