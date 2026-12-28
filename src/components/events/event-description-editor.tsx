'use client';

import { useLayoutEffect, useRef, useState, type ChangeEvent, type KeyboardEvent, type ReactNode } from 'react';
import { Bold, Heading1, Heading2, Heading3, Italic, List, Strikethrough } from 'lucide-react';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { FieldLabel } from '@/components/common/field-label';

export interface EventDescriptionEditorLabels {
  bold: string;
  italic: string;
  strikethrough: string;
  heading1: string;
  heading2: string;
  heading3: string;
  bulletList: string;
}

interface IEventDescriptionEditorProps {
  id: string;
  label: string;
  placeholder?: string;
  value: string;
  labels: EventDescriptionEditorLabels;
  onChange?: (event: ChangeEvent<HTMLTextAreaElement>) => void;
}

type Marker = '**' | '*' | '~~';

interface Selection {
  start: number;
  end: number;
}

interface EditResult {
  value: string;
  selection: Selection;
}

const isStar = (char: string | undefined) => char === '*';

/** True if the marker at "index" is a single "*" and not part of "**" or "***". */
function isSingleStarAt(value: string, index: number): boolean {
  return isStar(value[index]) && !isStar(value[index - 1]) && !isStar(value[index + 1]);
}

/** Wraps or unwraps the selection with an inline marker. Without a selection the marker pair is inserted around the cursor. */
export function toggleMarker(value: string, selection: Selection, marker: Marker): EditResult {
  const start = Math.min(selection.start, selection.end);
  const end = Math.max(selection.start, selection.end);
  const selected = value.slice(start, end);
  const len = marker.length;

  const isMarkerBefore = (index: number) => {
    if (index < len || value.slice(index - len, index) !== marker) return false;
    return marker !== '*' || isSingleStarAt(value, index - 1);
  };
  const isMarkerAfter = (index: number) => {
    if (value.slice(index, index + len) !== marker) return false;
    return marker !== '*' || isSingleStarAt(value, index);
  };
  const selectionIsWrapped =
    selected.length >= 2 * len &&
    selected.startsWith(marker) &&
    selected.endsWith(marker) &&
    (marker !== '*' || (selected.length >= 3 && !selected.startsWith('**') && !selected.endsWith('**')));

  // Selection includes the markers: **text**
  if (selectionIsWrapped) {
    const inner = selected.slice(len, selected.length - len);
    return {
      value: value.slice(0, start) + inner + value.slice(end),
      selection: { start, end: start + inner.length },
    };
  }

  // Markers sit directly around the selection: **[text]**
  if (isMarkerBefore(start) && isMarkerAfter(end)) {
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

const HEADING_PREFIX = /^(#{1,3}) /;
const LIST_PREFIX = /^[-*] /;

/** Expands the selection to whole lines. A selection ending right after a line break does not include the next line. */
function selectedLineRange(value: string, selection: Selection): { lineStart: number; lineEnd: number } {
  const start = Math.min(selection.start, selection.end);
  let end = Math.max(selection.start, selection.end);
  if (end > start && value[end - 1] === '\n') end -= 1;
  const lineStart = value.lastIndexOf('\n', start - 1) + 1;
  const nextBreak = value.indexOf('\n', end);
  return { lineStart, lineEnd: nextBreak === -1 ? value.length : nextBreak };
}

function replaceLines(value: string, selection: Selection, transform: (lines: string[]) => string[]): EditResult {
  const { lineStart, lineEnd } = selectedLineRange(value, selection);
  const replacement = transform(value.slice(lineStart, lineEnd).split('\n')).join('\n');
  return {
    value: value.slice(0, lineStart) + replacement + value.slice(lineEnd),
    selection: { start: lineStart, end: lineStart + replacement.length },
  };
}

/** Adds the heading prefix of the given level to the selected lines, or removes it if all of them already have it. */
export function toggleHeading(value: string, selection: Selection, level: 1 | 2 | 3): EditResult {
  const prefix = '#'.repeat(level) + ' ';
  return replaceLines(value, selection, lines => {
    const allHaveLevel = lines.every(line => line.startsWith(prefix));
    return lines.map(line => {
      const withoutPrefix = line.replace(HEADING_PREFIX, '').replace(LIST_PREFIX, '');
      return allHaveLevel ? withoutPrefix : prefix + withoutPrefix;
    });
  });
}

/** Adds "- " to the selected lines, or removes the list prefix if all of them already are list items. */
export function toggleBulletList(value: string, selection: Selection): EditResult {
  return replaceLines(value, selection, lines => {
    const allAreItems = lines.every(line => LIST_PREFIX.test(line));
    return lines.map(line => {
      const withoutPrefix = line.replace(HEADING_PREFIX, '').replace(LIST_PREFIX, '');
      return allAreItems ? withoutPrefix : '- ' + withoutPrefix;
    });
  });
}

const toolbarButtonClass =
  'inline-flex h-8 min-w-8 items-center justify-center rounded-md px-1 text-foreground/80 transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand/40 disabled:cursor-not-allowed disabled:opacity-50';

const toolbarSeparatorClass = 'mx-1 h-5 w-px bg-border';

interface ToolbarButtonProps {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: ReactNode;
}

function ToolbarButton({ label, disabled, onClick, children }: ToolbarButtonProps) {
  return (
    <button
      type="button"
      className={toolbarButtonClass}
      aria-label={label}
      title={label}
      disabled={disabled}
      // Keep the textarea selection while clicking the toolbar.
      onMouseDown={event => event.preventDefault()}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

/** Textarea for event descriptions with a toolbar that inserts the supported Markdown markers. */
export function EventDescriptionEditor({ id, label, placeholder, value, labels, onChange }: IEventDescriptionEditorProps) {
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

  const apply = (edit: (value: string, selection: Selection) => EditResult) => {
    const textarea = textareaRef.current;
    if (!textarea || !onChange) return;
    const result = edit(value, { start: textarea.selectionStart, end: textarea.selectionEnd });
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
      apply((text, selection) => toggleMarker(text, selection, '**'));
    } else if (key === 'i') {
      event.preventDefault();
      apply((text, selection) => toggleMarker(text, selection, '*'));
    }
  };

  const iconClass = 'h-4 w-4';

  return (
    <div className="flex flex-col gap-1.5">
      <FieldLabel id={id} label={label} className="text-sm font-medium leading-none" />
      <div className="overflow-hidden rounded-lg border border-input bg-background shadow-xs transition-colors focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/15">
        <div role="toolbar" aria-label={label} aria-controls={id} className="flex flex-wrap items-center gap-0.5 border-b border-border/70 bg-muted/30 px-1.5 py-1">
          <ToolbarButton label={labels.bold} disabled={!onChange} onClick={() => apply((text, selection) => toggleMarker(text, selection, '**'))}>
            <Bold className={iconClass} strokeWidth={2} aria-hidden />
          </ToolbarButton>
          <ToolbarButton label={labels.italic} disabled={!onChange} onClick={() => apply((text, selection) => toggleMarker(text, selection, '*'))}>
            <Italic className={iconClass} strokeWidth={2} aria-hidden />
          </ToolbarButton>
          <ToolbarButton label={labels.strikethrough} disabled={!onChange} onClick={() => apply((text, selection) => toggleMarker(text, selection, '~~'))}>
            <Strikethrough className={iconClass} strokeWidth={2} aria-hidden />
          </ToolbarButton>
          <span className={toolbarSeparatorClass} aria-hidden />
          <ToolbarButton label={labels.heading1} disabled={!onChange} onClick={() => apply((text, selection) => toggleHeading(text, selection, 1))}>
            <Heading1 className={iconClass} strokeWidth={2} aria-hidden />
          </ToolbarButton>
          <ToolbarButton label={labels.heading2} disabled={!onChange} onClick={() => apply((text, selection) => toggleHeading(text, selection, 2))}>
            <Heading2 className={iconClass} strokeWidth={2} aria-hidden />
          </ToolbarButton>
          <ToolbarButton label={labels.heading3} disabled={!onChange} onClick={() => apply((text, selection) => toggleHeading(text, selection, 3))}>
            <Heading3 className={iconClass} strokeWidth={2} aria-hidden />
          </ToolbarButton>
          <span className={toolbarSeparatorClass} aria-hidden />
          <ToolbarButton label={labels.bulletList} disabled={!onChange} onClick={() => apply(toggleBulletList)}>
            <List className={iconClass} strokeWidth={2} aria-hidden />
          </ToolbarButton>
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
