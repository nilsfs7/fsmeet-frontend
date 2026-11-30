'use client';

import { useState, type PointerEvent } from 'react';
import { IconLock, IconWorld } from '@tabler/icons-react';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

export type FieldVisibility = 'public' | 'shared';

/** Globe (public) or lock (shared only in certain cases) with a tooltip. */
export function FieldVisibilityIcon({ visibility, tooltip, className }: { visibility: FieldVisibility; tooltip: string; className?: string }) {
  const [open, setOpen] = useState(false);
  const Icon = visibility === 'public' ? IconWorld : IconLock;

  return (
    <TooltipProvider delayDuration={200}>
      <Tooltip open={open} onOpenChange={setOpen}>
        <TooltipTrigger asChild>
          <button
            type="button"
            aria-label={tooltip}
            aria-expanded={open}
            className={cn('inline-flex shrink-0 rounded-md p-0.5 text-muted-foreground hover:text-foreground', className)}
            onClick={event => {
              event.preventDefault();
              event.stopPropagation();
              setOpen(value => !value);
            }}
            onPointerEnter={(event: PointerEvent<HTMLButtonElement>) => {
              if (event.pointerType !== 'touch') setOpen(true);
            }}
            onPointerLeave={(event: PointerEvent<HTMLButtonElement>) => {
              if (event.pointerType !== 'touch') setOpen(false);
            }}
          >
            <Icon className="h-4 w-4" stroke={1.75} aria-hidden />
          </button>
        </TooltipTrigger>
        <TooltipContent side="top" align="start" sideOffset={6} className="max-w-xs text-left">
          <p>{tooltip}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

export function FieldLabel({
  id,
  label,
  tooltip,
  required,
  visibility,
  visibilityTooltip,
  className,
}: {
  id: string;
  label: string;
  tooltip?: string;
  /** Shows a red asterisk after the label; the control should also set aria-required. */
  required?: boolean;
  visibility?: FieldVisibility;
  visibilityTooltip?: string;
  className: string;
}) {
  const [open, setOpen] = useState(false);

  const labelText = (
    <>
      {label}
      {required && (
        <span className="ms-0.5 text-critical" aria-hidden="true">
          *
        </span>
      )}
    </>
  );

  const visibilityIcon = visibility && visibilityTooltip ? <FieldVisibilityIcon visibility={visibility} tooltip={visibilityTooltip} /> : null;

  const labelControl = tooltip ? (
    <TooltipProvider delayDuration={200}>
      <Tooltip open={open} onOpenChange={setOpen}>
        <TooltipTrigger asChild>
          <button
            type="button"
            aria-label={label}
            aria-expanded={open}
            className={cn(
              'w-fit max-w-full self-start justify-self-start text-left',
              'cursor-help underline decoration-dotted decoration-muted-foreground underline-offset-2',
              className,
            )}
            onClick={event => {
              event.preventDefault();
              setOpen(value => !value);
            }}
            onPointerEnter={(event: PointerEvent<HTMLButtonElement>) => {
              if (event.pointerType !== 'touch') setOpen(true);
            }}
            onPointerLeave={(event: PointerEvent<HTMLButtonElement>) => {
              if (event.pointerType !== 'touch') setOpen(false);
            }}
          >
            {labelText}
          </button>
        </TooltipTrigger>
        <TooltipContent side="top" align="start" sideOffset={6} className="max-w-xs text-left">
          <p>{tooltip}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  ) : (
    <label htmlFor={id} className={className}>
      {labelText}
    </label>
  );

  if (!visibilityIcon) {
    return labelControl;
  }

  return <span className="inline-flex min-w-0 max-w-full items-center gap-1">{labelControl}{visibilityIcon}</span>;
}
