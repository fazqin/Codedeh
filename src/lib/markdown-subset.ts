export type InlineToken =
  | { type: 'text'; value: string }
  | { type: 'code'; value: string }
  | { type: 'strong'; value: string };

export type MarkdownBlock =
  | { type: 'paragraph'; inlines: InlineToken[] }
  | { type: 'ordered-list'; items: InlineToken[][] }
  | { type: 'code'; lang: string; content: string };

/** Parse inline code (`...`) and bold (**...**) safely into plain text tokens. */
export function parseInlineTokens(text: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  const pattern = /(`[^`]+`|\*\*[^*]+\*\*)/gu;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: 'text', value: text.slice(lastIndex, match.index) });
    }
    const token = match[0];
    if (token.startsWith('`')) {
      tokens.push({ type: 'code', value: token.slice(1, -1) });
    } else {
      tokens.push({ type: 'strong', value: token.slice(2, -2) });
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    tokens.push({ type: 'text', value: text.slice(lastIndex) });
  }
  return tokens;
}

/** Parse a safe subset of Markdown: paragraphs, ordered lists, inline code, bold, and fenced code blocks. */
export function parseMarkdownSubset(input: string): MarkdownBlock[] {
  const lines = input.replace(/\r\n/gu, '\n').split('\n');
  const blocks: MarkdownBlock[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];
    const trimmed = line.trim();

    if (!trimmed) {
      index += 1;
      continue;
    }

    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      index += 1;
      while (index < lines.length && !lines[index].trim().startsWith('```')) {
        codeLines.push(lines[index]);
        index += 1;
      }
      if (index < lines.length && lines[index].trim().startsWith('```')) {
        index += 1;
      }
      blocks.push({ type: 'code', lang, content: codeLines.join('\n') });
      continue;
    }

    if (/^\d+\.\s+/u.test(trimmed)) {
      const items: InlineToken[][] = [];
      while (index < lines.length) {
        const itemMatch = lines[index].trim().match(/^\d+\.\s+(.+)$/u);
        if (!itemMatch) break;
        items.push(parseInlineTokens(itemMatch[1]));
        index += 1;
      }
      blocks.push({ type: 'ordered-list', items });
      continue;
    }

    const paragraphLines: string[] = [];
    while (index < lines.length) {
      const candidate = lines[index].trim();
      if (!candidate || candidate.startsWith('```') || /^\d+\.\s+/u.test(candidate)) {
        break;
      }
      paragraphLines.push(candidate);
      index += 1;
    }
    blocks.push({ type: 'paragraph', inlines: parseInlineTokens(paragraphLines.join(' ')) });
  }

  return blocks;
}
