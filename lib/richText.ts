/**
 * Question text can contain simple pipe tables:
 *
 *   | Metal | Reactivity |
 *   |-------|------------|
 *   | Zinc  | Medium     |
 *
 * parseRichText splits a string into plain-text blocks and table blocks.
 * IDENTICAL to the CMS copy (src/lib/rich-text.ts) — keep the two in sync
 * so a table previews in the CMS exactly as students see it.
 */
export type RichBlock =
  | { type: 'text'; text: string }
  | { type: 'table'; header: string[]; rows: string[][] };

const isSeparator = (line: string) => /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(line);
const hasPipe = (line: string) => line.includes('|');

function splitRow(line: string): string[] {
  let t = line.trim();
  if (t.startsWith('|')) t = t.slice(1);
  if (t.endsWith('|')) t = t.slice(0, -1);
  return t.split('|').map((c) => c.trim());
}

export function parseRichText(input: string | null | undefined): RichBlock[] {
  if (!input) return [];
  const lines = input.replace(/\r\n/g, '\n').split('\n');
  const blocks: RichBlock[] = [];
  let buffer: string[] = [];

  const flush = () => {
    const text = buffer.join('\n').trim();
    if (text) blocks.push({ type: 'text', text });
    buffer = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (hasPipe(line) && i + 1 < lines.length && isSeparator(lines[i + 1])) {
      flush();
      const header = splitRow(line);
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length && hasPipe(lines[i]) && lines[i].trim() !== '') {
        rows.push(splitRow(lines[i]));
        i++;
      }
      i--;
      blocks.push({ type: 'table', header, rows });
    } else {
      buffer.push(line);
    }
  }
  flush();
  return blocks;
}
