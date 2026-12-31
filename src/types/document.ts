export type TemplateId = "meeting_minutes" | "official_notes" | "ration_slip";

export interface DocumentInput {
  templateId: TemplateId;
  title: string;
  date: string;
  referenceNo?: string;
  rawText: string;
  // Meeting Minutes
  meetingTime?: string;
  meetingLocation?: string;
  participants?: string;
  agenda?: string;
  decisions?: string;
  actionItems?: string;
  nextMeeting?: string;
  presidentName?: string;
  secretaryName?: string;
  // Official Notes
  subject?: string;
  instructions?: string;
  authorizedName?: string;
  designation?: string;
  // Ration Receiving Slip (Urdu)
  recipientName?: string;
  recipientPhone?: string;
  recipientAddress?: string;
  rationDetails?: string;
  representativeName?: string;
}

export interface ParsedBlock {
  kind: "heading" | "paragraph" | "bullet";
  text: string;
  isUrdu: boolean;
}
