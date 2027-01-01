import React from "react";
import type { DocumentInput, ParsedBlock } from "../../types/document";
import { hasUrdu, formatMeetingTime } from "../../utils/formatter";

export const DocumentBodyView: React.FC<{
  doc: DocumentInput;
  blocks: ParsedBlock[];
  pageIndex: number;
  totalPages: number;
}> = ({ doc }) => {
  // 1. RATION RECEIVING SLIP
  if (doc.templateId === "ration_slip") {
    return (
      <div className="space-y-3.5 text-black bg-white">
        {/* Single Centered Heading */}
        <div className="border-b border-black pb-1.5 text-center">
          <h2 className="text-lg font-bold text-black tracking-wide uppercase">
            RATION RECEIVING SLIP
          </h2>
        </div>

        {/* Receiving Date & Slip Reference No. */}
        <div className="grid grid-cols-2 border border-gray-400 text-xs">
          <div className="px-3 py-1.5 border-r border-gray-400 flex items-center justify-between gap-2">
            <span className="font-semibold text-black">Receiving Date:</span>
            <span className="font-normal text-black">{doc.date || "____ / ____ / 2027"}</span>
          </div>
          <div className="px-3 py-1.5 flex items-center justify-between gap-2">
            <span className="font-semibold text-black">Slip Reference No.:</span>
            <span className="font-normal text-black">{doc.referenceNo || "___________"}</span>
          </div>
        </div>

        {/* Clean 2-Column MS Word-Style Table */}
        <table className="w-full border-collapse border border-gray-500 text-xs text-black table-fixed">
          <tbody>
            <tr className="border-b border-gray-400">
              <td className="w-[44%] px-2.5 py-2 border-r border-gray-400 align-middle bg-white">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-semibold text-black whitespace-nowrap" dir="ltr">1. Beneficiary Name</span>
                  <span className="urdu-text text-xs font-bold text-black leading-normal" dir="rtl">راشن وصول کرنے والے کا نام</span>
                </div>
              </td>
              <td className="w-[56%] px-3 py-2 align-middle font-medium text-black bg-white" dir="auto">
                {doc.recipientName || ""}
              </td>
            </tr>

            <tr className="border-b border-gray-400">
              <td className="px-2.5 py-2 border-r border-gray-400 align-middle bg-white">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-semibold text-black whitespace-nowrap" dir="ltr">2. Mobile Number</span>
                  <span className="urdu-text text-xs font-bold text-black leading-normal" dir="rtl">موبائل نمبر</span>
                </div>
              </td>
              <td className="px-3 py-2 align-middle font-medium text-black bg-white" dir="ltr">
                {doc.recipientPhone || ""}
              </td>
            </tr>

            <tr className="border-b border-gray-400">
              <td className="px-2.5 py-2 border-r border-gray-400 align-middle bg-white">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-semibold text-black whitespace-nowrap" dir="ltr">3. Complete Address</span>
                  <span className="urdu-text text-xs font-bold text-black leading-normal" dir="rtl">مکمل پتہ</span>
                </div>
              </td>
              <td className="px-3 py-2 align-middle font-medium text-black bg-white" dir="auto">
                {doc.recipientAddress || ""}
              </td>
            </tr>

            <tr>
              <td className="px-2.5 py-2 border-r border-gray-400 align-top bg-white">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-semibold text-black whitespace-nowrap" dir="ltr">4. Ration Details</span>
                  <span className="urdu-text text-xs font-bold text-black leading-normal" dir="rtl">راشن کی تفصیلات</span>
                </div>
              </td>
              <td className="px-3 py-2 align-top bg-white break-words">
                <div
                  className="rich-doc-content text-xs text-black leading-relaxed min-h-[72px]"
                  dangerouslySetInnerHTML={{ __html: doc.contentHtml || "<p></p>" }}
                />
              </td>
            </tr>
          </tbody>
        </table>

        {/* Beneficiary Declaration (Urdu RTL) */}
        <div className="border-t border-b border-gray-300 py-2.5 px-2">
          <p
            className="urdu-text text-sm font-bold text-black text-center leading-loose"
            style={{ textAlign: "center" }}
          >
            &ldquo;میں تصدیق کرتا/کرتی ہوں کہ مجھے دستِ امید ویلفیئر کی جانب سے مذکورہ بالا راشن مکمل طور پر اور باعزت طریقے سے موصول ہو گیا ہے۔&rdquo;
          </p>
        </div>

        {/* Signatures Section A & B */}
        <div className="space-y-3 pt-1 text-xs text-black">
          {/* Section A: Recipient Signature / Thumb Impression */}
          <div className="signature-block border border-gray-500 bg-white">
            <div className="px-3 py-1.5 border-b border-gray-400 flex items-baseline justify-between gap-3">
              <span className="font-bold text-xs text-black whitespace-nowrap" dir="ltr">
                Recipient Signature / Thumb Impression
              </span>
              <span className="urdu-text text-xs font-bold text-black leading-normal whitespace-nowrap" dir="rtl">
                وصول کنندہ کے دستخط / انگوٹھے کا نشان
              </span>
            </div>
            <div className="px-3 pt-14 pb-2 flex items-end justify-between text-[11px] text-gray-800">
              <span>
                Signature / Thumb Impression: <span className="inline-block border-b border-black w-48 align-bottom" />
              </span>
              <span>Date: {doc.date || "____/____/2027"}</span>
            </div>
          </div>

          {/* Section B: Authorized Representative / Delivery Person */}
          <div className="signature-block border border-gray-500 bg-white">
            <div className="px-3 py-1.5 border-b border-gray-400 flex items-baseline justify-between gap-3">
              <span className="font-bold text-xs text-black whitespace-nowrap" dir="ltr">
                Authorized Representative / Delivery Person
              </span>
              <span className="urdu-text text-xs font-bold text-black leading-normal whitespace-nowrap" dir="rtl">
                نمائندہ / راشن پہنچانے والے کے دستخط
              </span>
            </div>

            <div className="divide-y divide-gray-300">
              {doc.selectedDeliveryPersons && doc.selectedDeliveryPersons.length > 0 ? (
                doc.selectedDeliveryPersons.map((person) => (
                  <div key={person.id} className="px-3 py-2.5 space-y-2.5">
                    <div className="text-xs text-black">
                      <strong className="font-bold">{person.name}</strong>
                      <span className="mx-2 text-gray-400">|</span>
                      <span>S/O {person.fatherName}</span>
                      <span className="mx-2 text-gray-400">|</span>
                      <span dir="ltr">{person.mobile}</span>
                    </div>
                    <div className="pt-3 text-[11px] text-black">
                      <span className="font-semibold">Signature: </span>
                      <span className="inline-block border-b border-black w-56 align-bottom" />
                    </div>
                  </div>
                ))
              ) : (
                <div className="px-3 pt-10 pb-2.5 text-[11px] text-gray-700 flex items-end justify-between">
                  <span>
                    Signature: <span className="inline-block border-b border-black w-56 align-bottom" />
                  </span>
                  <span>Authorized Representative</span>
                </div>
              )}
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
