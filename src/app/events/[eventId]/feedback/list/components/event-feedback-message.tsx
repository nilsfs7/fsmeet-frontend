'use client';

import { useId, useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';

/** About two to three lines of typical body text; enough to get the gist without a wall of text. */
export const FEEDBACK_PREVIEW_MAX_WORDS = 40;
/** Caps a preview that has almost no spaces (or one enormous token), ~3–4 lines at the list width. */
export const FEEDBACK_PREVIEW_MAX_CHARS = 280;

/** First N words of a comment, also capped by characters. Line breaks between kept words are preserved. */
export function truncateFeedbackMessage(
  text: string,
  maxWords = FEEDBACK_PREVIEW_MAX_WORDS,
  maxChars = FEEDBACK_PREVIEW_MAX_CHARS,
): { preview: string; isTruncated: boolean } {
  const tokens = text.match(/\S+\s*/g);
  if (!tokens) {
    return { preview: text, isTruncated: false };
  }

  let preview = '';
  let words = 0;
  for (const token of tokens) {
    const word = token.trimEnd();
    if (words >= maxWords || preview.length + word.length > maxChars) {
      break;
    }
    preview += token;
    words += 1;
  }
  preview = preview.trimEnd();

  // one oversized token with no spaces: show a hard character cap
  if (preview.length === 0 && text.length > 0) {
    preview = text.slice(0, maxChars);
  }

  return { preview, isTruncated: preview.length < text.trimEnd().length };
}

/** Comment body: short texts stay open; long ones start collapsed with a show-more toggle. */
export function EventFeedbackMessage({ message }: { message: string }) {
  const t = useTranslations('/events/eventid/feedback/list');
  const textId = useId();
  const { preview, isTruncated } = useMemo(() => truncateFeedbackMessage(message), [message]);
  const [expanded, setExpanded] = useState(false);

  if (!isTruncated) {
    return <p className="whitespace-pre-wrap break-words text-sm text-foreground">{message}</p>;
  }

  return (
    <div>
      <p id={textId} className="whitespace-pre-wrap break-words text-sm text-foreground">
        {expanded ? message : `${preview}…`}
      </p>
      <button
        type="button"
        className="mt-1 text-sm font-medium text-brand-strong underline-offset-2 hover:underline"
        aria-expanded={expanded}
        aria-controls={textId}
        onClick={() => setExpanded(value => !value)}
      >
        {expanded ? t('btnShowLess') : t('btnShowMore')}
      </button>
    </div>
  );
}
