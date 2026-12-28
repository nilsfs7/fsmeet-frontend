import { Fragment, type ReactNode } from 'react';
import { parseEventDescription, type RichTextInline } from '@/lib/rich-text/event-description';
import { cn } from '@/lib/utils';

function renderInline(nodes: RichTextInline[], keyPrefix: string): ReactNode[] {
  return nodes.map((node, index) => {
    const key = `${keyPrefix}-${index}`;
    switch (node.type) {
      case 'bold':
        return <strong key={key}>{renderInline(node.children, key)}</strong>;
      case 'underline':
        return <u key={key}>{renderInline(node.children, key)}</u>;
      default:
        return <Fragment key={key}>{node.text}</Fragment>;
    }
  });
}

interface IRichTextViewProps {
  text: string | null | undefined;
  className?: string;
}

/** Renders an event description with bold, underline and line breaks as React elements (no HTML injection). */
export function RichTextView({ text, className }: IRichTextViewProps) {
  const lines = parseEventDescription(text);

  return (
    <div className={cn('whitespace-pre-wrap wrap-break-word', className)}>
      {lines.map((line, index) => (
        <Fragment key={index}>
          {index > 0 && '\n'}
          {renderInline(line.children, String(index))}
        </Fragment>
      ))}
    </div>
  );
}
