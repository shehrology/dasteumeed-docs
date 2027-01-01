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
        <header className="pb-4 border-b-2 border-[#065F46]">
          <div className="flex flex-col items-center text-center">
            <img
              src={logoSrc}
              alt="Dast-e-Umeed Welfare Official Logo"
              className="w-24 h-24 object-contain mb-2"
            />
            <h1 className="text-2xl font-bold tracking-tight text-[#065F46] leading-tight">
              Dast-e-Umeed Welfare
            </h1>
            <span className="urdu-text text-xl font-bold text-[#065F46] mt-0.5 text-center" style={{ textAlign: "center" }}>
              دستِ امید ویلفیئر
            </span>
            <p className="text-xs text-gray-600 mt-1">
              Village Hund, Swabi, Khyber Pakhtunkhwa, Pakistan
            </p>
            <p className="text-xs text-gray-600">
              WhatsApp: 03401820187 &nbsp;|&nbsp; Email: dasteumeedofficial@gmail.com
            </p>
          </div>

          <div className="flex items-center justify-between gap-4 mt-4 pt-3 border-t border-gray-200 text-xs">
            <span className="inline-block px-2.5 py-1 rounded bg-[#ECFDF5] text-[#065F46] font-semibold border border-[#065F46]/20">
              {documentLabel}
            </span>
            <div className="flex items-center gap-4 text-gray-600">
              {referenceNo && <span>Ref: {referenceNo}</span>}
              {date && <span>Date: {date}</span>}
            </div>
          </div>
        </header>
        <main className="py-6">{children}</main>
      </div>

      <footer className="pt-3 border-t border-gray-300 text-[11px] text-gray-600 relative flex items-center justify-center">
        <span>Dast-e-Umeed Welfare</span>
        {totalPages > 1 && (
          <span className="absolute right-0">
            Page {pageNumber} of {totalPages}
          </span>
        )}
      </footer>
    </article>
  );
};
