import React from "react";
import type { DocumentInput, ParsedBlock } from "../../types/document";
import type { SignatureProfile } from "../../types/signature";
import { hasUrdu, formatMeetingTime, formatOfficialDate } from "../../utils/formatter";
import { findActiveSignatureByName } from "../../utils/signatureStorage";
import { SignatureImage } from "../signatures/SignatureImage";

export const DocumentBodyView: React.FC<{
  doc: DocumentInput;
  blocks: ParsedBlock[];
  pageIndex: number;
  totalPages: number;
  signatureProfiles?: SignatureProfile[];
}> = ({ doc, signatureProfiles = [] }) => {
  const embedSigs = doc.includeDigitalSignatures !== false;

  // 1. RATION RECEIVING SLIP (Strict 1-Page A4)
  if (doc.templateId === "ration_slip") {
    return (
      <div className="doc-standard-body space-y-3.5 text-black bg-white">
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
              <td className="w-[40%] px-2.5 py-2 border-r border-gray-400 align-middle bg-white">
                <div className="flex items-baseline justify-start gap-1.5 flex-wrap">
                  <span className="font-semibold text-xs text-black" dir="ltr">1. Beneficiary Name</span>
                  <span className="text-gray-400">/</span>
                  <span className="urdu-text text-[10.5px] font-bold text-black leading-snug bidi-auto" dir="rtl">راشن وصول کرنے والے کا نام</span>
                </div>
              </td>
              <td className="w-[60%] px-3 py-2 align-middle font-medium text-black bg-white" dir="auto">
                {doc.recipientName || ""}
              </td>
            </tr>

            <tr className="border-b border-gray-400">
              <td className="px-2.5 py-2 border-r border-gray-400 align-middle bg-white">
                <div className="flex items-baseline justify-start gap-1.5 flex-wrap">
                  <span className="font-semibold text-xs text-black" dir="ltr">2. Mobile Number</span>
                  <span className="text-gray-400">/</span>
                  <span className="urdu-text text-[10.5px] font-bold text-black leading-snug bidi-auto" dir="rtl">موبائل نمبر</span>
                </div>
              </td>
              <td className="px-3 py-2 align-middle font-medium text-black bg-white" dir="ltr">
                {doc.recipientPhone || ""}
              </td>
            </tr>

            <tr className="border-b border-gray-400">
              <td className="px-2.5 py-2 border-r border-gray-400 align-middle bg-white">
                <div className="flex items-baseline justify-start gap-1.5 flex-wrap">
                  <span className="font-semibold text-xs text-black" dir="ltr">3. Complete Address</span>
                  <span className="text-gray-400">/</span>
                  <span className="urdu-text text-[10.5px] font-bold text-black leading-snug bidi-auto" dir="rtl">مکمل پتہ</span>
                </div>
              </td>
              <td className="px-3 py-2 align-middle font-medium text-black bg-white" dir="auto">
                {doc.recipientAddress || ""}
              </td>
            </tr>

            <tr>
              <td className="px-2.5 py-2 border-r border-gray-400 align-top bg-white">
                <div className="flex items-baseline justify-start gap-1.5 flex-wrap">
                  <span className="font-semibold text-xs text-black" dir="ltr">4. Ration Details</span>
                  <span className="text-gray-400">/</span>
                  <span className="urdu-text text-[10.5px] font-bold text-black leading-snug bidi-auto" dir="rtl">راشن کی تفصیلات</span>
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

        {/* Compact 2-Column Side-by-Side Signatures */}
        <div className="signature-block grid grid-cols-2 gap-6 pt-2 items-start text-black bg-white">
          {/* LEFT COLUMN: Recipient Signature / Thumb Impression (Always Manual) */}
          <div>
            <div className="pb-1.5 border-b border-gray-400 space-y-0.5">
              <div className="font-bold text-xs text-black leading-snug" dir="ltr">
                Recipient Signature / Thumb Impression
              </div>
              <div className="urdu-text text-xs font-bold text-black leading-snug bidi-auto" dir="rtl">
                وصول کنندہ کے دستخط / انگوٹھے کا نشان
              </div>
            </div>
            <div className="pt-24 pb-1">
              <div className="border-b border-black w-full" />
            </div>
          </div>

          {/* RIGHT COLUMN: Authorized Representative / Delivery Person */}
          <div>
            <div className="pb-1.5 border-b border-gray-400 space-y-0.5">
              <div className="font-bold text-xs text-black leading-snug" dir="ltr">
                Authorized Representative / Delivery Person
              </div>
              <div className="urdu-text text-xs font-bold text-black leading-snug bidi-auto" dir="rtl">
                نمائندہ / راشن پہنچانے والے کے دستخط
              </div>
            </div>

            <div className="divide-y divide-gray-200 text-right">
              {doc.selectedDeliveryPersons && doc.selectedDeliveryPersons.length > 0 ? (
                doc.selectedDeliveryPersons.map((person) => {
                  const matchedSig = embedSigs
                    ? findActiveSignatureByName(signatureProfiles, person.name)?.imageDataUrl
                    : null;
                  return (
                    <div key={person.id} className="py-2 text-[11px] text-black leading-snug text-right">
                      <div>
                        <strong className="font-bold">{person.name}</strong>
                        <span className="mx-1 text-gray-400">|</span>
                        <span>S/O {person.fatherName}</span>
                        <span className="mx-1 text-gray-400">|</span>
                        <span dir="ltr">{person.mobile}</span>
                      </div>
                      {matchedSig && (
                        <SignatureImage src={matchedSig} alt={person.name} maxHeightPx={32} align="right" />
                      )}
                      <div className={matchedSig ? "pt-1" : "pt-8"}>
                        <span className="font-semibold">Signature: </span>
                        <span className="inline-block border-b border-black w-52 align-bottom" />
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="pt-24 pb-1 text-[11px] text-black text-right">
                  <span className="font-semibold">Signature: </span>
                  <span className="inline-block border-b border-black w-52 align-bottom" />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 2. MINUTES OF MEETING (Multi-Page A4)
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
    const presidentSig = embedSigs
      ? findActiveSignatureByName(signatureProfiles, doc.presidentName || "Komail Ali Khan")?.imageDataUrl
      : null;
    const secretarySig = embedSigs
      ? findActiveSignatureByName(signatureProfiles, doc.secretaryName || "Danyal Siraj")?.imageDataUrl
      : null;

    return (
      <div className="doc-standard-body space-y-5 text-black bg-white">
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
          <div
            className={`signature-block grid ${
              showPresident && showSecretary ? "grid-cols-2" : "grid-cols-1 max-w-xs"
            } gap-16 ${presidentSig || secretarySig ? "pt-14" : "pt-24"} text-xs text-black`}
          >
            {showPresident && (
              <div className="text-center">
                {presidentSig && (
                  <SignatureImage src={presidentSig} alt="President Signature" maxHeightPx={46} align="center" />
                )}
                <div className="border-t border-black pt-2 mt-1">
                  <p className="font-bold text-black text-sm">{doc.presidentName || "Komail Ali Khan"}</p>
                  <p className="text-[11px] text-gray-700 mt-0.5">President</p>
                </div>
              </div>
            )}

            {showSecretary && (
              <div className="text-center">
                {secretarySig && (
                  <SignatureImage src={secretarySig} alt="Secretary Signature" maxHeightPx={46} align="center" />
                )}
                <div className="border-t border-black pt-2 mt-1">
                  <p className="font-bold text-black text-sm">{doc.secretaryName || "Danyal Siraj"}</p>
                  <p className="text-[11px] text-gray-700 mt-0.5">Information Secretary</p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // 3. OFFICIAL NOTES (Multi-Page A4)
  const showPrepared = doc.includePreparedBy !== false;
  const showApproved = doc.includeApprovedBy !== false;
  const formattedDate = formatOfficialDate(doc.date);
  const preparedSig = embedSigs
    ? findActiveSignatureByName(signatureProfiles, "Danyal Siraj")?.imageDataUrl
    : null;
  const approvedSig = embedSigs
    ? findActiveSignatureByName(signatureProfiles, "Komail Ali Khan")?.imageDataUrl
    : null;

  return (
    <div className="doc-standard-body space-y-4 text-black bg-white text-[11pt]">
      {/* A. Reference Number & Date */}
      <div className="flex items-center justify-between border-b border-gray-400 pb-1.5 text-[10pt] text-black">
        <div>
          <span className="font-bold">Ref. No.: </span>
          <span>{doc.referenceNo || "—"}</span>
        </div>
        <div>
          <span className="font-bold">Date: </span>
          <span>{formattedDate}</span>
        </div>
      </div>

      {/* B. Subject */}
      <div className="border-b border-gray-300 pb-2 text-[16pt] text-black" dir="auto">
        <span className="font-bold uppercase tracking-wide text-[11pt] text-black mr-2">
          Subject:
        </span>
        <span className={`font-bold text-[#065F46] text-[16pt] ${hasUrdu(doc.subject || "") ? "urdu-text" : ""}`}>
          {doc.subject || doc.title || "—"}
        </span>
      </div>

      {/* C. Main Official Content */}
      <div
        className="rich-doc-content text-[11pt] text-black leading-[1.15] text-justify min-h-[200px]"
        dangerouslySetInnerHTML={{ __html: doc.contentHtml || "<p></p>" }}
      />

      {/* D. Signature / Approval Section */}
      {(showPrepared || showApproved) && (
        <div
          className={`signature-block grid ${
            showPrepared && showApproved ? "grid-cols-2 gap-12" : "grid-cols-1 max-w-xs"
          } pt-8 text-[11pt] text-black`}
        >
          {showPrepared && (
            <div className="space-y-1.5">
              <p className="font-bold uppercase tracking-wider text-[10pt] text-[#065F46] border-b border-gray-400 pb-1">
                Prepared By
              </p>
              <p className="pt-1">
                <span className="font-semibold">Name: </span>
                <span>Danyal Siraj</span>
              </p>
              <p>
                <span className="font-semibold">Designation: </span>
                <span>Information Secretary</span>
              </p>
              {preparedSig && (
                <SignatureImage src={preparedSig} alt="Danyal Siraj Signature" maxHeightPx={44} align="left" />
              )}
              <p className={preparedSig ? "pt-1" : "pt-7"}>
                <span className="font-semibold">Signature: </span>
                <span className="inline-block border-b border-black w-44 align-bottom" />
              </p>
            </div>
          )}

          {showApproved && (
            <div className="space-y-1.5">
              <p className="font-bold uppercase tracking-wider text-[10pt] text-[#065F46] border-b border-gray-400 pb-1">
                Approved By
              </p>
              <p className="pt-1">
                <span className="font-semibold">Name: </span>
                <span>Komail Ali Khan</span>
              </p>
              <p>
                <span className="font-semibold">Designation: </span>
                <span>President</span>
              </p>
              {approvedSig && (
                <SignatureImage src={approvedSig} alt="Komail Ali Khan Signature" maxHeightPx={44} align="left" />
              )}
              <p className={approvedSig ? "pt-1" : "pt-7"}>
                <span className="font-semibold">Signature: </span>
                <span className="inline-block border-b border-black w-44 align-bottom" />
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
