'use client';

import type { ChangeEvent, KeyboardEvent } from 'react';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { FieldLabel, type FieldVisibility } from '@/components/common/field-label';

interface ITextInput {
  id: string;
  label: string;
  /** Optional help: hover on desktop, tap label to toggle on touch. */
  labelTooltip?: string;
  labelOnTop?: boolean;
  placeholder?: string;
  defValue?: string;
  value?: string;
  maxInputLength?: number;
  resizable?: boolean;
  visibility?: FieldVisibility;
  visibilityTooltip?: string;
  onChange?: (event: ChangeEvent<HTMLTextAreaElement>) => void;
  onKeyDown?: (event: KeyboardEvent<HTMLTextAreaElement>) => void;
}

const labelClass = 'text-sm font-medium leading-none';

const TextInputLarge = ({
  id,
  label,
  labelTooltip,
  labelOnTop = true,
  placeholder,
  defValue,
  value,
  maxInputLength,
  resizable = false,
  visibility,
  visibilityTooltip,
  onChange,
  onKeyDown,
}: ITextInput) => {
  const inputClass = cn('min-h-20 w-full', resizable ? 'resize-y' : 'resize-none');

  const input = (
    <Textarea
      id={id}
      className={inputClass}
      placeholder={placeholder}
      maxLength={maxInputLength}
      defaultValue={defValue}
      value={value}
      onChange={onChange}
      onKeyDown={onKeyDown}
    />
  );

  const lengthHint =
    maxInputLength != null ? (
      <p className="text-end text-xs text-muted-foreground">{`(${value?.length ?? 0}/${maxInputLength})`}</p>
    ) : null;

  const fieldLabel = (
    <FieldLabel
      id={id}
      label={label}
      tooltip={labelTooltip}
      visibility={visibility}
      visibilityTooltip={visibilityTooltip}
      className={labelOnTop ? labelClass : cn('pt-2', labelClass)}
    />
  );

  return (
    <div className={cn(labelOnTop ? 'flex flex-col gap-1.5' : 'grid grid-cols-2 items-start gap-x-2 gap-y-1')}>
      {labelOnTop ? (
        <>
          {fieldLabel}
          {input}
          {lengthHint}
        </>
      ) : (
        <>
          {fieldLabel}
          <div className="flex min-w-0 flex-col gap-1">
            {input}
            {lengthHint}
          </div>
        </>
      )}
    </div>
  );
};

export default TextInputLarge;
