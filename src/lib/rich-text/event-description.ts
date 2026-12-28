/**
 * Minimal rich-text subset for event descriptions.
 *
 * Supported markers (only when closed on the same line and non-empty):
 * - **bold**
 * - ++underline++
 *
 * Everything else stays literal, e.g. a "***" divider, "_" in handles or unclosed markers.
 * Line breaks are preserved as separate lines.
 *
 * The inline scanner is token based so further inline tokens (e.g. [text](url) links) can be added later.
 */

export type RichTextInline = { type: 'text'; text: string } | { type: 'bold'; children: RichTextInline[] } | { type: 'underline'; children: RichTextInline[] };

export interface RichTextLine {
  children: RichTextInline[];
}

interface MarkDefinition {
  marker: string;
  type: 'bold' | 'underline';
}

const MARKS: readonly MarkDefinition[] = [
  { marker: '**', type: 'bold' },
  { marker: '++', type: 'underline' },
];

function markAt(text: string, index: number): MarkDefinition | undefined {
  return MARKS.find(mark => text.startsWith(mark.marker, index));
}

/** Finds the next closing marker after a non-empty content on the same line, or -1. */
function findClosingMarker(text: string, contentStart: number, mark: MarkDefinition): number {
  const closing = text.indexOf(mark.marker, contentStart + 1);
  if (closing === -1 || closing === contentStart) return -1;
  return closing;
}

function pushText(nodes: RichTextInline[], text: string): void {
  if (!text) return;
  const last = nodes[nodes.length - 1];
  if (last && last.type === 'text') {
    last.text += text;
  } else {
    nodes.push({ type: 'text', text });
  }
}

export function parseRichTextInline(text: string): RichTextInline[] {
  const nodes: RichTextInline[] = [];
  let literal = '';
  let index = 0;

  while (index < text.length) {
    const mark = markAt(text, index);
    if (mark) {
      const contentStart = index + mark.marker.length;
      const closing = findClosingMarker(text, contentStart, mark);
      if (closing !== -1) {
        pushText(nodes, literal);
        literal = '';
        const children = parseRichTextInline(text.slice(contentStart, closing));
        nodes.push(mark.type === 'bold' ? { type: 'bold', children } : { type: 'underline', children });
        index = closing + mark.marker.length;
        continue;
      }
      // Not a valid marker: keep it literal and do not reinterpret its second character.
      literal += mark.marker;
      index += mark.marker.length;
      continue;
    }
    literal += text[index];
    index += 1;
  }

  pushText(nodes, literal);
  return nodes;
}

function splitLines(text: string): string[] {
  return text.replace(/\r\n?/g, '\n').split('\n');
}

export function parseEventDescription(text: string | null | undefined): RichTextLine[] {
  if (!text) return [];
  return splitLines(text).map(line => ({ children: parseRichTextInline(line) }));
}

function inlineToPlainText(nodes: RichTextInline[]): string {
  return nodes.map(node => (node.type === 'text' ? node.text : inlineToPlainText(node.children))).join('');
}

/** Returns the description without formatting markers, keeping line breaks. */
export function eventDescriptionToPlainText(text: string | null | undefined): string {
  if (!text) return '';
  return parseEventDescription(text)
    .map(line => inlineToPlainText(line.children))
    .join('\n');
}
