import type { SignatureProfile, SignatureAuditEntry } from "../types/signature";

const STORAGE_KEY = "dasteumeed_digital_signatures_v1";
const AUDIT_KEY = "dasteumeed_signature_audit_v1";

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
      "Browser storage limit reached. Please remove unused signatures or use a slightly smaller image. / براؤزر کی اسٹوریج حد پوری ہو گئی ہے۔"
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

/**
 * Converts any uploaded image (JPG, JPEG, PNG, WEBP) to a normalized PNG
 * and removes outer/light white background automatically.
 */
export async function readAndPrepareSignatureImage(
  file: File
): Promise<{ dataUrl: string; width: number; height: number }> {
  if (!file.type.startsWith("image/") && !/\.(png|jpe?g|webp|heic|heif)$/i.test(file.name)) {
    throw new Error(
      "Please select a valid image file. / براہ کرم درست تصویر منتخب کریں۔"
    );
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () =>
      reject(new Error("Failed to read image file. / تصویر پڑھنے میں مسئلہ آیا۔"));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () =>
      reject(new Error("Unsupported or corrupted image file. / یہ تصویر خراب یا ناقابلِ استعمال ہے۔"));
    el.src = rawDataUrl;
  });

  // Cap very large phone camera photos so localStorage stays reliable while preserving ink clarity
  const maxSide = 1200;
  let w = img.naturalWidth || 600;
  let h = img.naturalHeight || 300;
  if (Math.max(w, h) > maxSide) {
    const ratio = maxSide / Math.max(w, h);
    w = Math.max(1, Math.round(w * ratio));
    h = Math.max(1, Math.round(h * ratio));
  }

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return { dataUrl: rawDataUrl, width: w, height: h };
  }

  ctx.drawImage(img, 0, 0, w, h);
  const imageData = ctx.getImageData(0, 0, w, h);
  const px = imageData.data;

  // Flood-fill from borders to remove white/off-white background without erasing enclosed ink loops
  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const isBgCandidate = (idx: number) => {
    const p = idx * 4;
    if (px[p + 3] < 20) return true;
    const r = px[p];
    const g = px[p + 1];
    const b = px[p + 2];
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const brightness = (r + g + b) / 3;
    return brightness >= 210 && maxC - minC <= 32;
  };

  const enqueue = (idx: number) => {
    if (visited[idx]) return;
    if (!isBgCandidate(idx)) return;
    visited[idx] = 1;
    queue[tail++] = idx;
  };

  for (let x = 0; x < w; x++) {
    enqueue(x);
    enqueue((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    enqueue(y * w);
    enqueue(y * w + (w - 1));
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % w;
    const y = (idx - x) / w;

    if (x > 0) enqueue(idx - 1);
    if (x < w - 1) enqueue(idx + 1);
    if (y > 0) enqueue(idx - w);
    if (y < h - 1) enqueue(idx + w);
  }

  // Erase exterior background & soften near-white edge halo
  for (let i = 0; i < w * h; i++) {
    if (visited[i]) {
      px[i * 4 + 3] = 0;
    } else {
      const p = i * 4;
      const r = px[p];
      const g = px[p + 1];
      const b = px[p + 2];
      const brightness = (r + g + b) / 3;
      const saturation = Math.max(r, g, b) - Math.min(r, g, b);
      if (brightness > 238 && saturation < 18) {
        px[p + 3] = Math.min(px[p + 3], 35);
      }
    }
  }

  ctx.putImageData(imageData, 0, 0);

  // Trim extra transparent padding automatically
  let minX = w, minY = h, maxX = -1, maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (px[(y * w + x) * 4 + 3] > 24) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX >= minX && maxY >= minY) {
    const pad = 8;
    const sx = Math.max(0, minX - pad);
    const sy = Math.max(0, minY - pad);
    const sw = Math.min(w - sx, maxX - minX + 1 + pad * 2);
    const sh = Math.min(h - sy, maxY - minY + 1 + pad * 2);

    const out = document.createElement("canvas");
    out.width = sw;
    out.height = sh;
    const outCtx = out.getContext("2d");
    if (outCtx) {
      outCtx.drawImage(canvas, sx, sy, sw, sh, 0, 0, sw, sh);
      return { dataUrl: out.toDataURL("image/png"), width: sw, height: sh };
    }
  }

  return { dataUrl: canvas.toDataURL("image/png"), width: w, height: h };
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

  let minX = w, minY = h, maxX = -1, maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 12) {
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
  return { dataUrl: out.toDataURL("image/png"), width: sw, height: sh };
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
