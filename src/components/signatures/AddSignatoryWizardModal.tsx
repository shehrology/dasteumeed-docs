import React, { useState, useEffect } from "react";
import {
  X,
  Upload,
  ExternalLink,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Crop,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  Trash2,
} from "lucide-react";
import type { SignatureProfile } from "../../types/signature";
import {
  readAndValidatePngFile,
  autoTrimTransparentPng,
} from "../../utils/signatureStorage";

interface AddSignatoryWizardModalProps {
  isOpen: boolean;
  editingProfile: SignatureProfile | null;
  existingProfiles: SignatureProfile[];
  onClose: () => void;
  onSave: (payload: {
    id?: string;
    fullName: string;
    designation: string;
    notes: string;
    isActive: boolean;
    imageDataUrl: string | null;
    imageWidth?: number;
    imageHeight?: number;
  }) => void;
}

const CHECKERBOARD_STYLE: React.CSSProperties = {
  backgroundColor: "#ffffff",
  backgroundImage:
    "linear-gradient(45deg, #e5e7eb 25%, transparent 25%), linear-gradient(-45deg, #e5e7eb 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e5e7eb 75%), linear-gradient(-45deg, transparent 75%, #e5e7eb 75%)",
  backgroundSize: "14px 14px",
  backgroundPosition: "0 0, 0 7px, 7px -7px, -7px 0px",
};

