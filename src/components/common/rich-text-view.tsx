import { Fragment, type ReactNode } from 'react';
import { parseEventDescription, type RichTextInline } from '@/lib/rich-text/event-description';
import { cn } from '@/lib/utils';

function renderInline(nodes: RichTextInline[], keyPrefix: string): ReactNode[] {
  return nodes.map((node, index) => {
    const key = keyPrefix + '-' + index;
    switch (node.type) {
      case 'bold':
        return <strong key={key}>{renderInline(node.children, key)}</strong>;
      case 'italic':
        return <em key={key}>{renderInline(node.children, key)}</em>;
      case 'boldItalic':
        return (
          <strong key={key}>
            <em>{renderInline(node.children, key)}</em>
          </strong>
        );
      case 'strikethrough':
        return <s key={key}>{renderInline(node.children, key)}</s>;
      default:
        return <Fragment key={key}>{node.text}</Fragment>;
    }
  });
}

const headingClass: Record<1 | 2 | 3, string> = {
  1: 'mt-3 mb-1 text-lg font-semibold leading-snug text-foreground first:mt-0',
  2: 'mt-3 mb-1 text-base font-semibold leading-snug text-foreground first:mt-0',
  3: 'mt-2 mb-0.5 text-[15px] font-semibold leading-snug text-foreground first:mt-0',
};

interface IRichTextViewProps {
  text: string | null | undefined;
  className?: string;
}

/** Renders an event description with the supported Markdown subset as React elements (no HTML injection). */
export function RichTextView({ text, className }: IRichTextViewProps) {
  const blocks = parseEventDescription(text);

  return (
    <div className={cn('whitespace-pre-wrap wrap-break-word', className)}>
      {blocks.map((block, blockIndex) => {
        const key = String(blockIndex);
        if (block.type === 'heading') {
          const Heading = ('h' + block.level) as 'h1' | 'h2' | 'h3';
          return (
            <Heading key={key} className={headingClass[block.level]}>
              {renderInline(block.children, key)}
            </Heading>
          );
        }
        if (block.type === 'list') {
          return (
            <ul key={key} className="my-1 list-disc ps-5 first:mt-0 last:mb-0">
              {block.items.map((item, itemIndex) => (
                <li key={itemIndex}>{renderInline(item, key + '-' + itemIndex)}</li>
              ))}
            </ul>
          );
        }
        return (
          <Fragment key={key}>
            {block.lines.map((line, lineIndex) => (
              <Fragment key={lineIndex}>
                {lineIndex > 0 && '\n'}
                {renderInline(line, key + '-' + lineIndex)}
              </Fragment>
            ))}
          </Fragment>
        );
      })}
    </div>
  );
}
