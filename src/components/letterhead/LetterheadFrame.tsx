import React from "react";

interface LetterheadFrameProps {
  documentLabel?: string;
  referenceNo?: string;
  date?: string;
  pageNumber?: number;
  totalPages?: number;
  logoSrc?: string;
  children: React.ReactNode;
}

export const LetterheadFrame: React.FC<LetterheadFrameProps> = ({
  documentLabel = "Official Document",
  referenceNo,
  date,
  pageNumber = 1,
  totalPages = 1,
  logoSrc = "/assets/logo.png",
  children,
}) => {
  return (
    <article className="a4-sheet print-only-sheet shadow-lg border border-gray-200 p-8">
      <div>
        <header className="flex items-center justify-between gap-4 pb-4 border-b-2 border-[#065F46]">
          <div className="flex items-center gap-4">
            <img
              src={logoSrc}
              alt="Dast-e-Umeed Welfare Official Logo"
              className="w-16 h-16 object-contain shrink-0"
            />
            <div>
              <div className="flex items-baseline gap-3 flex-wrap">
                <h1 className="text-xl font-bold tracking-tight text-[#065F46]">
                  Dast-e-Umeed Welfare
                </h1>
                <span className="urdu-text text-lg font-bold text-[#065F46]">
                  دستِ امید ویلفیئر
                </span>
              </div>
              <p className="text-xs text-gray-600 mt-0.5">
                Village Hund, Swabi, Khyber Pakhtunkhwa, Pakistan
              </p>
              <p className="text-xs text-gray-600">
                WhatsApp: 03401820187 &nbsp;|&nbsp; Email: dasteumeedofficial@gmail.com
              </p>
            </div>
          </div>
          <div className="text-right text-xs shrink-0">
            <span className="inline-block px-2.5 py-1 rounded bg-[#ECFDF5] text-[#065F46] font-semibold border border-[#065F46]/20">
              {documentLabel}
            </span>
            {referenceNo && <p className="text-gray-600 mt-1.5">Ref: {referenceNo}</p>}
            {date && <p className="text-gray-600 mt-0.5">Date: {date}</p>}
          </div>
        </header>
        <main className="py-6">{children}</main>
      </div>
      <footer className="pt-3 border-t border-gray-300 flex items-center justify-between text-[11px] text-gray-600">
        <div>
          <span>Dast-e-Umeed Welfare — Hund, Swabi, KP</span>
          <span className="mx-2">•</span>
          <span>03401820187</span>
        </div>
        <div>Page {pageNumber} of {totalPages}</div>
      </footer>
    </article>
  );
};
