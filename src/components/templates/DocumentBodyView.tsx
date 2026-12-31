import React from "react";
import type { DocumentInput, ParsedBlock } from "../../types/document";
import { hasUrdu } from "../../utils/formatter";

const BlockView: React.FC<{ block: ParsedBlock }> = ({ block }) => {
  if (block.kind === "heading") {
    return (
      <h4 className={`font-bold text-[#065F46] mt-3 mb-1 ${block.isUrdu ? "urdu-text text-base" : "text-sm"}`}>
        {block.text}
      </h4>
    );
  }
  if (block.kind === "bullet") {
    return (
      <li className={`mb-1 ${block.isUrdu ? "urdu-text text-sm mr-5 list-disc" : "text-xs ml-5 list-disc"}`}>
        {block.text}
      </li>
    );
  }
  return (
    <p className={`mb-1.5 ${block.isUrdu ? "urdu-text text-sm" : "text-xs leading-relaxed"}`}>
      {block.text}
    </p>
  );
};

export const DocumentBodyView: React.FC<{
  doc: DocumentInput;
  blocks: ParsedBlock[];
  pageIndex: number;
  totalPages: number;
}> = ({ doc, blocks, pageIndex, totalPages }) => {
  if (doc.templateId === "ration_slip") {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-[#065F46]/30 pb-2">
          <h2 className="text-base font-bold text-[#065F46]">Ration Receiving Slip</h2>
          <h2 className="urdu-text text-xl font-bold text-[#065F46]">راشن وصولی پرچی</h2>
        </div>

        <div className="grid grid-cols-1 gap-2.5 text-sm">
          <div className="flex items-baseline justify-between gap-4 border-b border-dotted border-gray-400 pb-1.5">
            <span className="text-xs text-gray-600 shrink-0">1. Beneficiary Name</span>
            <span className="font-medium flex-1 text-center">{doc.recipientName || ""}</span>
            <span className="urdu-text font-semibold shrink-0">1. راشن وصول کرنے والے کا نام</span>
          </div>
          <div className="flex items-baseline justify-between gap-4 border-b border-dotted border-gray-400 pb-1.5">
            <span className="text-xs text-gray-600 shrink-0">2. Mobile Number</span>
            <span className="font-medium flex-1 text-center" dir="ltr">{doc.recipientPhone || ""}</span>
            <span className="urdu-text font-semibold shrink-0">2. موبائل نمبر</span>
          </div>
          <div className="flex items-baseline justify-between gap-4 border-b border-dotted border-gray-400 pb-1.5">
            <span className="text-xs text-gray-600 shrink-0">3. Complete Address</span>
            <span className="font-medium flex-1 text-center">{doc.recipientAddress || ""}</span>
            <span className="urdu-text font-semibold shrink-0">3. مکمل پتہ</span>
          </div>
          <div className="border border-gray-300 rounded p-3">
            <div className="flex justify-between text-xs text-gray-600 mb-1">
              <span>4. Ration Details</span>
              <span className="urdu-text text-sm font-semibold text-gray-800">4. راشن کی تفصیلات</span>
            </div>
            <p className={`min-h-[64px] whitespace-pre-wrap ${hasUrdu(doc.rationDetails || doc.rawText || "") ? "urdu-text text-sm" : "text-xs"}`}>
              {doc.rationDetails || doc.rawText || ""}
            </p>
          </div>
          <div className="flex items-baseline justify-between gap-4 border-b border-dotted border-gray-400 pb-1.5">
            <span className="text-xs text-gray-600 shrink-0">5. Receiving Date</span>
            <span className="font-medium flex-1 text-center">{doc.date || ""}</span>
            <span className="urdu-text font-semibold shrink-0">5. راشن وصول کرنے کی تاریخ</span>
          </div>
        </div>

        <div className="bg-[#ECFDF5] border border-[#065F46]/30 rounded p-3 mt-2">
          <p className="urdu-text text-base font-bold text-[#064E3B] text-center">
            &ldquo;میں تصدیق کرتا/کرتی ہوں کہ مجھے دستِ امید ویلفیئر کی جانب سے راشن موصول ہو گیا ہے۔&rdquo;
          </p>
        </div>

        <div className="signature-block pt-4 space-y-5">
          <div className="border border-gray-400 rounded p-3 h-28 flex flex-col justify-between">
            <div className="flex justify-between text-xs font-semibold text-gray-700">
              <span>6. Recipient Signature / Thumb Impression</span>
              <span className="urdu-text text-sm">6. دستخط / انگوٹھے کے لیے واضح جگہ</span>
            </div>
            <div className="flex justify-between text-[11px] text-gray-500">
              <span>Thumb Impression Box</span>
              <span>Date: {doc.date || "____/____/2026"}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6 pt-4">
            <div className="border-t border-gray-700 pt-2 text-center text-xs">
              <p className="font-semibold">Recipient Signature / Thumb</p>
              <p className="urdu-text text-xs text-gray-600">وصول کنندہ کے دستخط / انگوٹھا</p>
            </div>
            <div className="border-t border-gray-700 pt-2 text-center text-xs">
              <p className="font-semibold">{doc.representativeName || "Authorized Representative"}</p>
              <p className="urdu-text text-xs text-gray-600">مجاز نمائندہ کے دستخط</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {pageIndex === 0 && (
        <div className="border-b border-gray-200 pb-2.5 mb-3">
          <h2 className={`text-lg font-bold text-[#065F46] ${hasUrdu(doc.title) ? "urdu-text text-xl" : ""}`}>
            {doc.title || (doc.templateId === "meeting_minutes" ? "Minutes of Meeting" : "Official Note")}
          </h2>
          {doc.templateId === "meeting_minutes" && (
            <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-xs text-gray-700 mt-2">
              <div><strong>Date / Time:</strong> {doc.date} {doc.meetingTime ? `| ${doc.meetingTime}` : ""}</div>
              <div><strong>Venue / Platform:</strong> {doc.meetingLocation || "—"}</div>
              <div className="col-span-2"><strong>Participants:</strong> {doc.participants || "—"}</div>
              {doc.agenda && <div className="col-span-2"><strong>Agenda:</strong> {doc.agenda}</div>}
            </div>
          )}
          {doc.templateId === "official_notes" && (
            <div className="text-xs text-gray-700 mt-2 space-y-1">
              <div><strong>Subject:</strong> {doc.subject || "—"}</div>
              {doc.instructions && <div><strong>Additional Instructions:</strong> {doc.instructions}</div>}
            </div>
          )}
        </div>
      )}

      <div>
        {blocks.map((b, i) => (
          <BlockView key={i} block={b} />
        ))}
      </div>

      {pageIndex === totalPages - 1 && (
        <div className="signature-block pt-6 mt-6">
          {doc.templateId === "meeting_minutes" ? (
            <>
              {(doc.decisions || doc.actionItems || doc.nextMeeting) && (
                <div className="text-xs bg-gray-50 border border-gray-200 rounded p-3 mb-6 space-y-1">
                  {doc.decisions && <p><strong>Decisions &amp; Resolutions:</strong> {doc.decisions}</p>}
                  {doc.actionItems && <p><strong>Action Items:</strong> {doc.actionItems}</p>}
                  {doc.nextMeeting && <p><strong>Next Meeting:</strong> {doc.nextMeeting}</p>}
                </div>
              )}
              <div className="grid grid-cols-2 gap-10 pt-8">
                <div className="border-t border-gray-700 pt-2 text-center text-xs">
                  <p className="font-semibold">{doc.presidentName || "President"}</p>
                  <p className="text-gray-500">President Signature</p>
                </div>
                <div className="border-t border-gray-700 pt-2 text-center text-xs">
                  <p className="font-semibold">{doc.secretaryName || "Secretary"}</p>
                  <p className="text-gray-500">Secretary Signature</p>
                </div>
              </div>
            </>
          ) : (
            <div className="flex justify-end pt-8">
              <div className="w-64 border-t border-gray-700 pt-2 text-center text-xs">
                <p className="font-semibold">{doc.authorizedName || "Authorized Signatory"}</p>
                <p className="text-gray-500">{doc.designation || "Designation"}</p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

