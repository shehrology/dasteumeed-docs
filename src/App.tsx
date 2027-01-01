import { useState, useMemo, useEffect, useRef } from "react";
import { Printer, ChevronLeft, ChevronRight, Sparkles, Download, ChevronDown, FileText } from "lucide-react";
import "./styles/tokens.css";
import "./styles/print-a4.css";
import { LetterheadFrame } from "./components/letterhead/LetterheadFrame";
import type { DocumentInput, TemplateId } from "./types/document";
import { renderTemplatePages } from "./components/templates/registry";
import { DocumentBodyView } from "./components/templates/DocumentBodyView";
import { downloadBlankLetterheadDocx, type PaperSize } from "./utils/letterheadDocx";

const INITIAL_DOC: DocumentInput = {
  templateId: "meeting_minutes",
  title: "Executive Committee Meeting — December 2026",
  date: "2026-12-31",
  referenceNo: "DEU-MOM-2026-01",
  meetingTime: "04:00 PM PKT",
  meetingLocation: "Village Hund, Swabi / WhatsApp Audio",
  participants: "President, Finance Officer, Information Secretary",
  agenda: "Monthly ration distribution review and documentation standards",
  rawText:
    "- Reviewed November ration distribution across Hund village.\n- Approved standardized multi-page PDF letterhead.\n- Confirmed cashless digital record verification.",
  decisions: "Adopt official letterhead for all minutes and official notes.",
  actionItems: "Secretary to archive signed minutes; Finance to reconcile ledger.",
  nextMeeting: "January 15, 2027",
};

