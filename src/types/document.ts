export type TemplateId =
  | "meeting_minutes"
  | "official_notes"
  | "ration_slip"
  | "resignation_letter"
  | "welcome_letter";

export interface DeliveryPerson {
  id: string;
  name: string;
  fatherName: string;
  mobile: string;
}

export interface DocumentInput {
  templateId: TemplateId;
  title: string;
  date: string;
  referenceNo?: string;
  rawText: string;
  contentHtml: string;
  // Minutes of Meeting
  meetingTime?: string;
  meetingLocation?: string;
  selectedParticipants?: string[];
  customParticipants?: string;
  agendaItems?: string[];
  decisions?: string;
  actionItems?: string;
  nextMeeting?: string;
  presidentName?: string;
  secretaryName?: string;
  includePresidentSignature?: boolean;
  includeSecretarySignature?: boolean;
  // Official Notes
  subject?: string;
  preparedBy?: string;
  designation?: string;
  approvedBy?: string;
  salutation?: string;
  closing?: string;
  includePreparedBy?: boolean;
  includeApprovedBy?: boolean;
  preparedBySignatoryId?: string;
  approvedBySignatoryId?: string;
  includeDigitalSignatures?: boolean;
  extraSignatoryIds?: string[];
  usePresidentDigitalSignature?: boolean;
  useSecretaryDigitalSignature?: boolean;
  usePreparedByDigitalSignature?: boolean;
  useApprovedByDigitalSignature?: boolean;
  extraSignatoryDigitalMap?: Record<string, boolean>;
  // Ration Receiving Slip
  recipientName?: string;
  recipientPhone?: string;
  recipientAddress?: string;
  rationDetails?: string;
  representativeName?: string;
  selectedDeliveryPersons?: DeliveryPerson[];
  // Resignation Letter & Welcome Letter (shared member metadata fields)
  memberName?: string;
  fatherName?: string;
  memberDesignation?: string;
  memberPhone?: string;
  effectiveDate?: string;
  resignationReason?: string;
  membershipId?: string;
  joiningDate?: string;
  additionalRemarks?: string;
  presidentSignatoryId?: string;
  memberSignatoryId?: string;
  includeMemberSignature?: boolean;
  includePresidentApprovalSignature?: boolean;
  useMemberDigitalSignature?: boolean;
  usePresidentApprovalDigitalSignature?: boolean;
}

export interface ParsedBlock {
  kind: "heading" | "paragraph" | "bullet";
  text: string;
  isUrdu: boolean;
}
