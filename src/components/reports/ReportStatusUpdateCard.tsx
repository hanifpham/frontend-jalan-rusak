import React, { useState, useRef, useEffect } from "react";
import {
  Edit3,
  CloudUpload,
  CheckCircle,
  Save,
  Loader2,
  AlertCircle,
  X,
} from "lucide-react";
import { type ReportStatus } from "@/types/domain";
import { useAuth } from "@/features/auth/useAuth";
import { useUpdateReportStatus } from "@/features/admin-pemdes/api/useAdminPemdesData";
import { cn } from "@/lib/utils";

export interface ReportStatusUpdateCardProps {
  reportId: number;
  initialStatus: ReportStatus;
  initialHandlingNote?: string;
  initialAssignedTo?: string;
  existingEvidenceUrl?: string;
}

export function ReportStatusUpdateCard({
  reportId,
  initialStatus,
  initialHandlingNote = "",
  initialAssignedTo = "",
  existingEvidenceUrl,
}: ReportStatusUpdateCardProps): React.JSX.Element {
  const { role } = useAuth();
  const isSuperadmin = role === "super_admin";
  const isPU = role === "admin_pu";
  const authorityBadgeLabel = isSuperadmin
    ? "Superadmin"
    : isPU
      ? "Dinas PUPR"
      : "Admin Pemdes";

  const isCompletedLocked = initialStatus === "selesai";
  const isRejected = initialStatus === "ditolak";

  const [selectedStatus, setSelectedStatus] =
    useState<ReportStatus>(initialStatus);
  const [catatanAdmin, setCatatanAdmin] = useState(initialHandlingNote);
  const [ditugaskanKe, setDitugaskanKe] = useState(initialAssignedTo);
  const [evidenceFile, setEvidenceFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [successFeedback, setSuccessFeedback] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const dropzoneMountTimeRef = useRef(Date.now());
  const updateMutation = useUpdateReportStatus();

  // Synchronize initial values when report data changes
  useEffect(() => {
    setSelectedStatus(initialStatus);
    setCatatanAdmin(initialHandlingNote || "");
    setDitugaskanKe(initialAssignedTo || "");
  }, [initialStatus, initialHandlingNote, initialAssignedTo]);

  // Track mount time of dropzone to prevent ghost clicks from unmounting overlays
  useEffect(() => {
    dropzoneMountTimeRef.current = Date.now();
  }, [previewUrl]);

  // Clean up object URL when file changes
  useEffect(() => {
    if (!evidenceFile) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(evidenceFile);
    setPreviewUrl(url);

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [evidenceFile]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // File validation: Type and Size (5 MB max)
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setValidationError("Format file harus berupa JPG, PNG, atau WEBP.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setValidationError("Ukuran foto maksimal adalah 5 MB.");
      return;
    }

    setValidationError(null);
    setEvidenceFile(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();

    const file = e.dataTransfer.files?.[0];
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setValidationError("Format file harus berupa JPG, PNG, atau WEBP.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setValidationError("Ukuran foto maksimal adalah 5 MB.");
      return;
    }

    setValidationError(null);
    setEvidenceFile(file);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleRemoveFile = (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setEvidenceFile(null);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleDropzoneClick = (e: React.MouseEvent) => {
    if (e.defaultPrevented) return;
    // Ignore clicks that fire within 350ms of dropzone mounting to prevent ghost clicks
    if (Date.now() - dropzoneMountTimeRef.current < 350) return;
    fileInputRef.current?.click();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);
    setSuccessFeedback(null);

    // State Machine validations matching backend update_controller
    if (isCompletedLocked && selectedStatus !== "selesai") {
      setValidationError(
        "Laporan yang sudah selesai bersifat final dan tidak dapat diubah statusnya.",
      );
      return;
    }

    if (isRejected && selectedStatus === "selesai") {
      setValidationError(
        "Laporan yang ditolak tidak dapat langsung diselesaikan. Pindahkan ke Proses terlebih dahulu.",
      );
      return;
    }

    // Business rule validation:
    // If status is "selesai", handling note and repair evidence are required by business rule.
    if (selectedStatus === "selesai") {
      if (!catatanAdmin.trim()) {
        setValidationError(
          "Catatan penanganan wajib diisi sebelum laporan dapat ditandai Selesai.",
        );
        return;
      }

      if (!evidenceFile && !existingEvidenceUrl) {
        setValidationError(
          "Foto bukti perbaikan wajib diunggah sebelum laporan dapat ditandai Selesai.",
        );
        return;
      }
    }

    // If status is "ditolak", rejection reason (catatan_admin) is required. foto_bukti is NOT required.
    if (selectedStatus === "ditolak") {
      if (!catatanAdmin.trim()) {
        setValidationError(
          "Alasan penolakan wajib diisi sebelum laporan dapat ditolak.",
        );
        return;
      }
    }

    try {
      await updateMutation.mutateAsync({
        id: reportId,
        status: selectedStatus,
        catatanAdmin: catatanAdmin.trim(),
        ditugaskanKe: ditugaskanKe.trim(),
        fotoBukti: evidenceFile,
      });

      setSuccessFeedback("Status penanganan laporan berhasil diperbarui.");
      setEvidenceFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      // Auto dismiss success feedback after 5 seconds
      setTimeout(() => {
        setSuccessFeedback(null);
      }, 5000);
    } catch (err) {
      setValidationError(
        err instanceof Error
          ? err.message
          : "Gagal memperbarui status laporan.",
      );
    }
  };

  return (
    <div className="bg-white dark:bg-[#0D1A2D] rounded-card border border-blue-pale/40 dark:border-[rgba(193,232,255,0.12)] shadow-sm p-6 flex flex-col gap-5">
      {/* Header: Edit Icon + Title & Admin Badge */}
      <div className="flex items-center justify-between border-b border-gray-100 dark:border-white/10 pb-4">
        <div className="flex items-center gap-2">
          <Edit3
            className="w-5 h-5 text-navy-primary dark:text-blue-pale"
            aria-hidden="true"
          />
          <h2 className="text-[17px] font-bold text-navy-deepest">
            Update Status Penanganan
          </h2>
        </div>

        <span
          className="inline-flex items-center gap-1 bg-canvas dark:bg-[#12233A] text-navy-primary dark:text-blue-pale border border-blue-pale/40 dark:border-white/10 px-3 py-1 rounded-full text-[11px] font-bold select-none"
          title="Tingkat Otoritas"
        >
          {authorityBadgeLabel}
        </span>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        {/* State Machine Status Notice */}
        {isCompletedLocked && (
          <div className="p-3.5 bg-emerald-50/80 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/40 rounded-2xl flex items-start gap-2.5 text-xs text-status-selesai">
            <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              <strong>Status Final:</strong> Laporan ini telah berstatus <strong>Selesai</strong>. Sesuai aturan sistem, status laporan yang telah selesai tidak dapat diubah kembali.
            </div>
          </div>
        )}

        {isRejected && (
          <div className="p-3 bg-amber-50/80 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-2xl flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-200">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              <strong>Catatan Alur:</strong> Laporan yang ditolak tidak dapat langsung diselesaikan. Pindahkan status ke <strong>Proses</strong> terlebih dahulu sebelum menandai selesai.
            </div>
          </div>
        )}

        {/* Status Selector: 4 Pill Buttons */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-1.5 bg-canvas dark:bg-[#07111F] rounded-2xl border border-blue-pale/40 dark:border-white/10">
          {/* Menunggu */}
          <button
            type="button"
            disabled={isCompletedLocked}
            onClick={() => {
              if (isCompletedLocked) return;
              setSelectedStatus("menunggu");
              setValidationError(null);
            }}
            className={cn(
              "flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-[12px] font-bold transition-all select-none",
              isCompletedLocked ? "opacity-50 cursor-not-allowed" : "cursor-pointer",
              selectedStatus === "menunggu"
                ? "bg-status-menunggu text-white shadow-xs"
                : "text-muted dark:text-[#8FA4BA] hover:bg-white dark:hover:bg-white/10 hover:text-navy-deepest",
            )}
          >
            <span
              className={cn(
                "w-2 h-2 rounded-full",
                selectedStatus === "menunggu"
                  ? "bg-white"
                  : "bg-status-menunggu",
              )}
              aria-hidden="true"
            />
            <span>Menunggu</span>
          </button>

          {/* Proses */}
          <button
            type="button"
            disabled={isCompletedLocked}
            onClick={() => {
              if (isCompletedLocked) return;
              setSelectedStatus("proses");
              setValidationError(null);
            }}
            className={cn(
              "flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-[12px] font-bold transition-all select-none",
              isCompletedLocked ? "opacity-50 cursor-not-allowed" : "cursor-pointer",
              selectedStatus === "proses"
                ? "bg-status-proses text-white shadow-xs"
                : "text-muted dark:text-[#8FA4BA] hover:bg-white dark:hover:bg-white/10 hover:text-navy-deepest",
            )}
          >
            <span
              className={cn(
                "w-2 h-2 rounded-full",
                selectedStatus === "proses" ? "bg-white" : "bg-status-proses",
              )}
              aria-hidden="true"
            />
            <span>Proses</span>
          </button>

          {/* Selesai */}
          <button
            type="button"
            disabled={isCompletedLocked || isRejected}
            title={isRejected ? "Laporan yang ditolak tidak dapat langsung diselesaikan" : undefined}
            onClick={() => {
              if (isCompletedLocked || isRejected) return;
              setSelectedStatus("selesai");
              setValidationError(null);
            }}
            className={cn(
              "flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-[12px] font-bold transition-all select-none",
              isCompletedLocked || isRejected ? "opacity-50 cursor-not-allowed" : "cursor-pointer",
              selectedStatus === "selesai"
                ? "bg-status-selesai text-white shadow-xs"
                : "text-muted dark:text-[#8FA4BA] hover:bg-white dark:hover:bg-white/10 hover:text-navy-deepest",
            )}
          >
            <span
              className={cn(
                "w-2 h-2 rounded-full",
                selectedStatus === "selesai" ? "bg-white" : "bg-status-selesai",
              )}
              aria-hidden="true"
            />
            <span>Selesai</span>
          </button>

          {/* Ditolak */}
          <button
            type="button"
            disabled={isCompletedLocked}
            onClick={() => {
              if (isCompletedLocked) return;
              setSelectedStatus("ditolak");
              setValidationError(null);
            }}
            className={cn(
              "flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-[12px] font-bold transition-all select-none",
              isCompletedLocked ? "opacity-50 cursor-not-allowed" : "cursor-pointer",
              selectedStatus === "ditolak"
                ? "bg-severity-berat text-white shadow-xs"
                : "text-muted dark:text-[#8FA4BA] hover:bg-white dark:hover:bg-white/10 hover:text-navy-deepest",
            )}
          >
            <span
              className={cn(
                "w-2 h-2 rounded-full",
                selectedStatus === "ditolak" ? "bg-white" : "bg-severity-berat",
              )}
              aria-hidden="true"
            />
            <span>Ditolak</span>
          </button>
        </div>

        {/* Pihak yang Ditugaskan (Pelaksana Penanganan) */}
        <div className="flex flex-col gap-2">
          <label
            htmlFor="ditugaskan-ke"
            className="text-[13px] font-bold text-navy-deepest flex items-center justify-between"
          >
            <span>Pihak yang Ditugaskan (Pelaksana)</span>
            <span className="text-[11px] font-normal text-muted dark:text-[#8FA4BA]">
              Maks. 150 karakter
            </span>
          </label>
          <input
            id="ditugaskan-ke"
            type="text"
            maxLength={150}
            disabled={isCompletedLocked}
            value={ditugaskanKe}
            onChange={(e) => setDitugaskanKe(e.target.value)}
            placeholder={
              isPU
                ? "Misal: UPTD Pengawasan Jalan Dinas PU Indramayu, Tim Bina Marga..."
                : "Misal: Tim Pemeliharaan Desa, Kaur Pembangunan..."
            }
            className="w-full bg-white dark:bg-[#12233A] border border-blue-pale/50 dark:border-white/10 rounded-xl px-3 py-2.5 text-[13px] text-navy-deepest placeholder:text-muted/60 dark:placeholder:text-[#8FA4BA]/60 focus:outline-none focus:border-navy-primary focus:ring-1 focus:ring-navy-primary transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          />
        </div>

        {/* Catatan Penanganan / Alasan Penolakan Textarea */}
        <div className="flex flex-col gap-2">
          <label
            htmlFor="catatan-penanganan"
            className="text-[13px] font-bold text-navy-deepest flex items-center justify-between"
          >
            <span>
              {selectedStatus === "ditolak" ? "Alasan Penolakan" : "Catatan Penanganan"}{" "}
              {(selectedStatus === "selesai" || selectedStatus === "ditolak") && (
                <span className="text-severity-berat">*</span>
              )}
            </span>
            <span className="text-[11px] font-normal text-muted dark:text-[#8FA4BA]">
              {selectedStatus === "ditolak"
                ? "Wajib diisi saat menolak"
                : isPU
                  ? "Rencana tindak lanjut PU"
                  : "Rencana aksi desa"}
            </span>
          </label>
          <textarea
            id="catatan-penanganan"
            rows={3}
            value={catatanAdmin}
            onChange={(e) => setCatatanAdmin(e.target.value)}
            placeholder={
              selectedStatus === "ditolak"
                ? "Masukkan alasan penolakan laporan (misal: Laporan tidak valid, duplikat, atau lokasi tidak ditemukan)..."
                : isPU
                  ? "Masukkan rencana tindakan (misal: Dijadwalkan survei teknis dan penambalan oleh Tim Bina Marga Dinas PU)..."
                  : "Masukkan rencana tindakan (misal: Dijadwalkan pengurukan dan penambalan cold-mix besok pagi oleh Tim Sarpras Pemdes)..."
            }
            className="w-full bg-white dark:bg-[#12233A] border border-blue-pale/50 dark:border-white/10 rounded-xl p-3 text-[13px] text-navy-deepest placeholder:text-muted/60 dark:placeholder:text-[#8FA4BA]/60 focus:outline-none focus:border-navy-primary focus:ring-1 focus:ring-navy-primary transition-all resize-y"
          />
        </div>

        {/* Foto Bukti Perbaikan */}
        <div className="flex flex-col gap-2">
          <label className="text-[13px] font-bold text-navy-deepest flex items-center justify-between">
            <span>
              Foto Bukti Perbaikan{" "}
              {selectedStatus === "selesai" && (
                <span className="text-severity-berat">*</span>
              )}
            </span>
            <span className="text-[11px] font-normal text-muted">
              {selectedStatus === "selesai" ? "Wajib saat Selesai" : "Opsional"}
            </span>
          </label>

          {/* Hidden Native File Input */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            className="hidden"
            id="evidence-file-input"
          />

          {/* Display Existing Evidence if available and no new file selected */}
          {!previewUrl && existingEvidenceUrl && (
            <div className="p-3 bg-canvas/70 dark:bg-[#12233A] rounded-2xl border border-blue-pale/40 dark:border-white/10 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={existingEvidenceUrl}
                  alt="Bukti perbaikan tersimpan"
                  className="w-12 h-12 rounded-xl object-cover ring-1 ring-blue-pale/60 dark:ring-white/20 shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-navy-deepest truncate">
                    Foto Bukti Tersimpan
                  </p>
                  <p className="text-[11px] text-status-selesai flex items-center gap-1 mt-0.5 font-medium">
                    <CheckCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Sudah diunggah ke sistem</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="text-[11px] font-semibold text-navy-primary dark:text-blue-pale hover:text-navy-deepest dark:hover:text-white bg-white dark:bg-[#0D1A2D] border border-blue-pale/50 dark:border-white/10 px-3 py-1.5 rounded-full hover:bg-canvas dark:hover:bg-white/5 transition-colors shrink-0 cursor-pointer"
              >
                Ganti Foto
              </button>
            </div>
          )}

          {/* New Selected File Preview */}
          {previewUrl && evidenceFile && (
            <div className="p-3 bg-canvas/70 dark:bg-[#12233A] rounded-2xl border border-blue-pale/40 dark:border-white/10 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={previewUrl}
                  alt="Pratinjau bukti perbaikan"
                  className="w-12 h-12 rounded-xl object-cover ring-1 ring-blue-pale/60 dark:ring-white/20 shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-navy-deepest truncate">
                    {evidenceFile.name}
                  </p>
                  <p className="text-[11px] text-muted dark:text-[#AFC0D4]">
                    {(evidenceFile.size / 1024).toFixed(0)} KB • Siap diunggah
                  </p>
                </div>
              </div>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
                onClick={handleRemoveFile}
                className="w-8 h-8 rounded-full bg-white dark:bg-[#0D1A2D] hover:bg-red-50 dark:hover:bg-red-950/30 text-muted dark:text-[#8FA4BA] hover:text-severity-berat flex items-center justify-center border border-gray-200 dark:border-white/10 transition-colors shrink-0 cursor-pointer"
                title="Batalkan foto"
                aria-label="Batalkan foto"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          )}

          {/* Drag & Drop Upload Zone (when no new file selected) */}
          {!previewUrl && (
            <div
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onClick={handleDropzoneClick}
              className="border-2 border-dashed border-blue-pale/70 dark:border-white/20 hover:border-navy-primary/60 dark:hover:border-white/40 rounded-2xl p-5 flex flex-col items-center justify-center gap-2 bg-canvas/40 dark:bg-[#12233A]/40 hover:bg-canvas dark:hover:bg-[#12233A] transition-colors cursor-pointer text-center select-none"
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  fileInputRef.current?.click();
                }
              }}
              aria-label="Unggah foto bukti perbaikan"
            >
              <div className="w-10 h-10 rounded-full bg-blue-pale/40 flex items-center justify-center text-blue-medium">
                <CloudUpload className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="text-[13px] font-semibold text-navy-deepest">
                Klik atau seret foto bukti perbaikan ke sini
              </div>
              <span className="text-[11px] text-muted">
                Format JPG, PNG (Maks 5 MB)
              </span>
            </div>
          )}

          {/* Subtext Note */}
          {selectedStatus === "selesai" && (
            <span className="text-[11px] text-muted/90 italic flex items-center gap-1.5 mt-0.5">
              <CheckCircle
                className="w-3.5 h-3.5 text-navy-primary shrink-0"
                aria-hidden="true"
              />
              <span>
                Foto bukti perbaikan wajib diunggah sebelum laporan dapat ditandai
                Selesai.
              </span>
            </span>
          )}
        </div>

        {/* Validation Error Banner */}
        {validationError && (
          <div className="p-3 bg-red-50 border border-red-200 text-severity-berat rounded-xl text-xs flex items-start gap-2">
            <AlertCircle
              className="w-4 h-4 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <p className="leading-snug">{validationError}</p>
          </div>
        )}

        {/* Success Feedback Banner */}
        {successFeedback && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-status-selesai rounded-xl text-xs flex items-start gap-2">
            <CheckCircle
              className="w-4 h-4 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <p className="leading-snug font-medium">{successFeedback}</p>
          </div>
        )}

        {/* Submit Action Button */}
        <button
          type="submit"
          disabled={updateMutation.isPending}
          className="w-full bg-navy-primary hover:bg-navy-deepest text-white font-bold text-[14px] py-3 px-6 rounded-full shadow-md transition-all active:scale-98 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 select-none"
        >
          {updateMutation.isPending ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>Menyimpan Perubahan...</span>
            </>
          ) : (
            <>
              <Save className="w-4 h-4" aria-hidden="true" />
              <span>Simpan Perubahan Status</span>
            </>
          )}
        </button>
      </form>
    </div>
  );
}

export default ReportStatusUpdateCard;
