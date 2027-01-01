import { useState, useMemo, useEffect, useRef } from "react";
import { FileDown, Sparkles, Download, ChevronDown, FileText, Plus, Trash2, PenTool } from "lucide-react";
import "./styles/tokens.css";
import "./styles/print-a4.css";
import { PaginatedPreview } from "./components/letterhead/PaginatedPreview";
import type { DocumentInput, TemplateId } from "./types/document";
import { renderTemplatePages } from "./components/templates/registry";
import { RichTextEditor } from "./components/editor/RichTextEditor";
import { DeliveryPersonnelSelect } from "./components/ration/DeliveryPersonnelSelect";
import { downloadBlankLetterheadDocx, type PaperSize } from "./utils/letterheadDocx";
import { downloadBlankLetterheadPdf } from "./utils/letterheadPdf";
import { downloadDocumentPdf } from "./utils/documentPdf";
import type { SignatureProfile } from "./types/signature";
import { loadSignatureProfiles, saveSignatureProfiles } from "./utils/signatureStorage";
import { SignatureManagerModal } from "./components/signatures/SignatureManagerModal";
import { formatMeetingTime } from "./utils/formatter";

const PARTICIPANT_OPTIONS = [
  "President",
  "Finance Officer",
  "Information Secretary",
  "Social Media Manager",
  "Advisor",
  "Chairman Committee",
  "General Members",
];

const DEFAULT_RATION_HTML = `<p><strong>1.</strong> Atta – 20 Kilo &nbsp;&nbsp; <strong>2.</strong> Chawal – 3 Kilo &nbsp;&nbsp; <strong>3.</strong> Cheeni – 3 Kilo &nbsp;&nbsp; <strong>4.</strong> Daal Chana – 1 Kilo &nbsp;&nbsp; <strong>5.</strong> Daal Maash – 1 Kilo &nbsp;&nbsp; <strong>6.</strong> Daal Moong – 1 Kilo &nbsp;&nbsp; <strong>7.</strong> Lobia – 1 Kilo &nbsp;&nbsp; <strong>8.</strong> Namak – 1 Packet &nbsp;&nbsp; <strong>9.</strong> Chai – 500 Gram (Aadha Kilo) &nbsp;&nbsp; <strong>10.</strong> Mix Masala – 500 Gram (Aadha Kilo) &nbsp;&nbsp; <strong>11.</strong> Ghee – 4 Kilo &nbsp;&nbsp; <strong>12.</strong> Doodh – 250 Milliliter (Pao Wala Carton) &nbsp;&nbsp; <strong>13.</strong> Machis – 2 Dibbiyan</p>`;

const OFFICIAL_REF_STORAGE_KEY = "dasteumeed_official_ref_seq_v2";

function getOfficialRefNumber(seq: number): string {
  const year = new Date().getFullYear();
  return `DEU-OFF-${year}-${String(seq).padStart(2, "0")}`;
}

function loadOfficialRefSeq(): number {
  try {
    const raw = localStorage.getItem(OFFICIAL_REF_STORAGE_KEY);
    const parsed = raw ? parseInt(raw, 10) : 1;
    return Number.isFinite(parsed) && parsed >= 1 ? parsed : 1;
  } catch {
    return 1;
  }
}

function saveOfficialRefSeq(seq: number): void {
  try {
    localStorage.setItem(OFFICIAL_REF_STORAGE_KEY, String(seq));
  } catch {
    // Ignore storage errors
  }
}

const DEFAULT_DOCS: Record<TemplateId, DocumentInput> = {
  meeting_minutes: {
    templateId: "meeting_minutes",
    title: "Monthly Executive Committee Meeting — January 2027",
    date: "2027-01-01",
    referenceNo: "DEU-MOM-2027-01",
    meetingTime: "16:00",
    meetingLocation: "WhatsApp Call",
    selectedParticipants: [...PARTICIPANT_OPTIONS],
    customParticipants: "",
    agendaItems: [
      "Review of monthly ration distribution & deserving families list (Village Hund)",
      "Verification of digital donation records, reference numbers & closing balance",
      "Planning for upcoming month ration packages and volunteer assignments",
    ],
    rawText: "",
    contentHtml:
      "<p><strong>1. Ration Distribution Review:</strong> The committee reviewed last month's ration distribution across Village Hund. All beneficiary receiving slips were verified and archived.</p><p><strong>2. Financial Transparency:</strong> Finance Officer presented the digital-only donation ledger. Every rupee received was matched with its transaction reference number.</p><p><strong>3. Next Month Plan:</strong> The verification team will confirm any newly referred deserving families before the 10th of the month.</p>",
    decisions:
      "Approved the monthly ration budget and confirmed 100% digital-only donation verification for all incoming funds.",
    actionItems:
      "Finance Officer to share the updated monthly report by Jan 5; Verification Team to finalize new family assessments; Information Secretary to archive signed minutes.",
    nextMeeting: "January 15, 2027 at 04:00 PM PKT (WhatsApp Call)",
    presidentName: "Komail Ali Khan",
    secretaryName: "Danyal Siraj",
    includePresidentSignature: true,
    includeSecretarySignature: true,
    usePresidentDigitalSignature: true,
    useSecretaryDigitalSignature: true,
  },
  ration_slip: {
    templateId: "ration_slip",
    title: "Ration Receiving Slip",
    date: "2027-01-01",
    referenceNo: "DEU-RRS-2027-01",
    rawText: "",
    contentHtml: DEFAULT_RATION_HTML,
    recipientName: "",
    recipientPhone: "",
    recipientAddress: "",
    representativeName: "",
    selectedDeliveryPersons: [],
  },
  official_notes: {
    templateId: "official_notes",
    title: "Official Administrative Circular",
    date: new Date().toISOString().slice(0, 10),
    referenceNo: getOfficialRefNumber(loadOfficialRefSeq()),
    rawText: "",
    contentHtml:
      "<p>Dear Sir/Madam,</p><p>All office bearers and volunteers of Dast-e-Umeed Welfare are hereby informed that monthly ration distribution records and signed beneficiary receiving slips must be submitted for official archival within 48 hours of distribution.</p><ul><li>Ensure every donation is received strictly through approved digital accounts with verifiable transaction reference numbers.</li><li>Maintain complete beneficiary dignity and privacy in all communications and records.</li></ul><p>Regards,</p>",
    subject: "Monthly Ration Documentation & Digital Record Compliance",
    preparedBy: "Danyal Siraj",
    designation: "Information Secretary",
    approvedBy: "Komail Ali Khan",
    includePreparedBy: true,
    includeApprovedBy: true,
    usePreparedByDigitalSignature: true,
    useApprovedByDigitalSignature: true,
  },
};

