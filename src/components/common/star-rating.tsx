import { IconStar, IconStarFilled } from '@tabler/icons-react';
import { cn } from '@/lib/utils';

export const STAR_COUNT = 5;

// The tabler star glyph spans x = 3..21 of its 24px viewBox; clip inside that range so a fill of 80% looks like 80% of the star.
const GLYPH_START = 3 / 24;
const GLYPH_WIDTH = 18 / 24;

interface IStarRating {
  /** Rating from 0 to 5; fractions fill the last star partially (4.8 = 4 full stars + 80% of the fifth). */
  value: number;
  /** Tailwind size classes of a single star. */
  starClassName?: string;
  className?: string;
  /** Accessible text, e.g. "4.8 out of 5". Without it the stars are decorative. */
  label?: string;
}

/** Share (0-1) of star `index` (0-based) that is filled for `value`. */
export function getStarFill(value: number, index: number): number {
  return Math.min(1, Math.max(0, value - index));
}

/** Read-only star display with fractional fill. */
export function StarRating({ value, starClassName = 'h-5 w-5', className, label }: IStarRating) {
  const clamped = Math.min(STAR_COUNT, Math.max(0, Number.isFinite(value) ? value : 0));

  return (
    <span className={cn('inline-flex items-center gap-0.5', className)} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {Array.from({ length: STAR_COUNT }, (_, index) => {
        const fill = getStarFill(clamped, index);
        const clipPercent = fill <= 0 ? 0 : fill >= 1 ? 100 : (GLYPH_START + fill * GLYPH_WIDTH) * 100;

        return (
          <span key={index} className={cn('relative inline-block shrink-0', starClassName)}>
            <IconStar className="absolute inset-0 h-full w-full text-muted-foreground/40" stroke={1.5} />
            {fill > 0 && (
              <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${clipPercent}%` }}>
                <IconStarFilled className={cn('text-amber-400', starClassName)} />
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
}
