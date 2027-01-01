import type { SignatureProfile, SignatureAuditEntry } from "../types/signature";

const STORAGE_KEY = "dasteumeed_digital_signatures_v1";
const AUDIT_KEY = "dasteumeed_signature_audit_v1";
export const MAX_PNG_BYTES = 2 * 1024 * 1024; // 2 MB

const nowIso = () => new Date().toISOString();

const DEFAULT_PROFILES: SignatureProfile[] = [
  {
    id: "sig-danyal-siraj",
    fullName: "Danyal Siraj",
    designation: "Information Secretary",
    imageDataUrl: null,
    notes: "Official Information Secretary signatory",
    isActive: true,
    createdAt: "2027-01-01T00:00:00.000Z",
    updatedAt: "2027-01-01T00:00:00.000Z",
  },
  {
    id: "sig-komail-ali-khan",
    fullName: "Komail Ali Khan",
    designation: "President",
    imageDataUrl: null,
    notes: "Official President signatory",
    isActive: true,
    createdAt: "2027-01-01T00:00:00.000Z",
    updatedAt: "2027-01-01T00:00:00.000Z",
  },
];

export function loadSignatureProfiles(): SignatureProfile[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_PROFILES));
      return DEFAULT_PROFILES;
    }
    const parsed = JSON.parse(raw) as SignatureProfile[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return DEFAULT_PROFILES;
    }
    return parsed;
  } catch {
    return DEFAULT_PROFILES;
  }
}

export function saveSignatureProfiles(profiles: SignatureProfile[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profiles));
  } catch {
    throw new Error("Browser storage limit reached. Please use smaller PNG files (under 500 KB) or remove unused signatures.");
  }
}

export function recordSignatureAudit(
  action: SignatureAuditEntry["action"],
  signatoryId: string,
  signatoryName: string
): void {
  try {
    const raw = localStorage.getItem(AUDIT_KEY);
    const list: SignatureAuditEntry[] = raw ? JSON.parse(raw) : [];
    list.unshift({ timestamp: nowIso(), action, signatoryId, signatoryName });
    localStorage.setItem(AUDIT_KEY, JSON.stringify(list.slice(0, 100)));
  } catch {
    // Ignore storage quota errors
  }
}

export async function readAndValidatePngFile(
  file: File
): Promise<{ dataUrl: string; width: number; height: number }> {
  if (file.type !== "image/png" && !file.name.toLowerCase().endsWith(".png")) {
    throw new Error("Only PNG (.png) signature images with transparent backgrounds are allowed.");
  }
  if (file.size > MAX_PNG_BYTES) {
    throw new Error("PNG file size must be 2 MB or smaller.");
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Failed to read PNG file."));
    reader.readAsDataURL(file);
  });

  const dims = await new Promise<{ width: number; height: number }>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth || 240, height: img.naturalHeight || 80 });
    img.onerror = () => reject(new Error("Invalid PNG image file."));
    img.src = dataUrl;
  });

  return { dataUrl, ...dims };
}

export function findActiveSignatureByName(
  profiles: SignatureProfile[],
  name?: string
): SignatureProfile | undefined {
  if (!name) return undefined;
  const target = name.trim().toLowerCase();
  return profiles.find(
    (p) => p.isActive && Boolean(p.imageDataUrl) && p.fullName.trim().toLowerCase() === target
  );
}

