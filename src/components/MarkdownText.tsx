import type { ReactNode } from 'react';
import { parseMarkdownSubset, type InlineToken } from '../lib/markdown-subset';

interface Props {
  text: string;
  compact?: boolean;
}

function renderInlines(tokens: InlineToken[]): ReactNode[] {
  return tokens.map((token, index) => {
    if (token.type === 'code') {
      return (
        <code
          key={index}
          className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[0.9em] text-slate-900"
        >
          {token.value}
        </code>
      );
    }
    if (token.type === 'strong') {
      return <strong key={index} className="font-semibold text-slate-900">{token.value}</strong>;
    }
    return <span key={index}>{token.value}</span>;
  });
}

/** Render a safe Markdown subset for exercise instructions and hints without dangerouslySetInnerHTML. */
export default function MarkdownText({ text, compact = false }: Props) {
  const blocks = parseMarkdownSubset(text);

  if (compact && blocks.length === 1 && blocks[0].type === 'paragraph') {
    return <>{renderInlines(blocks[0].inlines)}</>;
  }

  return (
    <div className={compact ? 'space-y-1.5' : 'space-y-2.5'}>
      {blocks.map((block, index) => {
        if (block.type === 'code') {
          return (
            <pre
              key={index}
              className="overflow-x-auto rounded-md bg-slate-900 px-3 py-2 font-mono text-xs leading-relaxed text-slate-100"
            >
              <code>{block.content}</code>
            </pre>
          );
        }
        if (block.type === 'ordered-list') {
          return (
            <ol key={index} className="list-decimal space-y-1 pl-5">
              {block.items.map((item, itemIndex) => (
                <li key={itemIndex}>{renderInlines(item)}</li>
              ))}
            </ol>
          );
        }
        return (
          <p key={index} className="leading-relaxed">
            {renderInlines(block.inlines)}
          </p>
        );
      })}
    </div>
  );
}
