import type { DocumentInput } from "../../types/document";
import { parseRawText, paginateBlocks } from "../../utils/formatter";

export function renderTemplatePages(doc: DocumentInput): {
  label: string;
  pagesHtmlKey: string;
  blocksList: ReturnType<typeof parseRawText>[];
} {
  if (doc.templateId === "ration_slip") {
    return { label: "Ration Receiving Slip", pagesHtmlKey: "ration", blocksList: [[]] };
  }
  const blocks = parseRawText(doc.rawText || "");
  const pages = paginateBlocks(blocks, 14, 20);
  return {
    label: doc.templateId === "meeting_minutes" ? "Minutes of Meeting" : "Official Notes",
    pagesHtmlKey: doc.templateId,
    blocksList: pages,
  };
}
