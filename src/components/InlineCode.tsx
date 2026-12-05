import type { ReactNode } from 'react';

/** Render backtick-wrapped inline code spans safely as JSX <code> elements. */
export function renderInlineCode(text: string): ReactNode[] {
  return text.split(/(`[^`]*`)/u).map((part, index) => {
    if (part.length >= 2 && part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={index}
          className="border border-[var(--pixel-border)] bg-[var(--pixel-surface)] px-1.5 py-0.5 font-mono text-[0.9em] text-[var(--pixel-accent-soft)]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={index}>{part}</span>;
  });
}
