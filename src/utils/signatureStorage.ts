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
    throw new Error(
      "Browser storage limit reached. Please use smaller PNG files (under 500 KB) or remove unused signatures. / براؤزر کی اسٹوریج حد پوری ہو گئی ہے۔ براہ کرم چھوٹی PNG فائل استعمال کریں۔"
    );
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
    // Ignore audit quota errors
  }
}

export async function readAndValidatePngFile(
  file: File
): Promise<{ dataUrl: string; width: number; height: number }> {
  const isPng = file.type === "image/png" || file.name.toLowerCase().endsWith(".png");
  if (!isPng) {
    throw new Error(
      "Only transparent PNG (.png) images are allowed. / صرف شفاف PNG (.png) تصویر ہی اپ لوڈ کی جا سکتی ہے۔"
    );
  }
  if (file.size > MAX_PNG_BYTES) {
    throw new Error(
      "PNG file size must be 2 MB or smaller. / تصویر کا سائز زیادہ سے زیادہ 2 MB ہونا چاہیے۔"
    );
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () =>
      reject(new Error("Failed to read PNG file. / PNG فائل پڑھنے میں مسئلہ آیا۔"));
    reader.readAsDataURL(file);
  });

  const dims = await new Promise<{ width: number; height: number }>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      if (!img.naturalWidth || !img.naturalHeight) {
        reject(new Error("Invalid or unreadable PNG image. / تصویر درست نہیں ہے۔"));
        return;
      }
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
    };
    img.onerror = () =>
      reject(new Error("Invalid or corrupted PNG image. / یہ PNG تصویر خراب یا ناقابلِ استعمال ہے۔"));
    img.src = dataUrl;
  });

  return { dataUrl, ...dims };
}

/**
 * Trims empty transparent margins around a PNG signature while preserving transparency and proportions.
 */
export async function autoTrimTransparentPng(
  dataUrl: string
): Promise<{ dataUrl: string; width: number; height: number }> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error("Unable to process PNG image."));
    el.src = dataUrl;
  });

  const w = img.naturalWidth;
  const h = img.naturalHeight;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return { dataUrl, width: w, height: h };

  ctx.drawImage(img, 0, 0);
  const { data } = ctx.getImageData(0, 0, w, h);

  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const alpha = data[(y * w + x) * 4 + 3];
      if (alpha > 12) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) {
    return { dataUrl, width: w, height: h };
  }

  const pad = 6;
  const sx = Math.max(0, minX - pad);
  const sy = Math.max(0, minY - pad);
  const sw = Math.min(w - sx, maxX - minX + 1 + pad * 2);
  const sh = Math.min(h - sy, maxY - minY + 1 + pad * 2);

  const out = document.createElement("canvas");
  out.width = sw;
  out.height = sh;
  const outCtx = out.getContext("2d");
  if (!outCtx) return { dataUrl, width: w, height: h };

  outCtx.drawImage(canvas, sx, sy, sw, sh, 0, 0, sw, sh);
  return {
    dataUrl: out.toDataURL("image/png"),
    width: sw,
    height: sh,
  };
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

export function findSignatoryByIdOrName(
  profiles: SignatureProfile[],
  id?: string,
  fallbackName?: string
): SignatureProfile | undefined {
  if (id) {
    const byId = profiles.find((p) => p.id === id);
    if (byId) return byId;
  }
  if (fallbackName) {
    const target = fallbackName.trim().toLowerCase();
    return profiles.find((p) => p.fullName.trim().toLowerCase() === target);
  }
  return undefined;
}
