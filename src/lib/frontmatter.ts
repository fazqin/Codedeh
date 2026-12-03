export interface ParsedFrontmatterBlock {
  frontmatter: string;
  body: string;
}

const FRONTMATTER_PATTERN = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---(?:\r?\n([\s\S]*))?$/u;

/**
 * Extract YAML frontmatter and markdown body from an MDX file.
 * Requires opening `---` at the start of the file (optional UTF-8 BOM allowed) and closing `---` on its own line.
 */
export function extractFrontmatter(source: string, fileLabel?: string): ParsedFrontmatterBlock {
  const match = source.match(FRONTMATTER_PATTERN);
  if (!match) {
    const location = fileLabel ? ` (${fileLabel})` : '';
    throw new Error(
      `Frontmatter tidak valid${location}: file harus diawali "---" tepat pada baris pertama dan ditutup "---".`,
    );
  }
  return {
    frontmatter: match[1],
    body: match[2] ?? '',
  };
}
