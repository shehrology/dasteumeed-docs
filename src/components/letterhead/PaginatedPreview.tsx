import React, { useEffect, useRef, useState } from "react";
import type { DocumentInput, TemplateId } from "../../types/document";
import type { SignatureProfile } from "../../types/signature";
import { LetterheadFrame } from "./LetterheadFrame";
import { DocumentBodyView } from "../templates/DocumentBodyView";

import { A4_WIDTH_PX, A4_HEIGHT_PX, extractFlowBlocks } from "../../utils/pagination";

interface PaginatedPreviewProps {
  doc: DocumentInput;
  documentLabel: string;
  activeTemplate: TemplateId;
  exportSourceRef: React.RefObject<HTMLDivElement | null>;
  signatureProfiles: SignatureProfile[];
}

export const PaginatedPreview: React.FC<PaginatedPreviewProps> = ({
  doc,
  documentLabel,
  activeTemplate,
  exportSourceRef,
  signatureProfiles,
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
  }, [doc, activeTemplate, isMultiPage, exportSourceRef, signatureProfiles]);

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
            <DocumentBodyView doc={doc} blocks={[]} pageIndex={0} totalPages={1} signatureProfiles={signatureProfiles} />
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
            <DocumentBodyView doc={doc} blocks={[]} pageIndex={0} totalPages={1} signatureProfiles={signatureProfiles} />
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
            <DocumentBodyView doc={doc} blocks={[]} pageIndex={0} totalPages={1} signatureProfiles={signatureProfiles} />
          </LetterheadFrame>
        )}
      </div>
    </div>
  );
};


