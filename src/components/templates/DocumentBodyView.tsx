import React from "react";
import type { DocumentInput, ParsedBlock } from "../../types/document";
import { hasUrdu, formatMeetingTime } from "../../utils/formatter";

export const DocumentBodyView: React.FC<{
  doc: DocumentInput;
  blocks: ParsedBlock[];
  pageIndex: number;
  totalPages: number;
}> = ({ doc }) => {
  // 1. RATION RECEIVING SLIP (Redesigned: Minimal Black & White, 2-Column Table)
  if (doc.templateId === "ration_slip") {
    return (
      <div className="space-y-4 text-black bg-white">
        {/* Single Centered Heading */}
        <div className="border-b border-black pb-2 text-center">
          <h2 className="text-lg font-bold text-black tracking-wide uppercase">
            Official Beneficiary Receipt
          </h2>
        </div>

        {/* Receiving Date & Slip Reference No. */}
        <div className="grid grid-cols-2 border border-gray-300 text-xs">
          <div className="px-3 py-2 border-r border-gray-300 flex items-center justify-between gap-2">
            <span className="font-semibold text-gray-700">Receiving Date:</span>
            <span className="font-medium text-black">{doc.date || "____ / ____ / 2027"}</span>
          </div>
          <div className="px-3 py-2 flex items-center justify-between gap-2">
            <span className="font-semibold text-gray-700">Slip Reference No.:</span>
            <span className="font-medium text-black">{doc.referenceNo || "___________"}</span>
          </div>
        </div>

        {/* Single Two-Column Information Table */}
        <table className="w-full border-collapse border border-gray-400 text-xs text-black">
          <thead>
            <tr className="border-b border-gray-400">
              <th className="w-[42%] px-3 py-2 text-left font-bold text-black border-r border-gray-300 bg-white">
                Field Name
              </th>
              <th className="w-[58%] px-3 py-2 text-left font-bold text-black bg-white">
                Beneficiary Information / Details
              </th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-gray-300">
              <td className="px-3 py-2.5 border-r border-gray-300 align-top">
                <div className="font-semibold text-black">1. Beneficiary Name</div>
                <div className="urdu-text text-sm font-bold text-black mt-0.5">
                  راشن وصول کرنے والے کا نام
                </div>
              </td>
              <td className="px-3 py-2.5 align-middle font-medium text-black min-h-[42px]" dir="auto">
                {doc.recipientName || ""}
              </td>
            </tr>

            <tr className="border-b border-gray-300">
              <td className="px-3 py-2.5 border-r border-gray-300 align-top">
                <div className="font-semibold text-black">2. Mobile Number</div>
                <div className="urdu-text text-sm font-bold text-black mt-0.5">
                  موبائل نمبر
                </div>
              </td>
              <td className="px-3 py-2.5 align-middle font-medium text-black" dir="ltr">
                {doc.recipientPhone || ""}
              </td>
            </tr>

            <tr className="border-b border-gray-300">
              <td className="px-3 py-2.5 border-r border-gray-300 align-top">
                <div className="font-semibold text-black">3. Complete Address</div>
                <div className="urdu-text text-sm font-bold text-black mt-0.5">
                  مکمل پتہ
                </div>
              </td>
              <td className="px-3 py-2.5 align-middle font-medium text-black" dir="auto">
                {doc.recipientAddress || ""}
              </td>
            </tr>

            <tr>
              <td className="px-3 py-2.5 border-r border-gray-300 align-top">
                <div className="font-semibold text-black">4. Ration Details</div>
                <div className="urdu-text text-sm font-bold text-black mt-0.5">
                  راشن کی تفصیلات
                </div>
              </td>
              <td className="px-3 py-2.5 align-top">
                <div
                  className="rich-doc-content text-xs text-black min-h-[96px]"
                  dangerouslySetInnerHTML={{ __html: doc.contentHtml || "<p></p>" }}
                />
              </td>
            </tr>
          </tbody>
        </table>

        {/* Beneficiary Declaration (Urdu RTL) */}
        <div className="border-t border-b border-gray-300 py-3 px-2">
          <p
            className="urdu-text text-sm font-bold text-black text-center leading-loose"
            style={{ textAlign: "center" }}
          >
            &ldquo;میں تصدیق کرتا/کرتی ہوں کہ مجھے دستِ امید ویلفیئر کی جانب سے مذکورہ بالا راشن مکمل طور پر اور باعزت طریقے سے موصول ہو گیا ہے۔&rdquo;
          </p>
        </div>

        {/* Signatures & Thumb Impression Section */}
        <div className="signature-block grid grid-cols-2 gap-6 pt-2 text-xs text-black">
          <div className="border border-gray-400 p-3 h-32 flex flex-col justify-between">
            <div className="space-y-0.5">
              <p className="font-bold text-black text-[11px] leading-snug">
                Recipient Signature / Thumb Impression
              </p>
              <p className="urdu-text text-xs font-bold text-black leading-snug">
                وصول کنندہ کے دستخط / انگوٹھے کا نشان
              </p>
            </div>
            <div className="border-t border-dotted border-gray-400 pt-1 text-[10px] text-gray-600 flex justify-between">
              <span>Signature / Thumb</span>
              <span>Date: {doc.date || "____/____/2027"}</span>
            </div>
          </div>

          <div className="border border-gray-400 p-3 h-32 flex flex-col justify-between">
            <div className="space-y-0.5">
              <p className="font-bold text-black text-[11px] leading-snug">
                Authorized Representative / Delivery Person
              </p>
              <p className="urdu-text text-xs font-bold text-black leading-snug">
                نمائندہ / راشن پہنچانے والے کے دستخط
              </p>
            </div>
            <div className="border-t border-dotted border-gray-400 pt-1 text-[10px] text-gray-700 flex justify-between">
              <span className="font-semibold">{doc.representativeName || "Authorized Representative"}</span>
              <span>Signature</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 2. MINUTES OF MEETING (Unchanged)
  if (doc.templateId === "meeting_minutes") {
    const participantsList = [
      ...(doc.selectedParticipants || []),
      ...(doc.customParticipants
        ? doc.customParticipants.split(",").map((s) => s.trim()).filter(Boolean)
        : []),
    ];
    const cleanAgenda = (doc.agendaItems || []).map((a) => a.trim()).filter(Boolean);
    const formattedTime = formatMeetingTime(doc.meetingTime);
    const showPresident = doc.includePresidentSignature !== false;
    const showSecretary = doc.includeSecretarySignature !== false;

    return (
      <div className="space-y-5 text-black bg-white">
        <div className="border-b border-black pb-2">
          <h2
            className={`text-lg font-bold text-black tracking-tight ${hasUrdu(doc.title) ? "urdu-text text-xl" : ""}`}
            dir="auto"
          >
            {doc.title || "Minutes of Meeting"}
          </h2>
        </div>

        <table className="w-full border-collapse border border-gray-400 text-xs text-black">
          <tbody>
            <tr className="border-b border-gray-300">
              <td className="w-1/2 px-3 py-2 border-r border-gray-300">
                <span className="font-semibold text-gray-700">Meeting Date: </span>
                <span className="font-medium text-black">{doc.date || "—"}</span>
              </td>
              <td className="w-1/2 px-3 py-2">
                <span className="font-semibold text-gray-700">Meeting Time: </span>
                <span className="font-medium text-black">{formattedTime}</span>
              </td>
            </tr>
            <tr className="border-b border-gray-300">
              <td className="px-3 py-2 border-r border-gray-300">
                <span className="font-semibold text-gray-700">Reference No.: </span>
                <span className="font-medium text-black">{doc.referenceNo || "—"}</span>
              </td>
              <td className="px-3 py-2">
                <span className="font-semibold text-gray-700">Venue / Platform: </span>
                <span className="font-medium text-black" dir="auto">{doc.meetingLocation || "—"}</span>
              </td>
            </tr>
            <tr>
              <td colSpan={2} className="px-3 py-2">
                <span className="font-semibold text-gray-700">Participants: </span>
                <span className="font-medium text-black" dir="auto">
                  {participantsList.length > 0 ? participantsList.join(", ") : "—"}
                </span>
              </td>
            </tr>
          </tbody>
        </table>

        {cleanAgenda.length > 0 && (
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-black border-b border-gray-400 pb-1 mb-2">
              Meeting Agenda
            </h3>
            <ol className="list-decimal pl-5 space-y-1 text-xs text-black">
              {cleanAgenda.map((item, idx) => (
                <li key={idx} dir="auto" className={hasUrdu(item) ? "urdu-text text-sm" : ""}>
                  {item}
                </li>
              ))}
            </ol>
          </div>
        )}

        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-black border-b border-gray-400 pb-1 mb-2">
            Discussion &amp; Decisions
          </h3>
          <div
            className="rich-doc-content text-xs text-black"
            dangerouslySetInnerHTML={{ __html: doc.contentHtml || "<p></p>" }}
          />
        </div>

        {(doc.decisions || doc.actionItems || doc.nextMeeting) && (
          <div className="border-t border-b border-gray-300 py-2.5 space-y-1.5 text-xs text-black">
            {doc.decisions && (
              <p dir="auto">
                <strong className="font-bold text-black">Key Decisions:</strong> {doc.decisions}
              </p>
            )}
            {doc.actionItems && (
              <p dir="auto">
                <strong className="font-bold text-black">Action Items &amp; Responsibilities:</strong> {doc.actionItems}
              </p>
            )}
            {doc.nextMeeting && (
              <p dir="auto">
                <strong className="font-bold text-black">Next Meeting:</strong> {doc.nextMeeting}
              </p>
            )}
          </div>
        )}

        {(showPresident || showSecretary) && (
          <div className={`signature-block grid ${showPresident && showSecretary ? "grid-cols-2" : "grid-cols-1 max-w-xs"} gap-12 pt-10 text-xs text-black`}>
            {showPresident && (
              <div className="space-y-2">
                <p className="font-bold uppercase tracking-wide text-black border-b border-gray-300 pb-1">
                  President
                </p>
                <p className="pt-1">
                  <span className="font-semibold text-gray-700">Name: </span>
                  <span className="font-medium text-black">{doc.presidentName || "Komail Ali Khan"}</span>
                </p>
                <p className="pt-5">
                  <span className="font-semibold text-gray-700">Signature: </span>
                  <span className="inline-block border-b border-black w-40 align-bottom" />
                </p>
              </div>
            )}

            {showSecretary && (
              <div className="space-y-2">
                <p className="font-bold uppercase tracking-wide text-black border-b border-gray-300 pb-1">
                  Information Secretary
                </p>
                <p className="pt-1">
                  <span className="font-semibold text-gray-700">Name: </span>
                  <span className="font-medium text-black">{doc.secretaryName || "Danyal Siraj"}</span>
                </p>
                <p className="pt-5">
                  <span className="font-semibold text-gray-700">Signature: </span>
                  <span className="inline-block border-b border-black w-40 align-bottom" />
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // 3. OFFICIAL NOTES (Unchanged)
  return (
    <div className="space-y-4">
      <div className="border border-gray-300 rounded overflow-hidden text-xs">
        <div className="grid grid-cols-2 divide-x divide-gray-200 border-b border-gray-200 bg-gray-50/60">
          <div className="px-3 py-1.5">
            <span className="text-gray-500">Date: </span>
            <span className="font-semibold text-gray-900">{doc.date || "—"}</span>
          </div>
          <div className="px-3 py-1.5">
            <span className="text-gray-500">Reference No.: </span>
            <span className="font-semibold text-gray-900">{doc.referenceNo || "—"}</span>
          </div>
        </div>
        <div className="px-3 py-2 flex items-baseline justify-between gap-3">
          <div className="flex-1" dir="auto">
            <span className="text-gray-500 font-medium">Subject: </span>
            <span className={`font-bold text-[#065F46] ${hasUrdu(doc.subject || "") ? "urdu-text text-base" : "text-sm"}`}>
              {doc.subject || doc.title || "—"}
            </span>
          </div>
          <span className="urdu-text text-sm font-bold text-gray-600 shrink-0">موضوع</span>
        </div>
      </div>

      <div
        className="rich-doc-content text-xs text-gray-900 min-h-[260px]"
        dangerouslySetInnerHTML={{ __html: doc.contentHtml || "<p></p>" }}
      />

      <div className="signature-block pt-10 grid grid-cols-2 gap-12">
        <div className="border-t border-gray-700 pt-2 text-xs">
          <p className="text-[11px] text-gray-500 uppercase tracking-wider">Prepared By</p>
          <p className="font-bold text-gray-900 mt-0.5">{doc.preparedBy || "Authorized Officer"}</p>
          <p className="text-[11px] text-gray-600">{doc.designation || "Designation"}</p>
        </div>

        {doc.approvedBy ? (
          <div className="border-t border-gray-700 pt-2 text-xs">
            <p className="text-[11px] text-gray-500 uppercase tracking-wider">Approved By</p>
            <p className="font-bold text-gray-900 mt-0.5">{doc.approvedBy}</p>
            <p className="text-[11px] text-gray-600">Signature &amp; Date</p>
          </div>
        ) : (
          <div />
        )}
      </div>
    </div>
  );
};
