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

const statusOptions: {
  value: ReportStatus;
  label: string;
  activeClass: string;
  dotClass: string;
}[] = [
  {
    value: "menunggu",
    label: "Menunggu",
    activeClass: "bg-status-menunggu text-white shadow-xs",
    dotClass: "bg-status-menunggu",
  },
  {
    value: "proses",
    label: "Proses",
    activeClass: "bg-status-proses text-white shadow-xs",
    dotClass: "bg-status-proses",
  },
  {
    value: "selesai",
    label: "Selesai",
    activeClass: "bg-status-selesai text-white shadow-xs",
    dotClass: "bg-status-selesai",
  },
  {
    value: "ditolak",
    label: "Ditolak",
    activeClass: "bg-severity-berat text-white shadow-xs",
    dotClass: "bg-severity-berat",
  },
];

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

  useEffect(() => {
    setSelectedStatus(initialStatus);
    setCatatanAdmin(initialHandlingNote || "");
    setDitugaskanKe(initialAssignedTo || "");
  }, [initialStatus, initialHandlingNote, initialAssignedTo]);

  useEffect(() => {
    dropzoneMountTimeRef.current = Date.now();
  }, [previewUrl]);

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

  const validateAndSetFile = (file: File) => {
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

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) validateAndSetFile(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const file = e.dataTransfer.files?.[0];
    if (file) validateAndSetFile(file);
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
    if (Date.now() - dropzoneMountTimeRef.current < 350) return;
    fileInputRef.current?.click();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);
    setSuccessFeedback(null);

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

    if (selectedStatus === "ditolak" && !catatanAdmin.trim()) {
      setValidationError(
        "Alasan penolakan wajib diisi sebelum laporan dapat ditolak.",
      );
      return;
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
    <section
      aria-label="Update status penanganan"
      className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#0D1A2D] shadow-[0_1px_3px_rgba(2,16,36,0.04),0_4px_16px_rgba(2,16,36,0.03)] dark:shadow-black/20 p-4 sm:p-5 flex flex-col gap-3.5"
    >
      {/* Single-line Crisp Card Header */}
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-white/10">
        <div className="flex items-center gap-2 min-w-0">
          <span className="grid size-7 place-items-center rounded-lg bg-navy-primary/8 dark:bg-blue-pale/12 text-navy-primary dark:text-blue-pale shrink-0">
            <Edit3 className="w-4 h-4" aria-hidden="true" />
          </span>
          <h2 className="text-sm sm:text-[15px] font-bold text-navy-deepest truncate">
            Update Status Penanganan
          </h2>
        </div>

        <span className="inline-flex items-center rounded-full bg-canvas dark:bg-white/5 border border-slate-200/70 dark:border-white/10 px-2.5 py-0.5 text-[11px] font-bold text-navy-primary dark:text-blue-pale select-none shrink-0">
          {authorityBadgeLabel}
        </span>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        {isCompletedLocked && (
          <div className="p-2.5 bg-emerald-50/80 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-900/40 rounded-xl flex items-start gap-2 text-xs text-status-selesai">
            <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <p className="leading-relaxed">
              <strong>Status Final:</strong> Laporan berstatus <strong>Selesai</strong> tidak dapat diubah kembali.
            </p>
          </div>
        )}

        {isRejected && (
          <div className="p-2.5 bg-amber-50/80 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-900/40 rounded-xl flex items-start gap-2 text-xs text-amber-800 dark:text-amber-200">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <p className="leading-relaxed">
              Laporan yang ditolak harus dipindahkan ke <strong>Proses</strong> terlebih dahulu sebelum ditandai Selesai.
            </p>
          </div>
        )}

        {/* 1. Pilihan Status */}
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-bold text-navy-deepest">
            Status Penanganan
          </span>
          <div
            className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 bg-canvas dark:bg-[#07111F] rounded-xl border border-slate-200/75 dark:border-white/10"
            role="radiogroup"
            aria-label="Pilihan status penanganan"
          >
            {statusOptions.map((opt) => {
              const isDisabled =
                isCompletedLocked || (isRejected && opt.value === "selesai");
              const isSelected = selectedStatus === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  disabled={isDisabled}
                  title={
                    isRejected && opt.value === "selesai"
                      ? "Laporan yang ditolak tidak dapat langsung diselesaikan"
                      : undefined
                  }
                  onClick={() => {
                    if (isDisabled) return;
                    setSelectedStatus(opt.value);
                    setValidationError(null);
                  }}
                  className={cn(
                    "flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-bold transition-all select-none",
                    isDisabled
                      ? "opacity-45 cursor-not-allowed"
                      : "cursor-pointer",
                    isSelected
                      ? opt.activeClass
                      : "text-muted dark:text-[#8FA4BA] hover:bg-white dark:hover:bg-white/10 hover:text-navy-deepest",
                  )}
                >
                  <span
                    className={cn(
                      "w-2 h-2 rounded-full shrink-0",
                      isSelected ? "bg-white" : opt.dotClass,
                    )}
                    aria-hidden="true"
                  />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Pihak yang Ditugaskan */}
        <div className="flex flex-col gap-1">
          <label
            htmlFor="ditugaskan-ke"
            className="text-xs font-bold text-navy-deepest flex items-center justify-between"
          >
            <span>Pihak yang Ditugaskan</span>
            <span className="text-[11px] font-normal text-muted dark:text-[#8FA4BA]">
              Opsional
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
                ? "Misal: Tim Bina Marga Dinas PU Indramayu"
                : "Misal: Tim Sarpras Pemdes, Kaur Pembangunan"
            }
            className="w-full bg-white dark:bg-[#12233A] border border-slate-200/85 dark:border-white/10 rounded-xl px-3 py-2 text-xs text-navy-deepest placeholder:text-muted/60 dark:placeholder:text-[#8FA4BA]/60 focus:outline-none focus:border-navy-primary focus:ring-1 focus:ring-navy-primary transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          />
        </div>

        {/* 3. Catatan Penanganan */}
        <div className="flex flex-col gap-1">
          <label
            htmlFor="catatan-penanganan"
            className="text-xs font-bold text-navy-deepest flex items-center justify-between"
          >
            <span>
              {selectedStatus === "ditolak"
                ? "Alasan Penolakan"
                : "Catatan Penanganan"}{" "}
              {(selectedStatus === "selesai" ||
                selectedStatus === "ditolak") && (
                <span className="text-severity-berat">*</span>
              )}
            </span>
            <span className="text-[11px] font-normal text-muted dark:text-[#8FA4BA]">
              {selectedStatus === "ditolak"
                ? "Wajib saat menolak"
                : selectedStatus === "selesai"
                  ? "Wajib saat selesai"
                  : "Rencana / progres"}
            </span>
          </label>
          <textarea
            id="catatan-penanganan"
            rows={2}
            value={catatanAdmin}
            onChange={(e) => setCatatanAdmin(e.target.value)}
            placeholder={
              selectedStatus === "ditolak"
                ? "Jelaskan alasan penolakan laporan..."
                : isPU
                  ? "Masukkan rencana atau progres penanganan oleh Tim Dinas PU..."
                  : "Masukkan rencana atau progres penanganan oleh Tim Pemdes..."
            }
            className="w-full bg-white dark:bg-[#12233A] border border-slate-200/85 dark:border-white/10 rounded-xl px-3 py-2 text-xs text-navy-deepest placeholder:text-muted/60 dark:placeholder:text-[#8FA4BA]/60 focus:outline-none focus:border-navy-primary focus:ring-1 focus:ring-navy-primary transition-all resize-y"
          />
        </div>

        {/* 4. Foto Bukti Perbaikan */}
        <div className="flex flex-col gap-1.5">
          <div className="text-xs font-bold text-navy-deepest flex items-center justify-between">
            <span>
              Foto Bukti Perbaikan{" "}
              {selectedStatus === "selesai" && (
                <span className="text-severity-berat">*</span>
              )}
            </span>
            <span className="text-[11px] font-normal text-muted dark:text-[#8FA4BA]">
              {selectedStatus === "selesai"
                ? "Wajib saat Selesai"
                : "Opsional · Maks. 5 MB"}
            </span>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            className="hidden"
            id="evidence-file-input"
          />

          {!previewUrl && existingEvidenceUrl && (
            <div className="p-2.5 bg-canvas/70 dark:bg-[#12233A] rounded-xl border border-slate-200/70 dark:border-white/10 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={existingEvidenceUrl}
                  alt="Bukti perbaikan tersimpan"
                  className="w-10 h-10 rounded-lg object-cover ring-1 ring-slate-200 dark:ring-white/15 shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-navy-deepest truncate">
                    Foto Bukti Tersimpan
                  </p>
                  <p className="text-[11px] text-status-selesai flex items-center gap-1 font-medium">
                    <CheckCircle className="w-3 h-3" aria-hidden="true" />
                    <span>Sudah diunggah</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="text-[11px] font-semibold text-navy-primary dark:text-blue-pale bg-white dark:bg-[#0D1A2D] border border-slate-200/80 dark:border-white/10 px-3 py-1 rounded-full hover:bg-canvas dark:hover:bg-white/10 transition-colors shrink-0 cursor-pointer"
              >
                Ganti Foto
              </button>
            </div>
          )}

          {previewUrl && evidenceFile && (
            <div className="p-2.5 bg-canvas/70 dark:bg-[#12233A] rounded-xl border border-slate-200/70 dark:border-white/10 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={previewUrl}
                  alt="Pratinjau bukti perbaikan"
                  className="w-10 h-10 rounded-lg object-cover ring-1 ring-slate-200 dark:ring-white/15 shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-navy-deepest truncate">
                    {evidenceFile.name}
                  </p>
                  <p className="text-[11px] text-muted dark:text-[#AFC0D4]">
                    {(evidenceFile.size / 1024).toFixed(0)} KB · Siap diunggah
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
                className="w-7 h-7 rounded-full bg-white dark:bg-[#0D1A2D] hover:bg-red-50 dark:hover:bg-red-950/30 text-muted hover:text-severity-berat flex items-center justify-center border border-slate-200 dark:border-white/10 transition-colors shrink-0 cursor-pointer"
                title="Batalkan foto"
                aria-label="Batalkan foto"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          {!previewUrl && (
            <div
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onClick={handleDropzoneClick}
              className="border border-dashed border-slate-300 dark:border-white/20 hover:border-navy-primary/60 dark:hover:border-blue-pale/50 rounded-xl px-3.5 py-2.5 flex items-center gap-3 bg-canvas/45 dark:bg-white/4 hover:bg-canvas dark:hover:bg-white/8 transition-colors cursor-pointer select-none"
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  fileInputRef.current?.click();
                }
              }}
              aria-label="Unggah foto bukti perbaikan"
            >
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-blue-pale/35 dark:bg-blue-medium/20 text-navy-primary dark:text-blue-pale">
                <CloudUpload className="w-4 h-4" aria-hidden="true" />
              </span>
              <div className="min-w-0 text-left">
                <p className="text-xs font-semibold text-navy-deepest truncate">
                  Klik atau seret foto bukti perbaikan
                </p>
                <p className="text-[11px] text-muted dark:text-[#8FA4BA]">
                  JPG, PNG, WEBP · Maks. 5 MB
                </p>
              </div>
            </div>
          )}
        </div>

        {validationError && (
          <div className="p-2.5 bg-red-50 dark:bg-red-950/30 border border-red-200/80 dark:border-red-900/40 text-severity-berat dark:text-red-300 rounded-xl text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <p className="leading-snug">{validationError}</p>
          </div>
        )}

        {successFeedback && (
          <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-900/40 text-status-selesai rounded-xl text-xs flex items-start gap-2">
            <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <p className="leading-snug font-medium">{successFeedback}</p>
          </div>
        )}

        {/* 5. Submit */}
        <button
          type="submit"
          disabled={updateMutation.isPending}
          className="w-full bg-navy-primary hover:bg-navy-deepest text-white font-bold text-xs sm:text-[13px] py-2.5 px-5 rounded-full shadow-xs transition-all active:scale-98 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 select-none"
        >
          {updateMutation.isPending ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>Menyimpan Perubahan…</span>
            </>
          ) : (
            <>
              <Save className="w-4 h-4" aria-hidden="true" />
              <span>Simpan Perubahan Status</span>
            </>
          )}
        </button>
      </form>
    </section>
  );
}

export default ReportStatusUpdateCard;
