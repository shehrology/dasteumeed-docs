import React, { useEffect, useRef, useState } from "react";
import type { DocumentInput, TemplateId } from "../../types/document";
import { LetterheadFrame } from "./LetterheadFrame";
import { DocumentBodyView } from "../templates/DocumentBodyView";

const A4_WIDTH_PX = 794;
const A4_HEIGHT_PX = 1123;

interface PaginatedPreviewProps {
  doc: DocumentInput;
  documentLabel: string;
  activeTemplate: TemplateId;
  exportSourceRef: React.RefObject<HTMLDivElement | null>;
}

function extractFlowBlocks(mainEl: HTMLElement): HTMLElement[] {
  const rootWrapper = mainEl.firstElementChild as HTMLElement | null;
  if (!rootWrapper) return [];

  const blocks: HTMLElement[] = [];
  const rootClasses = rootWrapper.className;

  const wrapItem = (el: HTMLElement, extraClass = ""): HTMLElement => {
    const box = document.createElement("div");
    box.className = extraClass;
    box.style.marginBottom = "12px";
    box.appendChild(el.cloneNode(true));
    return box;
  };

  for (const child of Array.from(rootWrapper.children) as HTMLElement[]) {
    if (child.classList.contains("signature-block")) {
      const sigWrap = document.createElement("div");
      sigWrap.className = rootClasses;
      sigWrap.appendChild(child.cloneNode(true));
      blocks.push(sigWrap);
      continue;
    }

    if (child.classList.contains("rich-doc-content")) {
      const richClasses = child.className.replace(/min-h-\[[^\]]+\]/g, "");
      const richChildren = Array.from(child.children) as HTMLElement[];
      if (richChildren.length === 0) {
        blocks.push(wrapItem(child, richClasses));
      } else {
        for (const rc of richChildren) {
          blocks.push(wrapItem(rc, richClasses));
        }
      }
      continue;
    }

    const nestedRich = child.querySelector(":scope > .rich-doc-content") as HTMLElement | null;
    if (nestedRich) {
      const heading = child.querySelector(":scope > h3, :scope > h2") as HTMLElement | null;
      const richClasses = nestedRich.className.replace(/min-h-\[[^\]]+\]/g, "");
      const richChildren = Array.from(nestedRich.children) as HTMLElement[];

      if (heading && richChildren.length > 0) {
        const firstGroup = document.createElement("div");
        firstGroup.style.marginBottom = "10px";
        firstGroup.appendChild(heading.cloneNode(true));
        const firstRichWrap = document.createElement("div");
        firstRichWrap.className = richClasses;
        firstRichWrap.appendChild(richChildren[0].cloneNode(true));
        firstGroup.appendChild(firstRichWrap);
        blocks.push(firstGroup);

        for (let i = 1; i < richChildren.length; i++) {
          blocks.push(wrapItem(richChildren[i], richClasses));
        }
      } else {
        blocks.push(wrapItem(child));
      }
      continue;
    }

    blocks.push(wrapItem(child));
  }

  return blocks;
}

