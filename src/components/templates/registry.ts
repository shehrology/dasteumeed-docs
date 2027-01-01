import type { DocumentInput } from "../../types/document";

export function renderTemplatePages(doc: DocumentInput): {
  label: string;
  pagesHtmlKey: string;
  blocksList: unknown[][];
} {
  if (doc.templateId === "ration_slip") {
    return { label: "Ration Receiving Slip", pagesHtmlKey: "ration", blocksList: [[]] };
  }
  if (doc.templateId === "resignation_letter") {
    return { label: "Resignation Letter", pagesHtmlKey: "resignation", blocksList: [[]] };
  }
  if (doc.templateId === "welcome_letter") {
    return { label: "Welcome Letter – New Member", pagesHtmlKey: "welcome", blocksList: [[]] };
  }
  return {
    label: doc.templateId === "meeting_minutes" ? "Minutes of Meeting" : "Official Notes",
    pagesHtmlKey: doc.templateId,
    blocksList: [[]],
  };
}