export const AddSignatoryWizardModal: React.FC<AddSignatoryWizardModalProps> = ({
  isOpen,
  editingProfile,
  existingProfiles,
  onClose,
  onSave,
}) => {
  const [showGuide, setShowGuide] = useState(true);
  const [fullName, setFullName] = useState("");
  const [designation, setDesignation] = useState("");
  const [notes, setNotes] = useState("");
  const [isActive, setIsActive] = useState(true);

  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [originalDims, setOriginalDims] = useState<{ width?: number; height?: number }>({});
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imgDims, setImgDims] = useState<{ width?: number; height?: number }>({});
  const [zoom, setZoom] = useState(1);
  const [isDragging, setIsDragging] = useState(false);
  const [isTrimming, setIsTrimming] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (editingProfile) {
      setShowGuide(false);
      setFullName(editingProfile.fullName);
      setDesignation(editingProfile.designation);
      setNotes(editingProfile.notes || "");
      setIsActive(editingProfile.isActive);
      setOriginalUrl(editingProfile.imageDataUrl);
      setOriginalDims({ width: editingProfile.imageWidth, height: editingProfile.imageHeight });
      setPreviewUrl(editingProfile.imageDataUrl);
      setImgDims({ width: editingProfile.imageWidth, height: editingProfile.imageHeight });
    } else {
      setShowGuide(true);
      setFullName("");
      setDesignation("");
      setNotes("");
      setIsActive(true);
      setOriginalUrl(null);
      setOriginalDims({});
      setPreviewUrl(null);
      setImgDims({});
    }
    setZoom(1);
    setErrorMsg(null);
    setDuplicateWarning(null);
  }, [isOpen, editingProfile]);

  if (!isOpen) return null;

  const processFile = async (file: File) => {
    try {
      setErrorMsg(null);
      const res = await readAndValidatePngFile(file);
      setOriginalUrl(res.dataUrl);
      setOriginalDims({ width: res.width, height: res.height });
      setPreviewUrl(res.dataUrl);
      setImgDims({ width: res.width, height: res.height });
      setZoom(1);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Invalid PNG file. / یہ PNG فائل درست نہیں ہے۔"
      );
    }
  };

  const handleFileInput = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processFile(file);
    e.target.value = "";
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) await processFile(file);
  };

  const handleAutoTrim = async () => {
    if (!previewUrl) return;
    try {
      setIsTrimming(true);
      setErrorMsg(null);
      const trimmed = await autoTrimTransparentPng(previewUrl);
      setPreviewUrl(trimmed.dataUrl);
      setImgDims({ width: trimmed.width, height: trimmed.height });
    } catch {
      setErrorMsg("Could not trim PNG borders. / تصویر کو Crop کرنے میں مسئلہ آیا۔");
    } finally {
      setIsTrimming(false);
    }
  };

  const handleResetPreview = () => {
    setZoom(1);
    if (originalUrl) {
      setPreviewUrl(originalUrl);
      setImgDims(originalDims);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = fullName.trim();
    const cleanDesignation = designation.trim();

    if (!cleanName) {
      setErrorMsg("Full Name is required. / پورا نام درج کرنا ضروری ہے۔");
      return;
    }

    const duplicate = existingProfiles.find(
      (p) =>
        p.id !== editingProfile?.id &&
        p.fullName.trim().toLowerCase() === cleanName.toLowerCase()
    );

    if (duplicate && !duplicateWarning) {
      setDuplicateWarning(
        `A signatory named "${duplicate.fullName}" (${duplicate.designation || "No designation"}) already exists. Click "Save Signatory" again if you still want to save a separate record. / "${duplicate.fullName}" پہلے سے موجود ہے۔ اگر پھر بھی محفوظ کرنا چاہتے ہیں تو دوبارہ Save پر کلک کریں۔`
      );
      return;
    }

    try {
      setErrorMsg(null);
      onSave({
        id: editingProfile?.id,
        fullName: cleanName,
        designation: cleanDesignation,
        notes: notes.trim(),
        isActive,
        imageDataUrl: previewUrl,
        imageWidth: imgDims.width,
        imageHeight: imgDims.height,
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Failed to save signatory. / دستخط کنندہ محفوظ کرنے میں مسئلہ آیا۔"
      );
    }
  };

  return (
    <div className="fixed inset-0 z-[60] bg-black/60 flex items-center justify-center p-2 sm:p-4">
      <div className="bg-white rounded-lg shadow-2xl w-full max-w-2xl max-h-[92dvh] flex flex-col overflow-hidden border border-gray-300">
        {/* Sticky Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3 bg-[#065F46] text-white shrink-0">
          <div className="min-w-0">
            <h2 className="text-sm font-bold leading-snug">
              {editingProfile ? "Edit Signatory" : "Add New Signatory"}{" "}
              <span className="font-normal text-emerald-100 mx-1">/</span>
              <span className="urdu-text text-[17px] font-bold text-white leading-normal" dir="rtl">
                {editingProfile ? "دستخط کنندہ میں ترمیم کریں" : "نیا دستخط کنندہ شامل کریں"}
              </span>
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded hover:bg-emerald-800 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <form id="signatory-wizard-form" onSubmit={handleSubmit} className="overflow-y-auto flex-1 p-4 sm:p-5 space-y-4">
          {/* Collapsible 6-Step Bilingual Guide */}
          <div className="border border-gray-200 rounded-md overflow-hidden bg-white">
            <button
              type="button"
              onClick={() => setShowGuide((s) => !s)}
              className="w-full px-3.5 py-2.5 bg-gray-50 border-b border-gray-200 flex items-center justify-between text-left cursor-pointer"
            >
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-bold text-[#065F46]">
                  How to Prepare &amp; Upload Your Signature (6 Easy Steps)
                </span>
                <span className="text-gray-400">/</span>
                <span className="urdu-text text-[16px] font-bold text-[#065F46] leading-relaxed" dir="rtl">
                  دستخط تیار اور اپ لوڈ کرنے کا آسان طریقہ
                </span>
              </div>
              {showGuide ? (
                <ChevronUp className="w-4 h-4 text-gray-600 shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 text-gray-600 shrink-0" />
              )}
            </button>

            {showGuide && (
              <div className="p-3.5 space-y-3 text-xs text-gray-800 divide-y divide-gray-100">
                {/* Step 1 */}
                <div className="space-y-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="font-bold text-[#065F46]">Step 1 – Create Your Signature</p>
                    <p className="urdu-text text-[16px] font-bold text-[#065F46] leading-relaxed" dir="rtl">اپنے دستخط تیار کریں</p>
                  </div>
                  <p>Take a clean white sheet of paper and write your signature using a <strong>blue ballpoint pen</strong>.</p>
                  <p className="urdu-text text-[16px] text-gray-800 leading-loose" dir="rtl">
                    ایک صاف سفید کاغذ لیں اور نیلے بال پوائنٹ پین سے واضح دستخط کریں۔ اردگرد خالی جگہ رکھیں اور سایہ یا اضافی نشانات سے بچیں۔
                  </p>
                  <ul className="list-disc pl-5 text-[11px] text-gray-600 space-y-0.5">
                    <li>Use a plain white background and write clearly in blue ink.</li>
                    <li>Keep sufficient space around the signature; avoid shadows and unnecessary marks.</li>
                  </ul>
                </div>

                {/* Step 2 */}
                <div className="pt-2.5 space-y-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="font-bold text-[#065F46]">Step 2 – Take a Picture</p>
                    <p className="urdu-text text-[16px] font-bold text-[#065F46] leading-relaxed" dir="rtl">دستخط کی تصویر بنائیں</p>
                  </div>
                  <p>Take a clear photograph of your signature using your mobile phone or camera. Make sure it is sharp and not blurry.</p>
                  <p className="urdu-text text-[16px] text-gray-800 leading-loose" dir="rtl">
                    اپنے موبائل فون یا کیمرے سے دستخط کی صاف تصویر بنائیں۔ تصویر دھندلی نہ ہو۔
                  </p>
                </div>

                {/* Step 3 */}
                <div className="pt-2.5 space-y-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="font-bold text-[#065F46]">Step 3 – Crop and Adjust</p>
                    <p className="urdu-text text-[16px] font-bold text-[#065F46] leading-relaxed" dir="rtl">تصویر کو Crop اور Zoom کریں</p>
                  </div>
                  <p>Crop the photo tightly around your signature and adjust zoom so it is clearly visible without cutting off any part.</p>
                  <p className="urdu-text text-[16px] text-gray-800 leading-loose" dir="rtl">
                    تصویر کو صرف دستخط کے اردگرد Crop کریں تاکہ دستخط واضح نظر آئیں اور کوئی حصہ نہ کٹے۔
                  </p>
                </div>

                {/* Step 4 */}
                <div className="pt-2.5 space-y-1.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="font-bold text-[#065F46]">Step 4 – Convert Image to PNG</p>
                    <p className="urdu-text text-[16px] font-bold text-[#065F46] leading-relaxed" dir="rtl">تصویر کو PNG میں تبدیل کریں</p>
                  </div>
                  <p>Open the website below, upload your photo, convert it to PNG format, and download it:</p>
                  <p className="urdu-text text-[16px] text-gray-800 leading-loose" dir="rtl">
                    نیچے دی گئی ویب سائٹ کھولیں، اپنی تصویر اپ لوڈ کریں، PNG میں تبدیل کریں اور ڈاؤن لوڈ کر لیں:
                  </p>
                  <a
                    href="https://www.iloveimg.com/jpg-to-image/jpg-to-png"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-[#065F46] text-[#065F46] hover:bg-emerald-50 font-semibold text-[11px]"
                  >
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    Open JPG to PNG Converter (iloveimg.com)
                  </a>
                </div>

                {/* Step 5 */}
                <div className="pt-2.5 space-y-1.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="font-bold text-[#065F46]">Step 5 – Remove Background</p>
                    <p className="urdu-text text-[16px] font-bold text-[#065F46] leading-relaxed" dir="rtl">تصویر کا سفید بیک گراؤنڈ ختم کریں</p>
                  </div>
                  <p>Upload the converted PNG on the website below to remove the white background and download the transparent PNG:</p>
                  <p className="urdu-text text-[16px] text-gray-800 leading-loose" dir="rtl">
                    PNG تصویر کو نیچے دی گئی ویب سائٹ پر اپ لوڈ کر کے سفید بیک گراؤنڈ ختم کریں اور شفاف (Transparent) PNG ڈاؤن لوڈ کریں:
                  </p>
                  <a
                    href="https://www.iloveimg.com/remove-background"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-[#065F46] text-[#065F46] hover:bg-emerald-50 font-semibold text-[11px]"
                  >
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    Open Background Remover (iloveimg.com)
                  </a>
                  <p className="text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded px-2.5 py-1.5">
                    Important: The final signature image must have a transparent background, not a white background.
                  </p>
                </div>

                {/* Step 6 */}
                <div className="pt-2.5 space-y-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="font-bold text-[#065F46]">Step 6 – Upload Your Signature</p>
                    <p className="urdu-text text-[16px] font-bold text-[#065F46] leading-relaxed" dir="rtl">اپنے دستخط Upload کریں</p>
                  </div>
                  <p>Click the <strong>Upload PNG</strong> button below and select your prepared transparent PNG (max 2 MB).</p>
                  <p className="urdu-text text-[16px] text-gray-800 leading-loose" dir="rtl">
                    نیچے دیے گئے Upload PNG بٹن پر کلک کریں اور اپنی تیار کردہ شفاف PNG تصویر منتخب کریں (زیادہ سے زیادہ 2 MB)۔
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Error & Duplicate Warnings */}
          {errorMsg && (
            <div className="text-xs text-red-800 bg-red-50 border border-red-200 rounded px-3 py-2 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-red-600 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {duplicateWarning && (
            <div className="text-xs text-amber-900 bg-amber-50 border border-amber-300 rounded px-3 py-2 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-700 mt-0.5" />
              <span>{duplicateWarning}</span>
            </div>
          )}

          {/* Signatory Information Form */}
          <div className="border border-gray-200 rounded-md p-3.5 sm:p-4 bg-white space-y-3.5">
            <h3 className="text-xs font-bold text-[#065F46] border-b border-gray-200 pb-1.5">
              Signatory Information / دستخط کنندہ کی معلومات
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="flex items-baseline justify-between text-xs font-semibold text-gray-800 mb-1">
                  <span>Full Name <span className="text-red-600">*</span></span>
                  <span className="urdu-text text-[14px] font-bold text-gray-700" dir="rtl">پورا نام</span>
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    setDuplicateWarning(null);
                  }}
                  placeholder="e.g., Danyal Siraj"
                  className="w-full border border-gray-300 rounded px-3 py-2 text-xs bg-white text-black"
                  required
                />
              </div>

              <div>
                <label className="flex items-baseline justify-between text-xs font-semibold text-gray-800 mb-1">
                  <span>Designation</span>
                  <span className="urdu-text text-[14px] font-bold text-gray-700" dir="rtl">عہدہ</span>
                </label>
                <input
                  type="text"
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  placeholder="e.g., Information Secretary"
                  className="w-full border border-gray-300 rounded px-3 py-2 text-xs bg-white text-black"
                />
              </div>
            </div>

            <div>
              <label className="flex items-baseline justify-between text-xs font-semibold text-gray-800 mb-1">
                <span>Optional Notes</span>
                <span className="urdu-text text-[14px] font-bold text-gray-700" dir="rtl">اضافی نوٹ (اختیاری)</span>
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional role or authorization note"
                className="w-full border border-gray-300 rounded px-3 py-2 text-xs bg-white text-black"
              />
            </div>

            {/* Signature Upload & Interactive Transparent Preview */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-baseline justify-between gap-1">
                <label className="text-xs font-semibold text-gray-800">
                  Signature Image <span className="text-gray-400 font-normal">/</span>{" "}
                  <span className="urdu-text text-[14px] font-bold text-gray-700" dir="rtl">دستخط کی تصویر</span>
                </label>
                <span className="text-[11px] text-gray-500">Transparent PNG, maximum 2 MB</span>
              </div>

              {/* Drag & Drop / Upload Area */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={`border-2 border-dashed rounded-md p-3.5 text-center transition ${
                  isDragging
                    ? "border-[#065F46] bg-emerald-50"
                    : "border-gray-300 bg-gray-50/70"
                }`}
              >
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-[#065F46] hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    {previewUrl ? "Replace Image (PNG)" : "Upload PNG"}
                    <input
                      type="file"
                      accept="image/png,.png"
                      onChange={handleFileInput}
                      className="hidden"
                    />
                  </label>
                  {previewUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setOriginalUrl(null);
                        setOriginalDims({});
                        setPreviewUrl(null);
                        setImgDims({});
                        setZoom(1);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded border border-red-300 bg-white text-red-700 hover:bg-red-50 text-xs font-semibold cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Remove Image
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-gray-500 mt-1.5">
                  Drag &amp; drop a transparent PNG here, or tap Upload PNG (supports iPhone Files &amp; Android).
                </p>
              </div>

              {/* Transparent Checkerboard Preview & Controls */}
              <div className="border border-gray-300 rounded-md overflow-hidden">
                <div className="px-3 py-1.5 bg-gray-50 border-b border-gray-200 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-gray-700">
                    Transparent Background Preview
                    {imgDims.width && imgDims.height ? ` (${imgDims.width} × ${imgDims.height}px)` : ""}
                  </span>
                  {previewUrl && (
                    <div className="flex flex-wrap items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setZoom((z) => Math.min(2, Number((z + 0.2).toFixed(1))))}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded border bg-white text-[11px] text-gray-700 hover:bg-gray-100 cursor-pointer"
                        title="Zoom In"
                      >
                        <ZoomIn className="w-3 h-3" /> Zoom In
                      </button>
                      <button
                        type="button"
                        onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.2).toFixed(1))))}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded border bg-white text-[11px] text-gray-700 hover:bg-gray-100 cursor-pointer"
                        title="Zoom Out"
                      >
                        <ZoomOut className="w-3 h-3" /> Zoom Out
                      </button>
                      <button
                        type="button"
                        onClick={handleAutoTrim}
                        disabled={isTrimming}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#065F46]/40 bg-white text-[11px] text-[#065F46] hover:bg-emerald-50 cursor-pointer disabled:opacity-50"
                        title="Crop excess transparent space around signature"
                      >
                        <Crop className="w-3 h-3" /> {isTrimming ? "Cropping..." : "Auto-Crop"}
                      </button>
                      <button
                        type="button"
                        onClick={handleResetPreview}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded border bg-white text-[11px] text-gray-700 hover:bg-gray-100 cursor-pointer"
                        title="Reset Preview"
                      >
                        <RotateCcw className="w-3 h-3" /> Reset
                      </button>
                    </div>
                  )}
                </div>

                <div
                  style={CHECKERBOARD_STYLE}
                  className="min-h-[110px] p-4 flex items-center justify-center overflow-hidden"
                >
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      alt="Uploaded Signature Preview"
                      style={{
                        transform: `scale(${zoom})`,
                        transformOrigin: "center center",
                        maxHeight: "72px",
                        maxWidth: "240px",
                        objectFit: "contain",
                      }}
                      className="transition-transform duration-150"
                    />
                  ) : (
                    <span className="text-xs text-gray-500 bg-white/90 px-2.5 py-1 rounded border border-gray-200">
                      Pending Signature Upload (PNG)
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Active Status Checkbox */}
            <label className="flex items-start gap-2.5 pt-1 cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="accent-[#065F46] mt-0.5 w-4 h-4 shrink-0"
              />
              <span className="text-xs text-gray-800 leading-snug">
                <span className="font-semibold block">Active (Available for Document Embedding)</span>
                <span className="urdu-text text-[15px] text-gray-700 block leading-relaxed" dir="rtl">
                  فعال (دستاویزات میں دستخط کے لیے دستیاب)
                </span>
              </span>
            </label>
          </div>
        </form>

        {/* Sticky Footer */}
        <div className="px-4 sm:px-5 py-3 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded border border-gray-300 bg-white text-xs font-semibold text-gray-700 hover:bg-gray-100 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="signatory-wizard-form"
            className="px-4 py-2 rounded bg-[#065F46] hover:bg-emerald-800 text-white text-xs font-bold cursor-pointer"
          >
            Save Signatory
          </button>
        </div>
      </div>
    </div>
  );
};