export const PaginatedPreview: React.FC<PaginatedPreviewProps> = ({
  doc,
  documentLabel,
  activeTemplate,
  exportSourceRef,
}) => {
  const [pageHtmls, setPageHtmls] = useState<string[]>([]);
  const measureHostRef = useRef<HTMLDivElement>(null);

  const isMultiPage = activeTemplate !== "ration_slip";

  useEffect(() => {
    if (!isMultiPage) {
      setPageHtmls([]);
      return;
    }

    const timer = window.setTimeout(() => {
      const sourceEl = exportSourceRef.current;
      const measureHost = measureHostRef.current;
      if (!sourceEl || !measureHost) return;

      const sheet = sourceEl.querySelector(".a4-sheet") as HTMLElement | null;
      if (!sheet) return;

      const headerEl = sheet.querySelector("header") as HTMLElement | null;
      const mainEl = sheet.querySelector("main") as HTMLElement | null;
      const footerEl = sheet.querySelector("footer") as HTMLElement | null;
      if (!headerEl || !mainEl || !footerEl) return;

      const headerHeight = headerEl.getBoundingClientRect().height || 140;
      const footerHeight = footerEl.getBoundingClientRect().height || 44;
      const maxBodyHeight = A4_HEIGHT_PX - 64 - headerHeight - footerHeight - 36;

      const blocks = extractFlowBlocks(mainEl);
      const pages: string[][] = [];
      let currentPage: string[] = [];
      let currentHeight = 0;

      for (const block of blocks) {
        measureHost.innerHTML = "";
        measureHost.appendChild(block.cloneNode(true));
        const blockHeight = measureHost.getBoundingClientRect().height + 12;

        if (currentPage.length > 0 && currentHeight + blockHeight > maxBodyHeight) {
          pages.push(currentPage);
          currentPage = [block.outerHTML];
          currentHeight = blockHeight;
        } else {
          currentPage.push(block.outerHTML);
          currentHeight += blockHeight;
        }
      }

      if (currentPage.length > 0 || pages.length === 0) {
        pages.push(currentPage);
      }

      measureHost.innerHTML = "";
      setPageHtmls(pages.map((p) => p.join("")));
    }, 120);

    return () => window.clearTimeout(timer);
  }, [doc, activeTemplate, isMultiPage, exportSourceRef]);

  // Ration Receiving Slip: Strict 1-Page A4 Preview
  if (!isMultiPage) {
    return (
      <div className="flex flex-col items-center gap-2">
        <div className="text-[11px] font-semibold text-gray-600 bg-white border border-gray-200 px-3 py-1 rounded-full shadow-xs">
          A4 Preview — 1 Page
        </div>
        <div ref={exportSourceRef} className="origin-top scale-[0.72] sm:scale-[0.82] print:scale-100">
          <LetterheadFrame
            documentLabel={documentLabel}
            referenceNo={doc.referenceNo}
            date={doc.date}
            pageNumber={1}
            totalPages={1}
            logoSrc="/assets/logo.png"
            hideMetaStrip
          >
            <DocumentBodyView doc={doc} blocks={[]} pageIndex={0} totalPages={1} />
          </LetterheadFrame>
        </div>
      </div>
    );
  }

  const totalPages = Math.max(1, pageHtmls.length);

  return (
    <div className="flex flex-col items-center gap-3 w-full">
      {/* Live Page Count Indicator */}
      <div className="text-[11px] font-semibold text-[#065F46] bg-white border border-emerald-200 px-3 py-1 rounded-full shadow-xs">
        A4 Live Preview — {totalPages} {totalPages === 1 ? "Page" : "Pages"}
      </div>

      {/* Off-screen unpaginated source for PDF export & height measurement */}
      <div
        style={{
          position: "fixed",
          left: "-99999px",
          top: 0,
          width: `${A4_WIDTH_PX}px`,
          pointerEvents: "none",
          visibility: "hidden",
        }}
        aria-hidden="true"
      >
        <div ref={exportSourceRef}>
          <LetterheadFrame
            documentLabel={documentLabel}
            referenceNo={doc.referenceNo}
            date={doc.date}
            pageNumber={1}
            totalPages={1}
            logoSrc="/assets/logo.png"
            hideMetaStrip
          >
            <DocumentBodyView doc={doc} blocks={[]} pageIndex={0} totalPages={1} />
          </LetterheadFrame>
        </div>
        <div
          ref={measureHostRef}
          style={{
            width: `${A4_WIDTH_PX - 64}px`,
            boxSizing: "border-box",
          }}
        />
      </div>

      {/* Visible Paginated A4 Sheets */}
      <div className="flex flex-col items-center gap-6 origin-top scale-[0.72] sm:scale-[0.82] print:scale-100">
        {pageHtmls.length > 0 ? (
          pageHtmls.map((html, idx) => (
            <LetterheadFrame
              key={idx}
              documentLabel={documentLabel}
              referenceNo={doc.referenceNo}
              date={doc.date}
              pageNumber={idx + 1}
              totalPages={totalPages}
              logoSrc="/assets/logo.png"
              hideMetaStrip
            >
              <div dangerouslySetInnerHTML={{ __html: html }} />
            </LetterheadFrame>
          ))
        ) : (
          <LetterheadFrame
            documentLabel={documentLabel}
            referenceNo={doc.referenceNo}
            date={doc.date}
            pageNumber={1}
            totalPages={1}
            logoSrc="/assets/logo.png"
            hideMetaStrip
          >
            <DocumentBodyView doc={doc} blocks={[]} pageIndex={0} totalPages={1} />
          </LetterheadFrame>
        )}
      </div>
    </div>
  );
};