const TEMPLATE_SLUGS: Record<TemplateId, string> = {
  official_notes: "official-notes",
  meeting_minutes: "minutes-of-meeting",
  ration_slip: "ration-receiving-slip",
};

const TEMPLATE_TITLES: Record<TemplateId, string> = {
  official_notes: "Official Notes — Dast-e-Umeed Welfare",
  meeting_minutes: "Minutes of Meeting — Dast-e-Umeed Welfare",
  ration_slip: "Ration Receiving Slip — Dast-e-Umeed Welfare",
};

function getCleanPath(): string {
  return window.location.pathname.replace(/^\/+|\/+$/g, "").toLowerCase();
}

function getTemplateFromPath(): TemplateId {
  const path = getCleanPath();
  if (path === "minutes-of-meeting") return "meeting_minutes";
  if (path === "ration-receiving-slip") return "ration_slip";
  return "official_notes";
}

function isDigitalSignaturePath(): boolean {
  return getCleanPath() === "digital-signatures";
}

export default function App() {
  const [activeTemplate, setActiveTemplate] = useState<TemplateId>(() => getTemplateFromPath());
  const [docsByTemplate, setDocsByTemplate] = useState<Record<TemplateId, DocumentInput>>(DEFAULT_DOCS);
  const [lhMenuOpen, setLhMenuOpen] = useState(false);
  const [downloadingType, setDownloadingType] = useState<string | null>(null);
  const [signatureProfiles, setSignatureProfiles] = useState<SignatureProfile[]>(() => loadSignatureProfiles());
  const [sigModalOpen, setSigModalOpen] = useState<boolean>(() => isDigitalSignaturePath());
  const [pdfChoiceOpen, setPdfChoiceOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState<"edit" | "preview">("edit");
  const menuRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);

  const doc = docsByTemplate[activeTemplate];

  const updateCurrentDoc = (
    updater: Partial<DocumentInput> | ((prev: DocumentInput) => DocumentInput)
  ) => {
    setDocsByTemplate((all) => {
      const current = all[activeTemplate];
      const next = typeof updater === "function" ? updater(current) : { ...current, ...updater };
      return { ...all, [activeTemplate]: next };
    });
  };

  const rendered = useMemo(() => renderTemplatePages(doc), [doc]);

  useEffect(() => {
    const targetPath = sigModalOpen ? "/digital-signatures" : `/${TEMPLATE_SLUGS[activeTemplate]}`;
    if (window.location.pathname !== targetPath || window.location.hash) {
      window.history.replaceState(null, "", targetPath);
    }
    document.title = sigModalOpen
      ? "Digital Signatures — Dast-e-Umeed Welfare"
      : TEMPLATE_TITLES[activeTemplate];
  }, [activeTemplate, sigModalOpen]);

  useEffect(() => {
    const onPopState = () => {
      if (isDigitalSignaturePath()) {
        setSigModalOpen(true);
      } else {
        setSigModalOpen(false);
        setActiveTemplate(getTemplateFromPath());
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: Event) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setLhMenuOpen(false);
      }
    };
    document.addEventListener("pointerdown", handleClickOutside);
    return () => document.removeEventListener("pointerdown", handleClickOutside);
  }, []);

  const toggleParticipant = (role: string) => {
    updateCurrentDoc((prev) => {
      const current = prev.selectedParticipants || [];
      const next = current.includes(role)
        ? current.filter((r) => r !== role)
        : [...current, role];
      return { ...prev, selectedParticipants: next };
    });
  };

  const updateAgendaItem = (idx: number, val: string) => {
    updateCurrentDoc((prev) => {
      const items = [...(prev.agendaItems || [])];
      items[idx] = val;
      return { ...prev, agendaItems: items };
    });
  };

  const addAgendaItem = () => {
    updateCurrentDoc((prev) => ({ ...prev, agendaItems: [...(prev.agendaItems || []), ""] }));
  };

  const removeAgendaItem = (idx: number) => {
    updateCurrentDoc((prev) => ({
      ...prev,
      agendaItems: (prev.agendaItems || []).filter((_, i) => i !== idx),
    }));
  };

  const handleSaveSignatureProfiles = (next: SignatureProfile[]) => {
    setSignatureProfiles(next);
    saveSignatureProfiles(next);
  };

  const executeDownloadPdf = async (includeSigs: boolean) => {
    if (downloadingType) return;
    const prevIncludeSigs = doc.includeDigitalSignatures;
    try {
      setDownloadingType("PDF");
      updateCurrentDoc({ includeDigitalSignatures: includeSigs });
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => window.setTimeout(resolve, 200)))
      );
      if (!previewRef.current) throw new Error("Document preview is not ready yet.");
      const safeRef = (doc.referenceNo || doc.date || "document").replace(/[^a-zA-Z0-9-_]/g, "-");
      await downloadDocumentPdf(previewRef.current, `Dast-e-Umeed-${activeTemplate}-${safeRef}.pdf`, activeTemplate);
      if (activeTemplate === "official_notes") {
        const nextSeq = loadOfficialRefSeq() + 1;
        saveOfficialRefSeq(nextSeq);
        updateCurrentDoc({ referenceNo: getOfficialRefNumber(nextSeq) });
      }
    } catch (err) {
      console.error(err);
      alert("PDF generate karne mein masla aaya. Dobara koshish karein.");
    } finally {
      updateCurrentDoc({ includeDigitalSignatures: prevIncludeSigs });
      setDownloadingType(null);
    }
  };

  const handleBlankPdf = async (size: PaperSize) => {
    setLhMenuOpen(false);
    try {
      setDownloadingType(`PDF (${size})`);
      await downloadBlankLetterheadPdf(size);
    } catch (err) {
      console.error(err);
      alert("PDF download mein masla aaya.");
    } finally {
      setDownloadingType(null);
    }
  };

  const handleBlankDocx = async (size: PaperSize) => {
    setLhMenuOpen(false);
    try {
      setDownloadingType(`DOCX (${size})`);
      await downloadBlankLetterheadDocx(size);
    } catch (err) {
      console.error(err);
      alert("DOCX download mein masla aaya.");
    } finally {
      setDownloadingType(null);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-[#F3F4F6] text-gray-900 flex flex-col">
      {/* Top Bar */}
      <header className="no-print bg-[#065F46] text-white px-5 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <img src="/assets/logo.png" alt="Logo" className="w-8 h-8 rounded bg-white p-0.5 object-contain" />
          <div>
            <h1 className="text-sm font-bold leading-tight">Dast-e-Umeed Welfare — PDF Studio</h1>
            <p className="text-[11px] text-emerald-100">Standalone Document Generator (Urdu RTL &amp; English LTR)</p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={activeTemplate}
            onChange={(e) => setActiveTemplate(e.target.value as TemplateId)}
            aria-label="Select Template"
            className="bg-white text-[#065F46] px-3 py-1.5 rounded text-xs font-semibold border border-emerald-200 cursor-pointer"
          >
            <option value="official_notes">Official Notes</option>
            <option value="meeting_minutes">Minutes of Meeting</option>
            <option value="ration_slip">Ration Receiving Slip</option>
          </select>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setLhMenuOpen((o) => !o)}
              disabled={Boolean(downloadingType)}
              className="flex items-center gap-1.5 bg-emerald-800 hover:bg-emerald-900 text-white px-3 py-1.5 rounded text-xs font-semibold border border-emerald-500/40 cursor-pointer disabled:opacity-60"
            >
              <Download className="w-3.5 h-3.5" />
              {downloadingType ? `Exporting...` : "Download Letterhead"}
              <ChevronDown className="w-3.5 h-3.5" />
            </button>

            {lhMenuOpen && (
              <div className="absolute right-0 mt-1.5 w-56 bg-white text-gray-800 rounded-lg shadow-xl border border-gray-200 py-1.5 z-50 text-xs">
                <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                  Simple Letterhead (PDF)
                </div>
                <button type="button" onClick={() => handleBlankPdf("A4")} className="w-full text-left px-3 py-2 hover:bg-[#ECFDF5] hover:text-[#065F46] flex items-center gap-2 cursor-pointer">
                  <Download className="w-3.5 h-3.5" /> PDF — A4 Size
                </button>
                <button type="button" onClick={() => handleBlankPdf("Legal")} className="w-full text-left px-3 py-2 hover:bg-[#ECFDF5] hover:text-[#065F46] flex items-center gap-2 cursor-pointer">
                  <Download className="w-3.5 h-3.5" /> PDF — Legal Size
                </button>
                <div className="my-1 border-t border-gray-100" />
                <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                  MS Word (.docx)
                </div>
                <button type="button" onClick={() => handleBlankDocx("A4")} className="w-full text-left px-3 py-2 hover:bg-[#ECFDF5] hover:text-[#065F46] flex items-center gap-2 cursor-pointer">
                  <FileText className="w-3.5 h-3.5" /> Word (.docx) — A4 Size
                </button>
                <button type="button" onClick={() => handleBlankDocx("Legal")} className="w-full text-left px-3 py-2 hover:bg-[#ECFDF5] hover:text-[#065F46] flex items-center gap-2 cursor-pointer">
                  <FileText className="w-3.5 h-3.5" /> Word (.docx) — Legal Size
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setSigModalOpen(true)}
            className="flex items-center gap-1.5 bg-emerald-800 hover:bg-emerald-900 text-white px-3 py-1.5 rounded text-xs font-semibold border border-emerald-400/40 cursor-pointer"
          >
            <PenTool className="w-3.5 h-3.5" />
            Add Digital Signature
          </button>

          <button
            type="button"
            onClick={() => setPdfChoiceOpen(true)}
            disabled={Boolean(downloadingType)}
            className="flex items-center gap-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 px-3.5 py-1.5 rounded text-xs font-bold shadow-sm cursor-pointer disabled:opacity-60"
          >
            <FileDown className="w-4 h-4" />
            {downloadingType === "PDF" ? "Generating PDF..." : "Generate / Download PDF"}
          </button>
        </div>
      </header>

      {/* Mobile View Switcher (Phones & Tablets < 1024px) */}
      <div className="no-print lg:hidden bg-white border-b border-gray-200 px-3 py-2 sticky top-0 z-30 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setMobileTab("edit")}
          className={`flex-1 py-2 rounded text-xs font-bold transition cursor-pointer ${
            mobileTab === "edit"
              ? "bg-[#065F46] text-white shadow-xs"
              : "bg-gray-100 text-gray-700"
          }`}
        >
          Edit Document
        </button>
        <button
          type="button"
          onClick={() => setMobileTab("preview")}
          className={`flex-1 py-2 rounded text-xs font-bold transition cursor-pointer ${
            mobileTab === "preview"
              ? "bg-[#065F46] text-white shadow-xs"
              : "bg-gray-100 text-gray-700"
          }`}
        >
          Live A4 Preview
        </button>
      </div>

      {/* 2-Pane Workspace */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 p-3 sm:p-4">
        {/* Left Editor */}
        <section
          className={`no-print lg:col-span-5 bg-white rounded-lg border p-3.5 sm:p-4 space-y-3 lg:overflow-y-auto lg:max-h-[calc(100dvh-136px)] ${
            mobileTab === "edit" ? "block" : "hidden lg:block"
          }`}
        >
          <div className="flex items-center justify-between border-b pb-2">
            <h2 className="text-sm font-bold text-[#065F46] flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" /> {rendered.label}
            </h2>
          </div>

          {/* Date & Reference No */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-medium text-gray-500 mb-0.5">
                {activeTemplate === "ration_slip" ? "Receiving Date / تاریخ وصولی" : "Date"}
              </label>
              <input
                type="date"
                value={doc.date}
                onChange={(e) => updateCurrentDoc({ date: e.target.value })}
                className="w-full border rounded px-2.5 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-gray-500 mb-0.5">
                {activeTemplate === "ration_slip" ? "Slip Reference No. / رسید نمبر" : "Reference No."}
              </label>
              <input
                type="text"
                placeholder="e.g. DEU-2027-01"
                value={doc.referenceNo || ""}
                onChange={(e) => updateCurrentDoc({ referenceNo: e.target.value })}
                className="w-full border rounded px-2.5 py-1.5 text-xs"
              />
            </div>
          </div>

          {/* MINUTES OF MEETING FIELDS */}
          {activeTemplate === "meeting_minutes" && (
            <div className="space-y-2.5">
              <input
                type="text"
                placeholder="Meeting Title"
                value={doc.title}
                onChange={(e) => updateCurrentDoc({ title: e.target.value })}
                className="w-full border rounded px-2.5 py-1.5 text-xs"
              />

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-gray-500 mb-0.5">
                    Meeting Time ({formatMeetingTime(doc.meetingTime)})
                  </label>
                  <input
                    type="time"
                    value={doc.meetingTime || "16:00"}
                    onChange={(e) => updateCurrentDoc({ meetingTime: e.target.value })}
                    className="w-full border rounded px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-gray-500 mb-0.5">
                    Venue / Platform
                  </label>
                  <input
                    type="text"
                    list="venue-presets"
                    placeholder="Physical, WhatsApp, Zoom..."
                    value={doc.meetingLocation || ""}
                    onChange={(e) => updateCurrentDoc({ meetingLocation: e.target.value })}
                    className="w-full border rounded px-2.5 py-1.5 text-xs"
                  />
                  <datalist id="venue-presets">
                    <option value="WhatsApp Call" />
                    <option value="Village Hund, Swabi" />
                    <option value="Google Meet" />
                    <option value="Zoom Meeting" />
                  </datalist>
                </div>
              </div>

              <div className="border rounded p-2.5 bg-gray-50/70 space-y-2">
                <p className="text-[11px] font-semibold text-gray-700">
                  Participants (Uncheck anyone who did not attend)
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {PARTICIPANT_OPTIONS.map((role) => {
                    const checked = (doc.selectedParticipants || []).includes(role);
                    return (
                      <label key={role} className="flex items-center gap-1.5 text-xs cursor-pointer bg-white px-2 py-1 rounded border">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleParticipant(role)}
                          className="accent-[#065F46]"
                        />
                        {role}
                      </label>
                    );
                  })}
                </div>
                <input
                  type="text"
                  placeholder="Other / Custom Participants (comma separated)"
                  value={doc.customParticipants || ""}
                  onChange={(e) => updateCurrentDoc({ customParticipants: e.target.value })}
                  className="w-full border rounded px-2.5 py-1.5 text-xs bg-white"
                />
              </div>

              <div className="border rounded p-2.5 bg-gray-50/70 space-y-1.5">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-semibold text-gray-700">Meeting Agenda Points</p>
                  <button
                    type="button"
                    onClick={addAgendaItem}
                    className="flex items-center gap-1 text-[11px] font-semibold text-[#065F46] hover:underline cursor-pointer"
                  >
                    <Plus className="w-3 h-3" /> Add Point
                  </button>
                </div>
                {(doc.agendaItems || []).map((item, idx) => (
                  <div key={idx} className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-gray-500 w-4">{idx + 1}.</span>
                    <input
                      type="text"
                      value={item}
                      onChange={(e) => updateAgendaItem(idx, e.target.value)}
                      placeholder={`Agenda point ${idx + 1}`}
                      className="flex-1 border rounded px-2 py-1 text-xs bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => removeAgendaItem(idx)}
                      className="text-gray-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* OFFICIAL NOTES FIELDS */}
          {activeTemplate === "official_notes" && (
            <div className="space-y-2.5">
              <div>
                <label className="block text-[11px] font-medium text-gray-500 mb-0.5">Subject</label>
                <input
                  type="text"
                  placeholder="Subject / موضوع"
                  value={doc.subject || ""}
                  onChange={(e) => updateCurrentDoc({ subject: e.target.value })}
                  className="w-full border rounded px-2.5 py-1.5 text-xs"
                />
              </div>
            </div>
          )}

          {/* RATION RECEIVING SLIP FIELDS */}
          {activeTemplate === "ration_slip" && (
            <div className="space-y-2">
              <input
                type="text"
                placeholder="Beneficiary Name / راشن وصول کرنے والے کا نام"
                value={doc.recipientName || ""}
                onChange={(e) => updateCurrentDoc({ recipientName: e.target.value })}
                className="w-full border rounded px-2.5 py-1.5 text-xs"
              />
              <input
                type="text"
                placeholder="Mobile Number / موبائل نمبر"
                value={doc.recipientPhone || ""}
                onChange={(e) => updateCurrentDoc({ recipientPhone: e.target.value })}
                className="w-full border rounded px-2.5 py-1.5 text-xs"
              />
              <input
                type="text"
                placeholder="Complete Address / مکمل پتہ"
                value={doc.recipientAddress || ""}
                onChange={(e) => updateCurrentDoc({ recipientAddress: e.target.value })}
                className="w-full border rounded px-2.5 py-1.5 text-xs"
              />
            </div>
          )}

          {/* Rich Text Editor (Keyed by activeTemplate so each template stays independent) */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              {activeTemplate === "ration_slip"
                ? "Ration Details / راشن کی تفصیلات (Rich Text)"
                : activeTemplate === "meeting_minutes"
                ? "Discussion & Decisions (Rich Text — Urdu & English)"
                : "Official Note Content (Rich Text — Urdu & English)"}
            </label>
            <RichTextEditor
              key={activeTemplate}
              value={doc.contentHtml}
              onChange={(html) => updateCurrentDoc({ contentHtml: html })}
              contentClassName={activeTemplate === "official_notes" ? "text-[16px]" : "text-xs"}
            />
          </div>

          {/* OFFICIAL NOTES: Prepared By & Approved By (Dynamic Active Signatories) */}
          {activeTemplate === "official_notes" && (
            <div className="space-y-2.5 pt-1">
              <div className="border rounded p-2.5 bg-gray-50/70 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold text-gray-700">Prepared By</p>
                  <label className="flex items-center gap-1.5 text-[11px] cursor-pointer text-gray-600">
                    <input
                      type="checkbox"
                      checked={doc.includePreparedBy === false}
                      onChange={(e) => updateCurrentDoc({ includePreparedBy: !e.target.checked })}
                      className="accent-[#065F46]"
                    />
                    None (Hide)
                  </label>
                </div>

                {doc.includePreparedBy !== false && (
                  <>
                    <select
                      aria-label="Select Prepared By Signatory"
                      value={doc.preparedBySignatoryId || "sig-danyal-siraj"}
                      onChange={(e) => {
                        const chosen = signatureProfiles.find((p) => p.id === e.target.value);
                        updateCurrentDoc({
                          includePreparedBy: true,
                          preparedBySignatoryId: e.target.value,
                          preparedBy: chosen?.fullName || doc.preparedBy,
                          designation: chosen?.designation || doc.designation,
                        });
                      }}
                      className="w-full border rounded px-2.5 py-1.5 text-xs bg-white"
                    >
                      {signatureProfiles
                        .filter((p) => p.isActive || p.id === (doc.preparedBySignatoryId || "sig-danyal-siraj"))
                        .map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.fullName}{p.designation ? ` – ${p.designation}` : ""}{!p.isActive ? " (Inactive)" : ""}
                          </option>
                        ))}
                    </select>

                    <div className="flex flex-wrap gap-3 pl-1 text-[11px] text-gray-700">
                      <label className="flex items-center gap-1 cursor-pointer">
                        <input
                          type="radio"
                          name="off-prep-sig"
                          checked={doc.usePreparedByDigitalSignature !== false}
                          onChange={() => updateCurrentDoc({ usePreparedByDigitalSignature: true })}
                          className="accent-[#065F46]"
                        />
                        Include Digital Signature
                      </label>
                      <label className="flex items-center gap-1 cursor-pointer">
                        <input
                          type="radio"
                          name="off-prep-sig"
                          checked={doc.usePreparedByDigitalSignature === false}
                          onChange={() => updateCurrentDoc({ usePreparedByDigitalSignature: false })}
                          className="accent-[#065F46]"
                        />
                        Without Digital Signature
                      </label>
                    </div>
                  </>
                )}
              </div>

              <div className="border rounded p-2.5 bg-gray-50/70 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold text-gray-700">Approved By</p>
                  <label className="flex items-center gap-1.5 text-[11px] cursor-pointer text-gray-600">
                    <input
                      type="checkbox"
                      checked={doc.includeApprovedBy === false}
                      onChange={(e) => updateCurrentDoc({ includeApprovedBy: !e.target.checked })}
                      className="accent-[#065F46]"
                    />
                    None (Hide)
                  </label>
                </div>

                {doc.includeApprovedBy !== false && (
                  <>
                    <select
                      aria-label="Select Approved By Signatory"
                      value={doc.approvedBySignatoryId || "sig-komail-ali-khan"}
                      onChange={(e) => {
                        const chosen = signatureProfiles.find((p) => p.id === e.target.value);
                        updateCurrentDoc({
                          includeApprovedBy: true,
                          approvedBySignatoryId: e.target.value,
                          approvedBy: chosen?.fullName || doc.approvedBy,
                        });
                      }}
                      className="w-full border rounded px-2.5 py-1.5 text-xs bg-white"
                    >
                      {signatureProfiles
                        .filter((p) => p.isActive || p.id === (doc.approvedBySignatoryId || "sig-komail-ali-khan"))
                        .map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.fullName}{p.designation ? ` – ${p.designation}` : ""}{!p.isActive ? " (Inactive)" : ""}
                          </option>
                        ))}
                    </select>

                    <div className="flex flex-wrap gap-3 pl-1 text-[11px] text-gray-700">
                      <label className="flex items-center gap-1 cursor-pointer">
                        <input
                          type="radio"
                          name="off-app-sig"
                          checked={doc.useApprovedByDigitalSignature !== false}
                          onChange={() => updateCurrentDoc({ useApprovedByDigitalSignature: true })}
                          className="accent-[#065F46]"
                        />
                        Include Digital Signature
                      </label>
                      <label className="flex items-center gap-1 cursor-pointer">
                        <input
                          type="radio"
                          name="off-app-sig"
                          checked={doc.useApprovedByDigitalSignature === false}
                          onChange={() => updateCurrentDoc({ useApprovedByDigitalSignature: false })}
                          className="accent-[#065F46]"
                        />
                        Without Digital Signature
                      </label>
                    </div>
                  </>
                )}
              </div>
              {/* Additional Signatories (Unchecked by default; shown in Official Notes only when checked) */}
              {signatureProfiles.some(
                (p) =>
                  p.id !== "sig-danyal-siraj" &&
                  p.id !== "sig-komail-ali-khan" &&
                  (p.isActive || (doc.extraSignatoryIds || []).includes(p.id))
              ) && (
                <div className="border rounded p-2.5 bg-gray-50/70 space-y-2">
                  <p className="text-[11px] font-semibold text-gray-700">
                    Signatures to Include
                  </p>
                  {signatureProfiles
                    .filter(
                      (p) =>
                        p.id !== "sig-danyal-siraj" &&
                        p.id !== "sig-komail-ali-khan" &&
                        (p.isActive || (doc.extraSignatoryIds || []).includes(p.id))
                    )
                    .map((extra) => {
                      const isSelected = (doc.extraSignatoryIds || []).includes(extra.id);
                      const useDigital = doc.extraSignatoryDigitalMap?.[extra.id] !== false;
                      return (
                        <div key={extra.id} className="bg-white rounded border p-2 space-y-1.5">
                          <label className="flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={(e) => {
                                const prev = doc.extraSignatoryIds || [];
                                const nextIds = e.target.checked
                                  ? [...prev, extra.id]
                                  : prev.filter((id) => id !== extra.id);
                                updateCurrentDoc({ extraSignatoryIds: nextIds });
                              }}
                              className="accent-[#065F46]"
                            />
                            {extra.designation ? `${extra.designation} – ` : ""}
                            {extra.fullName}
                          </label>
                          {isSelected && (
                            <div className="flex flex-wrap gap-3 pl-5 text-[11px] text-gray-700">
                              <label className="flex items-center gap-1 cursor-pointer">
                                <input
                                  type="radio"
                                  name={`off-extra-${extra.id}`}
                                  checked={useDigital}
                                  onChange={() =>
                                    updateCurrentDoc({
                                      extraSignatoryDigitalMap: {
                                        ...(doc.extraSignatoryDigitalMap || {}),
                                        [extra.id]: true,
                                      },
                                    })
                                  }
                                  className="accent-[#065F46]"
                                />
                                Include Digital Signature
                              </label>
                              <label className="flex items-center gap-1 cursor-pointer">
                                <input
                                  type="radio"
                                  name={`off-extra-${extra.id}`}
                                  checked={!useDigital}
                                  onChange={() =>
                                    updateCurrentDoc({
                                      extraSignatoryDigitalMap: {
                                        ...(doc.extraSignatoryDigitalMap || {}),
                                        [extra.id]: false,
                                      },
                                    })
                                  }
                                  className="accent-[#065F46]"
                                />
                                Without Digital Signature
                              </label>
                            </div>
                          )}
                        </div>
                      );
                    })}
                </div>
              )}
            </div>
          )}

          {/* RATION SLIP: Delivery Personnel */}
          {activeTemplate === "ration_slip" && (
            <div className="pt-1">
              <DeliveryPersonnelSelect
                selected={doc.selectedDeliveryPersons || []}
                onChange={(selectedDeliveryPersons) => updateCurrentDoc({ selectedDeliveryPersons })}
              />
            </div>
          )}

          {/* MINUTES OF MEETING: Summary & Per-Signatory Digital Signature Controls */}
          {activeTemplate === "meeting_minutes" && (
            <div className="space-y-2 pt-1">
              <div>
                <label className="block text-[11px] font-medium text-gray-500 mb-0.5">Key Decisions</label>
                <input
                  type="text"
                  placeholder="Key Decisions (Optional summary)"
                  value={doc.decisions || ""}
                  onChange={(e) => updateCurrentDoc({ decisions: e.target.value })}
                  className="w-full border rounded px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-gray-500 mb-0.5">Action Items &amp; Responsibilities</label>
                <input
                  type="text"
                  placeholder="Action Items & Responsibilities (Optional)"
                  value={doc.actionItems || ""}
                  onChange={(e) => updateCurrentDoc({ actionItems: e.target.value })}
                  className="w-full border rounded px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-gray-500 mb-0.5">Next Meeting</label>
                <input
                  type="text"
                  placeholder="Next Meeting Date / Note (Optional)"
                  value={doc.nextMeeting || ""}
                  onChange={(e) => updateCurrentDoc({ nextMeeting: e.target.value })}
                  className="w-full border rounded px-2.5 py-1.5 text-xs"
                />
              </div>

              <div className="border rounded p-2.5 bg-gray-50/70 space-y-2 pt-2">
                <p className="text-[11px] font-semibold text-gray-700">
                  Signatures to Include
                </p>

                {/* President — Komail Ali Khan */}
                <div className="bg-white rounded border p-2 space-y-1.5">
                  <label className="flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={doc.includePresidentSignature !== false}
                      onChange={(e) =>
                        updateCurrentDoc({ includePresidentSignature: e.target.checked })
                      }
                      className="accent-[#065F46]"
                    />
                    President – Komail Ali Khan
                  </label>
                  {doc.includePresidentSignature !== false && (
                    <div className="flex flex-wrap gap-3 pl-5 text-[11px] text-gray-700">
                      <label className="flex items-center gap-1 cursor-pointer">
                        <input
                          type="radio"
                          name="mom-pres-sig"
                          checked={doc.usePresidentDigitalSignature !== false}
                          onChange={() => updateCurrentDoc({ usePresidentDigitalSignature: true })}
                          className="accent-[#065F46]"
                        />
                        Include Digital Signature
                      </label>
                      <label className="flex items-center gap-1 cursor-pointer">
                        <input
                          type="radio"
                          name="mom-pres-sig"
                          checked={doc.usePresidentDigitalSignature === false}
                          onChange={() => updateCurrentDoc({ usePresidentDigitalSignature: false })}
                          className="accent-[#065F46]"
                        />
                        Without Digital Signature
                      </label>
                    </div>
                  )}
                </div>

                {/* Information Secretary — Danyal Siraj */}
                <div className="bg-white rounded border p-2 space-y-1.5">
                  <label className="flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={doc.includeSecretarySignature !== false}
                      onChange={(e) =>
                        updateCurrentDoc({ includeSecretarySignature: e.target.checked })
                      }
                      className="accent-[#065F46]"
                    />
                    Information Secretary – Danyal Siraj
                  </label>
                  {doc.includeSecretarySignature !== false && (
                    <div className="flex flex-wrap gap-3 pl-5 text-[11px] text-gray-700">
                      <label className="flex items-center gap-1 cursor-pointer">
                        <input
                          type="radio"
                          name="mom-sec-sig"
                          checked={doc.useSecretaryDigitalSignature !== false}
                          onChange={() => updateCurrentDoc({ useSecretaryDigitalSignature: true })}
                          className="accent-[#065F46]"
                        />
                        Include Digital Signature
                      </label>
                      <label className="flex items-center gap-1 cursor-pointer">
                        <input
                          type="radio"
                          name="mom-sec-sig"
                          checked={doc.useSecretaryDigitalSignature === false}
                          onChange={() => updateCurrentDoc({ useSecretaryDigitalSignature: false })}
                          className="accent-[#065F46]"
                        />
                        Without Digital Signature
                      </label>
                    </div>
                  )}
                </div>

                {/* Additional Future Signatories */}
                {signatureProfiles
                  .filter(
                    (p) =>
                      p.fullName.trim().toLowerCase() !== "komail ali khan" &&
                      p.fullName.trim().toLowerCase() !== "danyal siraj"
                  )
                  .map((extra) => {
                    const isSelected = (doc.extraSignatoryIds || []).includes(extra.id);
                    const useDigital = doc.extraSignatoryDigitalMap?.[extra.id] !== false;
                    return (
                      <div key={extra.id} className="bg-white rounded border p-2 space-y-1.5">
                        <label className="flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={(e) => {
                              const prev = doc.extraSignatoryIds || [];
                              const nextIds = e.target.checked
                                ? [...prev, extra.id]
                                : prev.filter((id) => id !== extra.id);
                              updateCurrentDoc({ extraSignatoryIds: nextIds });
                            }}
                            className="accent-[#065F46]"
                          />
                          {extra.designation} – {extra.fullName}
                        </label>
                        {isSelected && (
                          <div className="flex flex-wrap gap-3 pl-5 text-[11px] text-gray-700">
                            <label className="flex items-center gap-1 cursor-pointer">
                              <input
                                type="radio"
                                name={`mom-extra-${extra.id}`}
                                checked={useDigital}
                                onChange={() =>
                                  updateCurrentDoc({
                                    extraSignatoryDigitalMap: {
                                      ...(doc.extraSignatoryDigitalMap || {}),
                                      [extra.id]: true,
                                    },
                                  })
                                }
                                className="accent-[#065F46]"
                              />
                              Include Digital Signature
                            </label>
                            <label className="flex items-center gap-1 cursor-pointer">
                              <input
                                type="radio"
                                name={`mom-extra-${extra.id}`}
                                checked={!useDigital}
                                onChange={() =>
                                  updateCurrentDoc({
                                    extraSignatoryDigitalMap: {
                                      ...(doc.extraSignatoryDigitalMap || {}),
                                      [extra.id]: false,
                                    },
                                  })
                                }
                                className="accent-[#065F46]"
                              />
                              Without Digital Signature
                            </label>
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>
            </div>
          )}
        </section>

        {/* Right Live Preview */}
        <section className={`lg:col-span-7 flex flex-col items-center gap-3 lg:overflow-auto lg:max-h-[calc(100dvh-136px)] ${mobileTab === "preview" ? "relative" : "fixed -left-[99999px] top-0 opacity-0 pointer-events-none lg:static lg:opacity-100 lg:pointer-events-auto"}`}>
          <PaginatedPreview
            doc={doc}
            documentLabel={rendered.label}
            activeTemplate={activeTemplate}
            exportSourceRef={previewRef}
            signatureProfiles={signatureProfiles}
          />
        </section>
      </div>

      {/* App Footer */}
      <footer className="no-print bg-white border-t border-gray-200 px-5 py-2.5 text-[11px] text-gray-500 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <a
            href="https://dasteumeedwelfare.pages.dev/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[#065F46] hover:underline"
          >
            Dast-e-Umeed Welfare Management System
          </a>
          <span className="text-gray-300">|</span>
          <span className="bg-emerald-50 text-[#065F46] font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded">
            v1.0.0
          </span>
          <span className="text-gray-300">|</span>
          <span>Last Updated: 2027-01-01</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span>
            Developed by{" "}
            <a
              href="https://www.instagram.com/shehrology"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#065F46] hover:underline"
            >
              Shehryar Khan
            </a>
          </span>
          <span className="text-gray-300">|</span>
          <span>&copy; 2027 <a href="https://dasteumeedwelfare.pages.dev/" target="_blank" rel="noopener noreferrer" className="font-semibold text-[#065F46] hover:underline">Dast-e-Umeed Welfare</a>. All Rights Reserved.</span>
        </div>
      </footer>

      <SignatureManagerModal
        isOpen={sigModalOpen}
        onClose={() => setSigModalOpen(false)}
        profiles={signatureProfiles}
        onSaveProfiles={handleSaveSignatureProfiles}
      />

      {pdfChoiceOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md border border-gray-200 overflow-hidden">
            <div className="px-5 py-3 bg-[#065F46] text-white">
              <h3 className="text-sm font-bold">
                Include Digital Signatures in PDF?
              </h3>
            </div>
            <div className="p-5 space-y-3 text-xs text-gray-700">
              <p>Choose whether to embed uploaded PNG signature images or leave blank lines for manual signing:</p>
              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setPdfChoiceOpen(false);
                    executeDownloadPdf(true);
                  }}
                  className="w-full text-left px-3.5 py-2.5 rounded border border-[#065F46] bg-emerald-50 hover:bg-emerald-100 font-semibold text-[#065F46] cursor-pointer"
                >
                  ✓ Yes – Include Digital Signatures
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPdfChoiceOpen(false);
                    executeDownloadPdf(false);
                  }}
                  className="w-full text-left px-3.5 py-2.5 rounded border border-gray-300 bg-white hover:bg-gray-50 font-semibold text-gray-800 cursor-pointer"
                >
                  No – Download Without Digital Signatures (Manual Signing)
                </button>
              </div>
              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setPdfChoiceOpen(false)}
                  className="text-xs text-gray-500 hover:underline cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}







