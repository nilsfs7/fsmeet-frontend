'use client';

import { useLayoutEffect, useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react';
import { Bold, Underline } from 'lucide-react';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { FieldLabel } from '@/components/common/field-label';

interface IEventDescriptionEditorProps {
  id: string;
  label: string;
  placeholder?: string;
  value: string;
  boldLabel: string;
  underlineLabel: string;
  onChange?: (event: ChangeEvent<HTMLTextAreaElement>) => void;
}

type Marker = '**' | '++';

interface Selection {
  start: number;
  end: number;
}

/** Wraps or unwraps the selection with a marker. Without a selection the marker pair is inserted around the cursor. */
export function toggleMarker(value: string, selection: Selection, marker: Marker): { value: string; selection: Selection } {
  const start = Math.min(selection.start, selection.end);
  const end = Math.max(selection.start, selection.end);
  const selected = value.slice(start, end);
  const len = marker.length;

  // Selection includes the markers: **text**
  if (selected.length >= 2 * len && selected.startsWith(marker) && selected.endsWith(marker)) {
    const inner = selected.slice(len, selected.length - len);
    return {
      value: value.slice(0, start) + inner + value.slice(end),
      selection: { start, end: start + inner.length },
    };
  }

  // Markers sit directly around the selection: **[text]**
  if (start >= len && value.slice(start - len, start) === marker && value.slice(end, end + len) === marker) {
    return {
      value: value.slice(0, start - len) + selected + value.slice(end + len),
      selection: { start: start - len, end: end - len },
    };
  }

  return {
    value: value.slice(0, start) + marker + selected + marker + value.slice(end),
    selection: { start: start + len, end: end + len },
  };
}

const toolbarButtonClass =
  'inline-flex h-8 w-8 items-center justify-center rounded-md text-foreground/80 transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand/40 disabled:cursor-not-allowed disabled:opacity-50';

/** Textarea for event descriptions with a small toolbar that inserts **bold** and ++underline++ markers. */
export function EventDescriptionEditor({ id, label, placeholder, value, boldLabel, underlineLabel, onChange }: IEventDescriptionEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const pendingSelection = useRef<Selection | null>(null);
  const [, forceRender] = useState(0);

  useLayoutEffect(() => {
    const pending = pendingSelection.current;
    const textarea = textareaRef.current;
    if (!pending || !textarea) return;
    pendingSelection.current = null;
    textarea.focus();
    textarea.setSelectionRange(pending.start, pending.end);
  });

  const applyMarker = (marker: Marker) => {
    const textarea = textareaRef.current;
    if (!textarea || !onChange) return;
    const result = toggleMarker(value, { start: textarea.selectionStart, end: textarea.selectionEnd }, marker);
    pendingSelection.current = result.selection;
    // Keep the same contract as a native textarea change event.
    onChange({ target: { value: result.value }, currentTarget: { value: result.value } } as unknown as ChangeEvent<HTMLTextAreaElement>);
    if (result.value === value) forceRender(n => n + 1);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (!(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey) return;
    const key = event.key.toLowerCase();
    if (key === 'b') {
      event.preventDefault();
      applyMarker('**');
    } else if (key === 'u') {
      event.preventDefault();
      applyMarker('++');
    }
  };

  const toolbarButton = (marker: Marker, buttonLabel: string, Icon: typeof Bold) => (
    <button
      type="button"
      className={toolbarButtonClass}
      aria-label={buttonLabel}
      title={buttonLabel}
      disabled={!onChange}
      // Keep the textarea selection while clicking the toolbar.
      onMouseDown={event => event.preventDefault()}
      onClick={() => applyMarker(marker)}
    >
      <Icon className="h-4 w-4" strokeWidth={2} aria-hidden />
    </button>
  );

  return (
    <div className="flex flex-col gap-1.5">
      <FieldLabel id={id} label={label} className="text-sm font-medium leading-none" />
      <div className="overflow-hidden rounded-lg border border-input bg-background shadow-xs transition-colors focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/15">
        <div role="toolbar" aria-label={label} aria-controls={id} className="flex items-center gap-0.5 border-b border-border/70 bg-muted/30 px-1.5 py-1">
          {toolbarButton('**', boldLabel, Bold)}
          {toolbarButton('++', underlineLabel, Underline)}
        </div>
        <Textarea
          ref={textareaRef}
          id={id}
          className={cn('min-h-20 resize-y rounded-none border-0 shadow-none hover:border-0 focus-visible:border-0 focus-visible:ring-0')}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          onKeyDown={handleKeyDown}
        />
      </div>
    </div>
  );
}