export default function App() {
  const [doc, setDoc] = useState<DocumentInput>(INITIAL_DOC);
  const [pageIdx, setPageIdx] = useState(0);
  const [lhMenuOpen, setLhMenuOpen] = useState(false);
  const [blankPrintSize, setBlankPrintSize] = useState<PaperSize | null>(null);
  const [downloadingDocx, setDownloadingDocx] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const rendered = useMemo(() => renderTemplatePages(doc), [doc]);
  const totalPages = rendered.blocksList.length;
  const safePageIdx = Math.min(pageIdx, Math.max(0, totalPages - 1));

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setLhMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (!blankPrintSize) return;
    const handleAfterPrint = () => setBlankPrintSize(null);
    window.addEventListener("afterprint", handleAfterPrint);
    const timer = window.setTimeout(() => window.print(), 120);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("afterprint", handleAfterPrint);
    };
  }, [blankPrintSize]);

  const setTemplate = (templateId: TemplateId) => {
    setPageIdx(0);
    setDoc((prev) => ({ ...prev, templateId }));
  };

  const handleBlankPdf = (size: PaperSize) => {
    setLhMenuOpen(false);
    setBlankPrintSize(size);
  };

  const handleBlankDocx = async (size: PaperSize) => {
    setLhMenuOpen(false);
    try {
      setDownloadingDocx(true);
      await downloadBlankLetterheadDocx(size);
    } catch (err) {
      console.error(err);
      alert("DOCX download mein masla aaya. Dobara koshish karein.");
    } finally {
      setDownloadingDocx(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F3F4F6] text-gray-900 flex flex-col">
      {blankPrintSize && (
        <style>{`@page { size: ${blankPrintSize === "Legal" ? "legal" : "A4"} portrait; margin: 12mm; }`}</style>
      )}

      {/* Top Bar */}
      <header className="no-print bg-[#065F46] text-white px-5 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <img src="/assets/logo.png" alt="Logo" className="w-8 h-8 rounded bg-white p-0.5 object-contain" />
          <div>
            <h1 className="text-sm font-bold leading-tight">Dast-e-Umeed Welfare — PDF Studio</h1>
            <p className="text-[11px] text-emerald-100">Standalone Document Generator (Urdu RTL &amp; English LTR)</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <select
            value={doc.templateId}
            onChange={(e) => setTemplate(e.target.value as TemplateId)}
            aria-label="Select Template"
            className="bg-white text-[#065F46] px-3 py-1.5 rounded text-xs font-semibold border border-emerald-200 cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-300"
          >
            <option value="meeting_minutes">Minutes of Meeting</option>
            <option value="official_notes">Official Notes</option>
            <option value="ration_slip">Ration Receiving Slip</option>
          </select>

          {/* Blank Letterhead Download Menu */}
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setLhMenuOpen((o) => !o)}
              disabled={downloadingDocx}
              className="flex items-center gap-1.5 bg-emerald-800 hover:bg-emerald-900 text-white px-3 py-1.5 rounded text-xs font-semibold border border-emerald-500/40 cursor-pointer disabled:opacity-60"
            >
              <Download className="w-3.5 h-3.5" />
              {downloadingDocx ? "Preparing DOCX..." : "Download Letterhead"}
              <ChevronDown className="w-3.5 h-3.5" />
            </button>

            {lhMenuOpen && (
              <div className="absolute right-0 mt-1.5 w-56 bg-white text-gray-800 rounded-lg shadow-xl border border-gray-200 py-1.5 z-50 text-xs">
                <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                  Simple Letterhead (PDF)
                </div>
                <button
                  type="button"
                  onClick={() => handleBlankPdf("A4")}
                  className="w-full text-left px-3 py-2 hover:bg-[#ECFDF5] hover:text-[#065F46] flex items-center gap-2 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" /> PDF — A4 Size
                </button>
                <button
                  type="button"
                  onClick={() => handleBlankPdf("Legal")}
                  className="w-full text-left px-3 py-2 hover:bg-[#ECFDF5] hover:text-[#065F46] flex items-center gap-2 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" /> PDF — Legal Size
                </button>

                <div className="my-1 border-t border-gray-100" />

                <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                  MS Word (.docx)
                </div>
                <button
                  type="button"
                  onClick={() => handleBlankDocx("A4")}
                  className="w-full text-left px-3 py-2 hover:bg-[#ECFDF5] hover:text-[#065F46] flex items-center gap-2 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" /> Word (.docx) — A4 Size
                </button>
                <button
                  type="button"
                  onClick={() => handleBlankDocx("Legal")}
                  className="w-full text-left px-3 py-2 hover:bg-[#ECFDF5] hover:text-[#065F46] flex items-center gap-2 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" /> Word (.docx) — Legal Size
                </button>
              </div>
            )}
          </div>

          <button
            onClick={() => {
              setBlankPrintSize(null);
              window.print();
            }}
            className="flex items-center gap-2 bg-white text-[#065F46] px-4 py-1.5 rounded text-xs font-bold hover:bg-emerald-50 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Generate / Download PDF
          </button>
        </div>
      </header>

      {/* Blank Letterhead Print-Only Container */}
      {blankPrintSize && (
        <div className="hidden print:block">
          <LetterheadFrame isBlank logoSrc="/assets/logo.png" />
        </div>
      )}

      {/* 2-Pane Workspace */}
      <div className={`flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 p-4 ${blankPrintSize ? "print:hidden" : ""}`}>
        {/* Left Editor */}
        <section className="no-print lg:col-span-5 bg-white rounded-lg border p-4 space-y-3 overflow-y-auto max-h-[calc(100vh-96px)]">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#065F46] flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" /> {rendered.label}
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <input
              type="date"
              value={doc.date}
              onChange={(e) => setDoc({ ...doc, date: e.target.value })}
              className="border rounded px-2.5 py-1.5 text-xs"
            />
            <input
              type="text"
              placeholder="Reference No. (Optional)"
              value={doc.referenceNo || ""}
              onChange={(e) => setDoc({ ...doc, referenceNo: e.target.value })}
              className="border rounded px-2.5 py-1.5 text-xs"
            />
          </div>

          {doc.templateId !== "ration_slip" && (
            <input
              type="text"
              placeholder="Document Title"
              value={doc.title}
              onChange={(e) => setDoc({ ...doc, title: e.target.value })}
              className="w-full border rounded px-2.5 py-1.5 text-xs"
            />
          )}

          {doc.templateId === "meeting_minutes" && (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Meeting Time"
                  value={doc.meetingTime || ""}
                  onChange={(e) => setDoc({ ...doc, meetingTime: e.target.value })}
                  className="border rounded px-2.5 py-1.5 text-xs"
                />
                <input
                  type="text"
                  placeholder="Location / Platform"
                  value={doc.meetingLocation || ""}
                  onChange={(e) => setDoc({ ...doc, meetingLocation: e.target.value })}
                  className="border rounded px-2.5 py-1.5 text-xs"
                />
              </div>
              <input
                type="text"
                placeholder="Participants"
                value={doc.participants || ""}
                onChange={(e) => setDoc({ ...doc, participants: e.target.value })}
                className="w-full border rounded px-2.5 py-1.5 text-xs"
              />
              <input
                type="text"
                placeholder="Agenda"
                value={doc.agenda || ""}
                onChange={(e) => setDoc({ ...doc, agenda: e.target.value })}
                className="w-full border rounded px-2.5 py-1.5 text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="President Name"
                  value={doc.presidentName || ""}
                  onChange={(e) => setDoc({ ...doc, presidentName: e.target.value })}
                  className="border rounded px-2.5 py-1.5 text-xs"
                />
                <input
                  type="text"
                  placeholder="Secretary Name"
                  value={doc.secretaryName || ""}
                  onChange={(e) => setDoc({ ...doc, secretaryName: e.target.value })}
                  className="border rounded px-2.5 py-1.5 text-xs"
                />
              </div>
            </div>
          )}

          {doc.templateId === "official_notes" && (
            <div className="space-y-2">
              <input
                type="text"
                placeholder="Subject"
                value={doc.subject || ""}
                onChange={(e) => setDoc({ ...doc, subject: e.target.value })}
                className="w-full border rounded px-2.5 py-1.5 text-xs"
              />
              <input
                type="text"
                placeholder="Additional Instructions"
                value={doc.instructions || ""}
                onChange={(e) => setDoc({ ...doc, instructions: e.target.value })}
                className="w-full border rounded px-2.5 py-1.5 text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Authorized Person Name"
                  value={doc.authorizedName || ""}
                  onChange={(e) => setDoc({ ...doc, authorizedName: e.target.value })}
                  className="border rounded px-2.5 py-1.5 text-xs"
                />
                <input
                  type="text"
                  placeholder="Designation"
                  value={doc.designation || ""}
                  onChange={(e) => setDoc({ ...doc, designation: e.target.value })}
                  className="border rounded px-2.5 py-1.5 text-xs"
                />
              </div>
            </div>
          )}

          {doc.templateId === "ration_slip" && (
            <div className="space-y-2">
              <input
                type="text"
                placeholder="راشن وصول کرنے والے کا نام / Beneficiary Name"
                value={doc.recipientName || ""}
                onChange={(e) => setDoc({ ...doc, recipientName: e.target.value })}
                className="w-full border rounded px-2.5 py-1.5 text-xs"
              />
              <input
                type="text"
                placeholder="موبائل نمبر / Mobile Number"
                value={doc.recipientPhone || ""}
                onChange={(e) => setDoc({ ...doc, recipientPhone: e.target.value })}
                className="w-full border rounded px-2.5 py-1.5 text-xs"
              />
              <input
                type="text"
                placeholder="مکمل پتہ / Complete Address"
                value={doc.recipientAddress || ""}
                onChange={(e) => setDoc({ ...doc, recipientAddress: e.target.value })}
                className="w-full border rounded px-2.5 py-1.5 text-xs"
              />
              <input
                type="text"
                placeholder="مجاز نمائندہ / Authorized Representative"
                value={doc.representativeName || ""}
                onChange={(e) => setDoc({ ...doc, representativeName: e.target.value })}
                className="w-full border rounded px-2.5 py-1.5 text-xs"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Paste / Type Content (Urdu &amp; English Auto-Formatted)
            </label>
            <textarea
              rows={10}
              value={doc.rawText}
              onChange={(e) => setDoc({ ...doc, rawText: e.target.value })}
              placeholder="Write or paste Urdu / English text here..."
              className="w-full border rounded p-2.5 text-xs leading-relaxed"
            />
          </div>

          <button
            onClick={() => {
              setBlankPrintSize(null);
              window.print();
            }}
            className="w-full py-2.5 rounded bg-[#065F46] text-white text-xs font-bold hover:bg-[#064E3B] cursor-pointer"
          >
            Generate PDF / Print Preview
          </button>
        </section>

        {/* Right Live Preview */}
        <section className="lg:col-span-7 flex flex-col items-center gap-3 overflow-auto max-h-[calc(100vh-96px)]">
          {totalPages > 1 && (
            <div className="no-print flex items-center gap-3 bg-white border rounded-full px-4 py-1.5 text-xs">
              <button
                disabled={safePageIdx === 0}
                onClick={() => setPageIdx((p) => Math.max(0, p - 1))}
                className="disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span>Page {safePageIdx + 1} of {totalPages}</span>
              <button
                disabled={safePageIdx >= totalPages - 1}
                onClick={() => setPageIdx((p) => Math.min(totalPages - 1, p + 1))}
                className="disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          <div className="origin-top scale-[0.72] sm:scale-[0.82] print:scale-100">
            <LetterheadFrame
              documentLabel={rendered.label}
              referenceNo={doc.referenceNo}
              date={doc.date}
              pageNumber={safePageIdx + 1}
              totalPages={totalPages}
              logoSrc="/assets/logo.png"
            >
              <DocumentBodyView
                doc={doc}
                blocks={rendered.blocksList[safePageIdx] || []}
                pageIndex={safePageIdx}
                totalPages={totalPages}
              />
            </LetterheadFrame>
          </div>
        </section>
      </div>
    </div>
  );
}
