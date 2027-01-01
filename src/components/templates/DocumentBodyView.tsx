import React from "react";
import type { DocumentInput, ParsedBlock } from "../../types/document";
import type { SignatureProfile } from "../../types/signature";
import { hasUrdu, formatMeetingTime, formatOfficialDate } from "../../utils/formatter";
import { findActiveSignatureByName, findSignatoryByIdOrName } from "../../utils/signatureStorage";
import { SignatureImage } from "../signatures/SignatureImage";

export const DocumentBodyView: React.FC<{
  doc: DocumentInput;
  blocks: ParsedBlock[];
  pageIndex: number;
  totalPages: number;
  signatureProfiles?: SignatureProfile[];
}> = ({ doc, signatureProfiles = [] }) => {
  const embedSigs = doc.includeDigitalSignatures !== false;

  // 1. RATION RECEIVING SLIP (Unchanged — Strict 1-Page A4)
  if (doc.templateId === "ration_slip") {
    return (
      <div className="doc-standard-body space-y-3.5 text-black bg-white">
        <div className="border-b border-black pb-1.5 text-center">
          <h2 className="text-lg font-bold text-black tracking-wide uppercase">
            RATION RECEIVING SLIP
          </h2>
        </div>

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

        <div className="border-t border-b border-gray-300 py-2.5 px-2">
          <p
            className="urdu-text text-sm font-bold text-black text-center leading-loose"
            style={{ textAlign: "center" }}
          >
            &ldquo;میں تصدیق کرتا/کرتی ہوں کہ مجھے دستِ امید ویلفیئر کی جانب سے مذکورہ بالا راشن مکمل طور پر اور باعزت طریقے سے موصول ہو گیا ہے۔&rdquo;
          </p>
        </div>

        <div className="signature-block grid grid-cols-2 gap-6 pt-2 items-start text-black bg-white">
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
                  const matchedProfile = embedSigs ? findActiveSignatureByName(signatureProfiles, person.name) : undefined;
                  const matchedSig = matchedProfile?.imageDataUrl || null;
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
                        <SignatureImage src={matchedSig} alt={person.name} maxHeightPx={34} maxWidthPx={140} scale={matchedProfile?.scale} align="right" />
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

  // 2. MINUTES OF MEETING (Multi-Page A4, Per-Signatory Independent Controls)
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

    const presidentName = doc.presidentName || "Komail Ali Khan";
    const secretaryName = doc.secretaryName || "Danyal Siraj";

    const usePresidentSig = embedSigs && doc.usePresidentDigitalSignature !== false;
    const useSecretarySig = embedSigs && doc.useSecretaryDigitalSignature !== false;

    const presidentProfile = usePresidentSig ? findActiveSignatureByName(signatureProfiles, presidentName) : undefined;
    const secretaryProfile = useSecretarySig ? findActiveSignatureByName(signatureProfiles, secretaryName) : undefined;
    const presidentSig = presidentProfile?.imageDataUrl || null;
    const secretarySig = secretaryProfile?.imageDataUrl || null;

    const extraSignatories = (doc.extraSignatoryIds || [])
      .map((id) => signatureProfiles.find((p) => p.id === id))
      .filter((p): p is SignatureProfile => Boolean(p));

    const allSignatories: { key: string; name: string; designation: string; img: string | null; scale?: number }[] = [];
    if (showPresident) {
      allSignatories.push({
        key: "president",
        name: presidentName,
        designation: "President",
        img: presidentSig || null,
        scale: presidentProfile?.scale,
      });
    }
    if (showSecretary) {
      allSignatories.push({
        key: "secretary",
        name: secretaryName,
        designation: "Information Secretary",
        img: secretarySig || null,
        scale: secretaryProfile?.scale,
      });
    }
    for (const extra of extraSignatories) {
      const useExtraSig = embedSigs && doc.extraSignatoryDigitalMap?.[extra.id] !== false;
      allSignatories.push({
        key: extra.id,
        name: extra.fullName,
        designation: extra.designation,
        img: useExtraSig && extra.isActive ? extra.imageDataUrl : null,
        scale: extra.scale,
      });
    }

    const sigGridCols =
      allSignatories.length === 1
        ? "grid-cols-1 max-w-xs mx-auto"
        : allSignatories.length === 3
        ? "grid-cols-3 gap-8"
        : "grid-cols-2 gap-14";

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

        {allSignatories.length > 0 && (
          <div className={`signature-block grid ${sigGridCols} pt-14 text-xs text-black items-end`}>
            {allSignatories.map((sig) => (
              <div key={sig.key} className="text-center flex flex-col justify-end">
                <div className="min-h-[64px] flex items-end justify-center pb-1.5">
                  {sig.img && (
                    <SignatureImage
                      src={sig.img}
                      alt={`${sig.name} Signature`}
                      maxHeightPx={60}
                      maxWidthPx={180}
                      align="center"
                    />
                  )}
                </div>
                <div className="border-t border-black pt-2">
                  <p className="font-bold text-black text-sm">{sig.name}</p>
                  <p className="text-[11px] text-gray-700 mt-0.5">{sig.designation}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // 4. RESIGNATION LETTER (Submission distinct from formal acceptance)
  if (doc.templateId === "resignation_letter") {
    const presidentProfile = findSignatoryByIdOrName(
      signatureProfiles,
      doc.presidentSignatoryId,
      doc.presidentName || "Komail Ali Khan"
    );
    const memberProfile = findSignatoryByIdOrName(
      signatureProfiles,
      doc.memberSignatoryId,
      doc.memberName
    );

    const presidentName = presidentProfile?.fullName || doc.presidentName || "Komail Ali Khan";
    const presidentDesig = presidentProfile?.designation || "President";
    const memberName = doc.memberName || memberProfile?.fullName || "Member";
    const memberDesig = doc.memberDesignation || memberProfile?.designation || "Member";

    const showMember = doc.includeMemberSignature !== false;
    const showPresident = doc.includePresidentApprovalSignature !== false;

    const memberSig =
      embedSigs && doc.useMemberDigitalSignature !== false && memberProfile?.isActive
        ? memberProfile.imageDataUrl
        : null;
    const presidentSig =
      embedSigs && doc.usePresidentApprovalDigitalSignature !== false && presidentProfile?.isActive
        ? presidentProfile.imageDataUrl
        : null;

    return (
      <div className="doc-standard-body space-y-4 text-black bg-white text-[11pt]">
        <div className="flex items-center justify-between border-b border-gray-400 pb-1.5 text-[10pt] text-black">
          <div>
            <span className="font-bold">Ref. No.: </span>
            <span>{doc.referenceNo || "—"}</span>
          </div>
          <div>
            <span className="font-bold">Date: </span>
            <span>{formatOfficialDate(doc.date)}</span>
          </div>
        </div>

        <div className="border-b border-black pb-1.5 text-[12pt] text-black leading-snug" dir="auto">
          <span className="font-bold uppercase tracking-wide text-black mr-1.5">Subject:</span>
          <span className="font-bold text-black">
            {doc.subject || "Resignation from Organizational Position / Membership"}
          </span>
        </div>

        <table className="w-full border-collapse border border-gray-400 text-xs text-black">
          <tbody>
            <tr className="border-b border-gray-300">
              <td className="w-1/2 px-3 py-1.5 border-r border-gray-300">
                <span className="font-semibold">Member Name: </span>
                <span dir="auto">{doc.memberName || "—"}</span>
              </td>
              <td className="w-1/2 px-3 py-1.5">
                <span className="font-semibold">Father&apos;s Name: </span>
                <span dir="auto">{doc.fatherName || "—"}</span>
              </td>
            </tr>
            <tr className="border-b border-gray-300">
              <td className="px-3 py-1.5 border-r border-gray-300">
                <span className="font-semibold">Designation: </span>
                <span dir="auto">{doc.memberDesignation || "—"}</span>
              </td>
              <td className="px-3 py-1.5">
                <span className="font-semibold">Mobile Number: </span>
                <span dir="ltr">{doc.memberPhone || "—"}</span>
              </td>
            </tr>
            <tr>
              <td className="px-3 py-1.5 border-r border-gray-300">
                <span className="font-semibold">Effective Resignation Date: </span>
                <span>{formatOfficialDate(doc.effectiveDate)}</span>
              </td>
              <td className="px-3 py-1.5">
                <span className="font-semibold">Status: </span>
                <span>Submitted (Pending Formal Acceptance)</span>
              </td>
            </tr>
          </tbody>
        </table>

        <div
          className="rich-doc-content text-[11pt] text-black leading-[1.2] text-justify min-h-[160px]"
          dangerouslySetInnerHTML={{ __html: doc.contentHtml || "<p></p>" }}
        />

        {doc.resignationReason && (
          <p className="text-xs text-black" dir="auto">
            <strong className="font-bold">Reason for Resignation:</strong> {doc.resignationReason}
          </p>
        )}

        {doc.additionalRemarks && (
          <p className="text-xs text-black" dir="auto">
            <strong className="font-bold">Additional Remarks:</strong> {doc.additionalRemarks}
          </p>
        )}

        {(showMember || showPresident) && (
          <div
            className={`signature-block grid ${
              showMember && showPresident ? "grid-cols-2 gap-12" : "grid-cols-1 max-w-xs"
            } pt-8 text-[11pt] text-black items-start`}
          >
            {showMember && (
              <div className="space-y-1">
                <p className="font-bold uppercase tracking-wider text-[10pt] text-black border-b border-black pb-1">
                  Submitted By (Resigning Member)
                </p>
                <p className="pt-1">
                  <span className="font-semibold">Name: </span>
                  <span>{memberName}</span>
                </p>
                <p>
                  <span className="font-semibold">Designation: </span>
                  <span>{memberDesig}</span>
                </p>
                <div className="pt-2">
                  <div className="flex items-end gap-2">
                    <span className="font-semibold shrink-0 pb-0.5">Signature:</span>
                    <div className="w-60 border-b border-black pb-1 min-h-[84px] flex items-end justify-center">
                      {memberSig && (
                        <SignatureImage
                          src={memberSig}
                          alt={`${memberName} Signature`}
                          maxHeightPx={64}
                          maxWidthPx={200}
                          scale={memberProfile?.scale}
                          align="center"
                        />
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {showPresident && (
              <div className="space-y-1">
                <p className="font-bold uppercase tracking-wider text-[10pt] text-black border-b border-black pb-1">
                  Acknowledged / Reviewed By
                </p>
                <p className="pt-1">
                  <span className="font-semibold">Name: </span>
                  <span>{presidentName}</span>
                </p>
                <p>
                  <span className="font-semibold">Designation: </span>
                  <span>{presidentDesig}</span>
                </p>
                <div className="pt-2">
                  <div className="flex items-end gap-2">
                    <span className="font-semibold shrink-0 pb-0.5">Signature:</span>
                    <div className="w-60 border-b border-black pb-1 min-h-[84px] flex items-end justify-center">
                      {presidentSig && (
                        <SignatureImage
                          src={presidentSig}
                          alt={`${presidentName} Signature`}
                          maxHeightPx={64}
                          maxWidthPx={200}
                          scale={presidentProfile?.scale}
                          align="center"
                        />
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // 5. WELCOME LETTER – NEW MEMBER
  if (doc.templateId === "welcome_letter") {
    const presidentProfile = findSignatoryByIdOrName(
      signatureProfiles,
      doc.presidentSignatoryId,
      doc.presidentName || "Komail Ali Khan"
    );
    const presidentName = presidentProfile?.fullName || doc.presidentName || "Komail Ali Khan";
    const presidentDesig = presidentProfile?.designation || "President";
    const showPresident = doc.includePresidentApprovalSignature !== false;
    const presidentSig =
      embedSigs && doc.usePresidentApprovalDigitalSignature !== false && presidentProfile?.isActive
        ? presidentProfile.imageDataUrl
        : null;

    return (
      <div className="doc-standard-body space-y-4 text-black bg-white text-[11pt]">
        <div className="flex items-center justify-between border-b border-gray-400 pb-1.5 text-[10pt] text-black">
          <div>
            <span className="font-bold">Ref. No.: </span>
            <span>{doc.referenceNo || "—"}</span>
          </div>
          <div>
            <span className="font-bold">Date: </span>
            <span>{formatOfficialDate(doc.date)}</span>
          </div>
        </div>

        <div className="border-b border-black pb-1.5 text-[12pt] text-black leading-snug" dir="auto">
          <span className="font-bold uppercase tracking-wide text-black mr-1.5">Subject:</span>
          <span className="font-bold text-black">
            {doc.subject || "Welcome to Dast-e-Umeed Welfare Association"}
          </span>
        </div>

        <table className="w-full border-collapse border border-gray-400 text-xs text-black">
          <tbody>
            <tr className="border-b border-gray-300">
              <td className="w-1/2 px-3 py-1.5 border-r border-gray-300">
                <span className="font-semibold">Member Name: </span>
                <span dir="auto">{doc.memberName || "—"}</span>
              </td>
              <td className="w-1/2 px-3 py-1.5">
                <span className="font-semibold">Father&apos;s Name: </span>
                <span dir="auto">{doc.fatherName || "—"}</span>
              </td>
            </tr>
            <tr className="border-b border-gray-300">
              <td className="px-3 py-1.5 border-r border-gray-300">
                <span className="font-semibold">Designation / Category: </span>
                <span dir="auto">{doc.memberDesignation || "—"}</span>
              </td>
              <td className="px-3 py-1.5">
                <span className="font-semibold">Mobile Number: </span>
                <span dir="ltr">{doc.memberPhone || "—"}</span>
              </td>
            </tr>
            <tr>
              <td className="px-3 py-1.5 border-r border-gray-300">
                <span className="font-semibold">Membership ID: </span>
                <span>{doc.membershipId || "—"}</span>
              </td>
              <td className="px-3 py-1.5">
                <span className="font-semibold">Joining Date: </span>
                <span>{formatOfficialDate(doc.joiningDate)}</span>
              </td>
            </tr>
          </tbody>
        </table>

        <div
          className="rich-doc-content text-[11pt] text-black leading-[1.2] text-justify min-h-[180px]"
          dangerouslySetInnerHTML={{ __html: doc.contentHtml || "<p></p>" }}
        />

        {doc.additionalRemarks && (
          <p className="text-xs text-black" dir="auto">
            <strong className="font-bold">Remarks:</strong> {doc.additionalRemarks}
          </p>
        )}

        {showPresident && (
          <div className="signature-block grid grid-cols-1 max-w-xs pt-8 text-[11pt] text-black items-start">
            <div className="space-y-1">
              <p className="font-bold uppercase tracking-wider text-[10pt] text-black border-b border-black pb-1">
                President
              </p>
              <p className="pt-1">
                <span className="font-semibold">Name: </span>
                <span>{presidentName}</span>
              </p>
              <p>
                <span className="font-semibold">Designation: </span>
                <span>{presidentDesig}</span>
              </p>
              <div className="pt-2">
                <div className="flex items-end gap-2">
                  <span className="font-semibold shrink-0 pb-0.5">Signature:</span>
                  <div className="w-60 border-b border-black pb-1 min-h-[84px] flex items-end justify-center">
                    {presidentSig && (
                      <SignatureImage
                        src={presidentSig}
                        alt={`${presidentName} Signature`}
                        maxHeightPx={64}
                        maxWidthPx={200}
                        scale={presidentProfile?.scale}
                        align="center"
                      />
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // 3. OFFICIAL NOTES (Multi-Page A4, Per-Signatory Independent Controls & Corrected Positioning)
  const showPrepared = doc.includePreparedBy !== false;
  const showApproved = doc.includeApprovedBy !== false;
  const formattedDate = formatOfficialDate(doc.date);

  const usePreparedSig = embedSigs && doc.usePreparedByDigitalSignature !== false;
  const useApprovedSig = embedSigs && doc.useApprovedByDigitalSignature !== false;

  const preparedProfile = findSignatoryByIdOrName(
    signatureProfiles,
    doc.preparedBySignatoryId,
    doc.preparedBy || "Danyal Siraj"
  );
  const approvedProfile = findSignatoryByIdOrName(
    signatureProfiles,
    doc.approvedBySignatoryId,
    doc.approvedBy || "Komail Ali Khan"
  );

  const preparedName = preparedProfile?.fullName || doc.preparedBy || "Danyal Siraj";
  const preparedDesig = preparedProfile?.designation || doc.designation || "Information Secretary";
  const approvedName = approvedProfile?.fullName || doc.approvedBy || "Komail Ali Khan";
  const approvedDesig = approvedProfile?.designation || "President";

  const preparedSig =
    usePreparedSig && preparedProfile?.isActive ? preparedProfile.imageDataUrl : null;
  const approvedSig =
    useApprovedSig && approvedProfile?.isActive ? approvedProfile.imageDataUrl : null;

  const officialExtraSignatories = (doc.extraSignatoryIds || [])
    .map((id) => signatureProfiles.find((p) => p.id === id))
    .filter((p): p is SignatureProfile => Boolean(p));

  const totalOfficialSigs =
    (showPrepared ? 1 : 0) + (showApproved ? 1 : 0) + officialExtraSignatories.length;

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
      <div className="border-b border-black pb-1.5 text-[12pt] text-black leading-snug" dir="auto">
        <span className="font-bold uppercase tracking-wide text-black mr-1.5">
          Subject:
        </span>
        <span className={`font-bold text-black ${hasUrdu(doc.subject || "") ? "urdu-text text-[14pt]" : ""}`}>
          {doc.subject || doc.title || "—"}
        </span>
      </div>

      {/* C. Main Official Content */}
      <div
        className="rich-doc-content text-[11pt] text-black leading-[1.15] text-justify min-h-[200px]"
        dangerouslySetInnerHTML={{ __html: doc.contentHtml || "<p></p>" }}
      />

      {/* D. Signature / Approval Section (Balanced 2-Column, Signature Directly Above Its Line) */}
      {totalOfficialSigs > 0 && (
        <div
          className={`signature-block grid ${totalOfficialSigs > 1 ? "grid-cols-2 gap-x-12 gap-y-8" : "grid-cols-1 max-w-xs"} pt-8 text-[11pt] text-black items-start`}
        >
          {showPrepared && (
            <div className="space-y-1">
              <p className="font-bold uppercase tracking-wider text-[10pt] text-black border-b border-black pb-1">
                Prepared By
              </p>
              <p className="pt-1">
                <span className="font-semibold">Name: </span>
                <span>{preparedName}</span>
              </p>
              <p>
                <span className="font-semibold">Designation: </span>
                <span>{preparedDesig}</span>
              </p>
              <div className="pt-2">
                <div className="flex items-end gap-2">
                  <span className="font-semibold shrink-0 pb-0.5">Signature:</span>
                  <div className="w-60 border-b border-black pb-1 min-h-[84px] flex items-end justify-center">
                    {preparedSig && (
                      <SignatureImage
                        src={preparedSig}
                        alt={`${preparedName} Signature`}
                        maxHeightPx={60}
                        maxWidthPx={180}
                        scale={preparedProfile?.scale}
                        align="center"
                      />
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {showApproved && (
            <div className="space-y-1">
              <p className="font-bold uppercase tracking-wider text-[10pt] text-black border-b border-black pb-1">
                Approved By
              </p>
              <p className="pt-1">
                <span className="font-semibold">Name: </span>
                <span>{approvedName}</span>
              </p>
              <p>
                <span className="font-semibold">Designation: </span>
                <span>{approvedDesig}</span>
              </p>
              <div className="pt-2">
                <div className="flex items-end gap-2">
                  <span className="font-semibold shrink-0 pb-0.5">Signature:</span>
                  <div className="w-60 border-b border-black pb-1 min-h-[84px] flex items-end justify-center">
                    {approvedSig && (
                      <SignatureImage
                        src={approvedSig}
                        alt={`${approvedName} Signature`}
                        maxHeightPx={60}
                        maxWidthPx={180}
                        scale={approvedProfile?.scale}
                        align="center"
                      />
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
          {officialExtraSignatories.map((extra) => {
            const useExtraSig = embedSigs && doc.extraSignatoryDigitalMap?.[extra.id] !== false;
            const extraSigImg = useExtraSig && extra.isActive ? extra.imageDataUrl : null;
            return (
              <div key={extra.id} className="space-y-1 border-t border-black pt-2">
                <p className="pt-1">
                  <span className="font-semibold">Name: </span>
                  <span>{extra.fullName}</span>
                </p>
                {extra.designation && (
                  <p>
                    <span className="font-semibold">Designation: </span>
                    <span>{extra.designation}</span>
                  </p>
                )}
                <div className="pt-2">
                  <div className="flex items-end gap-2">
                    <span className="font-semibold shrink-0 pb-0.5">Signature:</span>
                    <div className="w-60 border-b border-black pb-1 min-h-[84px] flex items-end justify-center">
                      {extraSigImg && (
                        <SignatureImage
                          src={extraSigImg}
                          alt={`${extra.fullName} Signature`}
                          maxHeightPx={64}
                          maxWidthPx={200}
                          scale={extra.scale}
                          align="center"
                        />
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};










