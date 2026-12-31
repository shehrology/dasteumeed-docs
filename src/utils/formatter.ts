import type { ParsedBlock } from "../types/document";

const URDU_REGEX = /[\u0600-\u06FF]/;

export function hasUrdu(text: string): boolean {
  return URDU_REGEX.test(text);
}

export function parseRawText(raw: string): ParsedBlock[] {
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const isUrdu = hasUrdu(line);
      if (/^[-*•]\s+/.test(line)) {
        return { kind: "bullet", text: line.replace(/^[-*•]\s+/, ""), isUrdu };
      }
      if (/^(#{1,3}\s+|agenda:|decisions:|action items:|discussion:|notes:|instructions:)/i.test(line)) {
        return { kind: "heading", text: line.replace(/^#{1,3}\s+/, ""), isUrdu };
      }
      return { kind: "paragraph", text: line, isUrdu };
    });
}

export function paginateBlocks<T>(items: T[], firstPageSize: number, nextPageSize: number): T[][] {
  if (items.length === 0) return [[]];
  const pages: T[][] = [];
  pages.push(items.slice(0, firstPageSize));
  let idx = firstPageSize;
  while (idx < items.length) {
    pages.push(items.slice(idx, idx + nextPageSize));
    idx += nextPageSize;
  }
  return pages;
}
