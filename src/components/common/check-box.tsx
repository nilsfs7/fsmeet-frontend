'use client';

import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';
import { FieldLabel, FieldVisibilityIcon, type FieldVisibility } from './field-label';

interface ICheckBoxInput {
  id: string;
  label: string;
  labelTooltip?: string;
  visibility?: FieldVisibility;
  visibilityTooltip?: string;
  value?: boolean;
  disabled?: boolean;
  onChange?: (event: any) => void;
}

/** Checkbox as a full-width tappable row (checkbox first, label next to it). */
const CheckBox = ({ id, label, labelTooltip, visibility, visibilityTooltip, value, disabled = false, onChange }: ICheckBoxInput) => {
  const rowClassName = cn(
    'flex min-h-11 w-full min-w-0 items-center gap-3 rounded-xl border px-3 py-2 text-sm font-medium leading-snug transition-colors',
    value ? 'border-brand/40 bg-brand-soft/50 text-foreground' : 'border-border bg-background text-foreground hover:bg-muted/60',
    disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer',
  );

  if (!labelTooltip) {
    return (
      <label htmlFor={id} className={rowClassName}>
        <Checkbox id={id} checked={value} disabled={disabled} onCheckedChange={() => onChange?.({})} className="shrink-0" />
        <span className="inline-flex min-w-0 items-center gap-1.5">
          <span className="min-w-0">{label}</span>
          {visibility && visibilityTooltip && <FieldVisibilityIcon visibility={visibility} tooltip={visibilityTooltip} />}
        </span>
      </label>
    );
  }

  return (
    <div className={rowClassName}>
      <Checkbox id={id} checked={value} disabled={disabled} onCheckedChange={() => onChange?.({})} className="shrink-0" />
      <FieldLabel id={id} label={label} tooltip={labelTooltip} visibility={visibility} visibilityTooltip={visibilityTooltip} className="min-w-0 self-center text-sm font-medium leading-snug" />
    </div>
  );
};

export default CheckBox;
