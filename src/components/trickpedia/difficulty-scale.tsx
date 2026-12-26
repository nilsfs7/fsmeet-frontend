'use client';

import { TRICK_DIFFICULTIES } from '@/domain/constants/trickpedia';
import { cn } from '@/lib/utils';

interface IDifficultyScale {
  id: string;
  label: string;
  value: number | null;
  disabled?: boolean;
  invalid?: boolean;
  onChange: (difficulty: number) => void;
}

/** Ten buttons from 1 (easiest) to 10 (hardest). */
export function DifficultyScale({ id, label, value, disabled = false, invalid = false, onChange }: IDifficultyScale) {
  return (
    <div id={id} role="group" aria-label={label} className="grid grid-cols-5 gap-1.5 sm:grid-cols-10">
      {TRICK_DIFFICULTIES.map(difficulty => (
        <button
          key={difficulty}
          type="button"
          aria-pressed={value === difficulty}
          disabled={disabled}
          onClick={() => onChange(difficulty)}
          className={cn(
            'h-10 min-w-0 rounded-xl border text-sm font-semibold transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand',
            value === difficulty ? 'border-brand bg-brand text-brand-foreground' : 'border-border bg-background text-foreground hover:bg-muted',
            invalid && value === null && 'border-critical',
            disabled && 'cursor-not-allowed opacity-50 hover:bg-background',
          )}
        >
          {difficulty}
        </button>
      ))}
    </div>
  );
}
