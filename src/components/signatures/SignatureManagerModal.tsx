import React, { useState } from "react";
import { X, Upload, Plus, Trash2, Edit2, CheckCircle2, Clock, ShieldAlert } from "lucide-react";
import type { SignatureProfile } from "../../types/signature";
import { readAndValidatePngFile, recordSignatureAudit } from "../../utils/signatureStorage";

interface SignatureManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  profiles: SignatureProfile[];
  onSaveProfiles: (next: SignatureProfile[]) => void;
}

export const SignatureManagerModal: React.FC<SignatureManagerModalProps> = ({
  isOpen,
  onClose,
  profiles,
  onSaveProfiles,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [fullName, setFullName] = useState("");
  const [designation, setDesignation] = useState("");
  const [notes, setNotes] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imgDims, setImgDims] = useState<{ width?: number; height?: number }>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const resetForm = () => {
    setEditingId(null);
    setIsAdding(false);
    setFullName("");
    setDesignation("");
    setNotes("");
    setIsActive(true);
    setPreviewUrl(null);
    setImgDims({});
    setErrorMsg(null);
  };

  const startAdd = () => {
    resetForm();
    setIsAdding(true);
  };

  const startEdit = (p: SignatureProfile) => {
    setIsAdding(false);
    setEditingId(p.id);
    setFullName(p.fullName);
    setDesignation(p.designation);
    setNotes(p.notes || "");
    setIsActive(p.isActive);
    setPreviewUrl(p.imageDataUrl);
    setImgDims({ width: p.imageWidth, height: p.imageHeight });
    setErrorMsg(null);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setErrorMsg(null);
      const res = await readAndValidatePngFile(file);
      setPreviewUrl(res.dataUrl);
      setImgDims({ width: res.width, height: res.height });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Invalid PNG file.");
    } finally {
      e.target.value = "";
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !designation.trim()) {
      setErrorMsg("Full Name and Designation are required.");
      return;
    }

    try {
      const now = new Date().toISOString();
    if (editingId) {
      const next = profiles.map((p) =>
        p.id === editingId
          ? {
              ...p,
              fullName: fullName.trim(),
              designation: designation.trim(),
              notes: notes.trim(),
              isActive,
              imageDataUrl: previewUrl,
              imageWidth: imgDims.width,
              imageHeight: imgDims.height,
              updatedAt: now,
            }
          : p
      );
      onSaveProfiles(next);
      recordSignatureAudit("updated", editingId, fullName.trim());
    } else {
      const id = `sig-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const newProfile: SignatureProfile = {
        id,
        fullName: fullName.trim(),
        designation: designation.trim(),
        notes: notes.trim(),
        isActive,
        imageDataUrl: previewUrl,
        imageWidth: imgDims.width,
        imageHeight: imgDims.height,
        createdAt: now,
        updatedAt: now,
      };
      onSaveProfiles([...profiles, newProfile]);
      recordSignatureAudit("created", id, newProfile.fullName);
    }
    resetForm();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save signature profile.");
    }
  };

  const handleToggleActive = (p: SignatureProfile) => {
    const next = profiles.map((item) =>
      item.id === p.id ? { ...item, isActive: !item.isActive, updatedAt: new Date().toISOString() } : item
    );
    onSaveProfiles(next);
    recordSignatureAudit("toggled", p.id, p.fullName);
  };

  const handleDelete = (p: SignatureProfile) => {
    const ok = window.confirm(
      `Permanently remove signatory "${p.fullName} (${p.designation})"?\n\nPreviously downloaded documents will not be affected.`
    );
    if (!ok) return;
    onSaveProfiles(profiles.filter((item) => item.id !== p.id));
    recordSignatureAudit("deleted", p.id, p.fullName);
    if (editingId === p.id) resetForm();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-3xl max-h-[90dvh] flex flex-col overflow-hidden border border-gray-200">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#065F46] text-white">
          <div>
            <h2 className="text-sm font-bold">Digital Signature Management</h2>
            <p className="text-[11px] text-emerald-100">
              Upload genuine transparent PNG signatures for authorized Dast-e-Umeed Welfare office bearers
            </p>
          </div>
          <button type="button" onClick={onClose} className="p-1 rounded hover:bg-emerald-800 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Notice */}
        <div className="px-5 py-2 bg-amber-50 border-b border-amber-200 text-[11px] text-amber-900 flex items-center gap-2">
          <ShieldAlert className="w-3.5 h-3.5 shrink-0 text-amber-700" />
          <span>
            Uploaded PNGs are visual signature images for official documents (not cryptographic certificates). Upload only with the signatory&apos;s authorization.
          </span>
        </div>

        {/* Content */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          {(isAdding || editingId) ? (
            <form onSubmit={handleSave} className="border rounded-md p-4 bg-gray-50 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-gray-800">
                  {editingId ? "Edit Signatory Profile" : "Add New Signatory"}
                </h3>
                <button type="button" onClick={resetForm} className="text-xs text-gray-500 hover:underline cursor-pointer">
                  Cancel
                </button>
              </div>

              {errorMsg && (
                <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded px-3 py-2">
                  {errorMsg}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">Full Name *</label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g., Komail Ali Khan"
                    className="w-full border rounded px-2.5 py-1.5 text-xs bg-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-gray-700 mb-1">Designation *</label>
                  <input
                    type="text"
                    value={designation}
                    onChange={(e) => setDesignation(e.target.value)}
                    placeholder="e.g., President"
                    className="w-full border rounded px-2.5 py-1.5 text-xs bg-white"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-gray-700 mb-1">Optional Notes</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional role or authorization note"
                  className="w-full border rounded px-2.5 py-1.5 text-xs bg-white"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-semibold text-gray-700">
                  Signature Image (Transparent PNG, max 2 MB)
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#065F46] text-[#065F46] bg-white hover:bg-emerald-50 text-xs font-semibold cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    {previewUrl ? "Replace PNG" : "Upload PNG"}
                    <input type="file" accept="image/png" onChange={handleFileChange} className="hidden" />
                  </label>
                  {previewUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewUrl(null);
                        setImgDims({});
                      }}
                      className="text-xs text-red-600 hover:underline cursor-pointer"
                    >
                      Remove Image
                    </button>
                  )}
                </div>

                {/* Preview Box */}
                <div className="mt-2 border border-dashed border-gray-300 rounded bg-white p-3 min-h-[76px] flex items-center justify-center">
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      alt="Signature Preview"
                      className="max-h-16 max-w-[220px] object-contain"
                    />
                  ) : (
                    <span className="text-[11px] text-gray-400">Pending Signature Upload (PNG)</span>
                  )}
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="accent-[#065F46]"
                />
                Active (available for document embedding)
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={resetForm} className="px-3 py-1.5 rounded border text-xs cursor-pointer">
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded bg-[#065F46] text-white text-xs font-semibold hover:bg-emerald-800 cursor-pointer"
                >
                  Save Signature
                </button>
              </div>
            </form>
          ) : (
            <div className="flex justify-between items-center">
              <p className="text-xs font-semibold text-gray-700">
                Registered Signatories ({profiles.length})
              </p>
              <button
                type="button"
                onClick={startAdd}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#065F46] text-white text-xs font-semibold hover:bg-emerald-800 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add New Signatory
              </button>
            </div>
          )}

          {/* Signatory List */}
          <div className="divide-y border rounded-md bg-white">
            {profiles.map((p) => (
              <div key={p.id} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5 min-w-[190px]">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-gray-900">{p.fullName}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${
                        p.isActive ? "bg-emerald-50 text-[#065F46]" : "bg-gray-100 text-gray-500"
                      }`}
                    >
                      {p.isActive ? "Active" : "Inactive"}
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-600">{p.designation}</p>
                  {p.notes && <p className="text-[10px] text-gray-400">{p.notes}</p>}
                </div>

                {/* Signature Preview */}
                <div className="flex-1 flex items-center justify-center border rounded bg-gray-50/70 px-3 py-2 min-h-[54px]">
                  {p.imageDataUrl ? (
                    <div className="flex items-center gap-2">
                      <img src={p.imageDataUrl} alt={p.fullName} className="max-h-10 max-w-[150px] object-contain" />
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#065F46]" />
                    </div>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] text-amber-700 font-medium">
                      <Clock className="w-3.5 h-3.5" /> Pending Signature Upload
                    </span>
                  )}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggleActive(p)}
                    className="px-2 py-1 rounded border text-[11px] text-gray-700 hover:bg-gray-50 cursor-pointer"
                  >
                    {p.isActive ? "Disable" : "Enable"}
                  </button>
                  <button
                    type="button"
                    onClick={() => startEdit(p)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded border text-[11px] text-[#065F46] hover:bg-emerald-50 cursor-pointer"
                  >
                    <Edit2 className="w-3 h-3" /> {p.imageDataUrl ? "Edit" : "Upload"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(p)}
                    className="p-1.5 rounded border text-red-600 hover:bg-red-50 cursor-pointer"
                    title="Remove Signatory"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

