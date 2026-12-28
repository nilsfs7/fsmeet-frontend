/**
 * Minimal Markdown subset for rich text descriptions (events and other types).
 *
 * Block syntax (at the start of a line):
 * - "# ", "## ", "### "  headings 1-3
 * - "- " or "* "         bullet list items (consecutive items form one list)
 * Other lines are plain lines; line breaks and blank lines are preserved.
 *
 * Inline syntax (only when closed on the same line and non-empty):
 * - **bold**
 * - *italic*   (only "*", never "_", so handles like mai_ballsauros stay literal)
 * - ~~strikethrough~~
 * - ***bold italic***
 *
 * Everything else stays literal, e.g. a "***" divider line, "_" or unclosed markers.
 *
 * The inline scanner is token based so further inline tokens (e.g. [text](url) links) can be added later.
 */

export type RichTextInline =
  | { type: 'text'; text: string }
  | { type: 'bold'; children: RichTextInline[] }
  | { type: 'italic'; children: RichTextInline[] }
  | { type: 'boldItalic'; children: RichTextInline[] }
  | { type: 'strikethrough'; children: RichTextInline[] };

export type RichTextBlock =
  | { type: 'lines'; lines: RichTextInline[][] }
  | { type: 'heading'; level: 1 | 2 | 3; children: RichTextInline[] }
  | { type: 'list'; items: RichTextInline[][] };

type InlineMark = 'bold' | 'italic' | 'boldItalic' | 'strikethrough';

const isWhitespace = (char: string | undefined) => char === undefined || /\s/.test(char);

function pushText(nodes: RichTextInline[], text: string): void {
  if (!text) return;
  const last = nodes[nodes.length - 1];
  if (last && last.type === 'text') {
    last.text += text;
  } else {
    nodes.push({ type: 'text', text });
  }
}

function starRunLength(text: string, index: number): number {
  let length = 0;
  while (text[index + length] === '*') length += 1;
  return length;
}

/**
 * Finds a closing run of stars for a marker of "length" stars and returns where the content ends, or -1.
 * The content must be non-empty and must not start or end with whitespace, so "2 * 3 and 4 * 5" stays literal.
 * A bold marker may also close at the end of a "***" run, so "**bold *italic***" nests correctly.
 */
function findClosingStars(text: string, contentStart: number, length: number): { contentEnd: number; markerLength: number } | -1 {
  let index = contentStart;
  while (index < text.length) {
    if (text[index] !== '*') {
      index += 1;
      continue;
    }
    const run = starRunLength(text, index);
    const closesExactly = run === length;
    const closesBoldAtEndOfTriple = length === 2 && run === 3;
    if ((closesExactly || closesBoldAtEndOfTriple) && !isWhitespace(text[contentStart])) {
      const contentEnd = closesExactly ? index : index + 1;
      if (contentEnd > contentStart && !isWhitespace(text[contentEnd - 1])) {
        return { contentEnd, markerLength: length };
      }
    }
    index += run;
  }
  return -1;
}

/** Finds a closing "~~" after non-empty content that does not start or end with whitespace. */
function findClosingTildes(text: string, contentStart: number): number {
  if (isWhitespace(text[contentStart])) return -1;
  let index = text.indexOf('~~', contentStart + 1);
  while (index !== -1) {
    if (!isWhitespace(text[index - 1])) return index;
    index = text.indexOf('~~', index + 1);
  }
  return -1;
}

function markNode(mark: InlineMark, children: RichTextInline[]): RichTextInline {
  switch (mark) {
    case 'bold':
      return { type: 'bold', children };
    case 'italic':
      return { type: 'italic', children };
    case 'boldItalic':
      return { type: 'boldItalic', children };
    default:
      return { type: 'strikethrough', children };
  }
}

export function parseRichTextInline(text: string): RichTextInline[] {
  const nodes: RichTextInline[] = [];
  let literal = '';
  let index = 0;

  const accept = (mark: InlineMark, contentStart: number, closing: number, markerLength: number) => {
    pushText(nodes, literal);
    literal = '';
    nodes.push(markNode(mark, parseRichTextInline(text.slice(contentStart, closing))));
    index = closing + markerLength;
  };

  while (index < text.length) {
    const char = text[index];

    if (char === '~' && text[index + 1] === '~') {
      const contentStart = index + 2;
      const closing = findClosingTildes(text, contentStart);
      if (closing !== -1) {
        accept('strikethrough', contentStart, closing, 2);
        continue;
      }
      literal += '~~';
      index += 2;
      continue;
    }

    if (char === '*') {
      const run = starRunLength(text, index);
      const contentStart = index + run;
      if (run <= 3) {
        const mark: InlineMark = run === 1 ? 'italic' : run === 2 ? 'bold' : 'boldItalic';
        const closing = findClosingStars(text, contentStart, run);
        if (closing !== -1) {
          accept(mark, contentStart, closing.contentEnd, closing.markerLength);
          continue;
        }
      }
      // Not a valid marker (e.g. "***" divider or unclosed): keep the whole run literal.
      literal += '*'.repeat(run);
      index += run;
      continue;
    }

    literal += char;
    index += 1;
  }

  pushText(nodes, literal);
  return nodes;
}

const HEADING_PATTERN = /^(#{1,3}) (.*)$/;
const LIST_ITEM_PATTERN = /^[-*] (.*)$/;

function splitLines(text: string): string[] {
  return text.replace(/\r\n?/g, '\n').split('\n');
}

export function parseRichText(text: string | null | undefined): RichTextBlock[] {
  if (!text) return [];
  const blocks: RichTextBlock[] = [];
  let plainLines: RichTextInline[][] | null = null;

  const flushPlainLines = () => {
    if (plainLines) blocks.push({ type: 'lines', lines: plainLines });
    plainLines = null;
  };

  for (const line of splitLines(text)) {
    const heading = HEADING_PATTERN.exec(line);
    if (heading) {
      flushPlainLines();
      blocks.push({ type: 'heading', level: heading[1].length as 1 | 2 | 3, children: parseRichTextInline(heading[2]) });
      continue;
    }

    const listItem = LIST_ITEM_PATTERN.exec(line);
    if (listItem) {
      flushPlainLines();
      const item = parseRichTextInline(listItem[1]);
      const last = blocks[blocks.length - 1];
      if (last && last.type === 'list') last.items.push(item);
      else blocks.push({ type: 'list', items: [item] });
      continue;
    }

    if (!plainLines) plainLines = [];
    plainLines.push(parseRichTextInline(line));
  }

  flushPlainLines();
  return blocks;
}

function inlineToPlainText(nodes: RichTextInline[]): string {
  return nodes.map(node => (node.type === 'text' ? node.text : inlineToPlainText(node.children))).join('');
}

/** Returns the description without Markdown markers, keeping line breaks. List items keep a "- " prefix. */
export function richTextToPlainText(text: string | null | undefined): string {
  if (!text) return '';
  const lines: string[] = [];
  for (const block of parseRichText(text)) {
    if (block.type === 'lines') {
      for (const line of block.lines) lines.push(inlineToPlainText(line));
    } else if (block.type === 'heading') {
      lines.push(inlineToPlainText(block.children));
    } else {
      for (const item of block.items) lines.push('- ' + inlineToPlainText(item));
    }
  }
  return lines.join('\n');
}
