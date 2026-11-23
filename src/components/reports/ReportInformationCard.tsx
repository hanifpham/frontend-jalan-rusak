import React, { useState } from "react";
import { FileText, ZoomIn, X, UserCheck, Shield } from "lucide-react";
import { type Report } from "@/types/domain";
import { StatusBadge, SeverityBadge } from "@/components/ui/Badge";

export interface ReportInformationCardProps {
  report: Report;
}

/**
 * Format ISO datetime into Indonesian locale: e.g. "24 Jun 2026 • 14:20 WIB"
 */
function formatIndoDateTime(dateStr?: string): string {
  if (!dateStr) return "—";
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return "—";
    const dateFormatted = d.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
    const hours = String(d.getHours()).padStart(2, "0");
    const minutes = String(d.getMinutes()).padStart(2, "0");
    return `${dateFormatted} • ${hours}:${minutes} WIB`;
  } catch {
    return "—";
  }
}

function formatRoadAuthority(authority?: string): string {
  switch ((authority || "").toLowerCase()) {
    case "kabupaten":
      return "Jalan Kabupaten";
    case "desa":
      return "Jalan Desa";
    case "provinsi":
      return "Jalan Provinsi";
    case "nasional":
      return "Jalan Nasional";
    default:
      return "Tidak Teridentifikasi";
  }
}

export function ReportInformationCard({
  report,
}: ReportInformationCardProps): React.JSX.Element {
  const [isEvidenceModalOpen, setIsEvidenceModalOpen] = useState(false);

  const displayVillage = report.villageName
    ? `Desa ${report.villageName.replace(/^Desa\s+/i, "")}`
    : "—";

  return (
    <>
      <div className="bg-white dark:bg-[#0D1A2D] rounded-card border border-blue-pale/40 dark:border-[rgba(193,232,255,0.12)] shadow-sm p-6 flex flex-col gap-4">
        {/* Header: FileText Icon + Title & Created At Timestamp */}
        <div className="flex items-center justify-between border-b border-gray-100 dark:border-white/10 pb-4">
          <div className="flex items-center gap-2">
            <FileText
              className="w-5 h-5 text-navy-primary dark:text-blue-pale"
              aria-hidden="true"
            />
            <h2 className="text-[17px] font-bold text-navy-deepest">
              Informasi Laporan
            </h2>
          </div>

          <span className="text-[11px] text-muted dark:text-[#8FA4BA] font-medium">
            Dibuat: {formatIndoDateTime(report.createdAt)}
          </span>
        </div>

        {/* Report Title & Citizen Description Bubble */}
        <div className="flex flex-col gap-3">
          <h3 className="text-[16px] font-bold text-navy-deepest leading-snug">
            {report.title}
          </h3>

          {report.description ? (
            <p className="text-[13px] text-muted dark:text-[#AFC0D4] leading-relaxed bg-canvas/70 dark:bg-[#12233A] p-3.5 rounded-xl border border-blue-pale/30 dark:border-white/10 italic">
              &ldquo;{report.description}&rdquo;
            </p>
          ) : (
            <p className="text-[12px] text-muted/80 dark:text-[#8FA4BA] bg-canvas/50 dark:bg-[#12233A] p-3 rounded-xl border border-blue-pale/20 dark:border-white/10 italic">
              Tidak ada deskripsi tambahan dari pelapor.
            </p>
          )}
        </div>

        {/* Section 1: Data Laporan Awal Warga */}
        <div className="pt-2">
          <div className="text-[11px] font-bold uppercase tracking-wider text-muted dark:text-[#8FA4BA] pb-2 border-b border-gray-100 dark:border-white/10">
            Data Laporan Awal
          </div>
          <div className="grid grid-cols-1 divide-y divide-gray-100 dark:divide-white/10 text-[13px]">
            {/* ID Laporan */}
            <div className="py-2.5 flex items-center justify-between">
              <span className="text-muted dark:text-[#8FA4BA] font-medium">
                ID Laporan
              </span>
              <span className="font-mono font-bold text-navy-primary dark:text-blue-pale bg-canvas dark:bg-[#12233A] px-2.5 py-0.5 rounded-full text-[12px] border border-blue-pale/40 dark:border-white/10">
                #{report.id}
              </span>
            </div>

            {/* Pelapor */}
            <div className="py-2.5 flex items-center justify-between">
              <span className="text-muted dark:text-[#8FA4BA] font-medium">
                Pelapor
              </span>
              <span className="font-semibold text-navy-deepest truncate max-w-50 text-right">
                {report.reporterName || "—"}
              </span>
            </div>

            {/* Wilayah Administrasi */}
            <div className="py-2.5 flex items-center justify-between">
              <span className="text-muted dark:text-[#8FA4BA] font-medium">
                Wilayah Administrasi
              </span>
              <span className="font-semibold text-navy-deepest text-right">
                {displayVillage}
              </span>
            </div>

            {/* Kewenangan Jalan */}
            <div className="py-2.5 flex items-center justify-between">
              <span className="text-muted dark:text-[#8FA4BA] font-medium">
                Kewenangan Jalan
              </span>
              <span className="font-semibold text-navy-deepest">
                {formatRoadAuthority(report.roadAuthority)}
              </span>
            </div>

            {/* Jenis Kerusakan Dilaporkan */}
            <div className="py-2.5 flex items-center justify-between">
              <span className="text-muted dark:text-[#8FA4BA] font-medium">
                Jenis Kerusakan
              </span>
              <span className="font-semibold text-navy-deepest truncate max-w-50 text-right">
                {report.damageType || "—"}
              </span>
            </div>
          </div>
        </div>

        {/* Section 2: Status & Tindak Lanjut Operasional */}
        <div className="pt-2">
          <div className="text-[11px] font-bold uppercase tracking-wider text-muted dark:text-[#8FA4BA] pb-2 border-b border-gray-100 dark:border-white/10 flex items-center justify-between">
            <span>Status &amp; Tindak Lanjut</span>
            <span className="text-[11px] normal-case text-muted font-normal">
              Diperbarui: {formatIndoDateTime(report.updatedAt)}
            </span>
          </div>

          <div className="grid grid-cols-1 divide-y divide-gray-100 dark:divide-white/10 text-[13px]">
            {/* Status Penanganan */}
            <div className="py-2.5 flex items-center justify-between">
              <span className="text-muted dark:text-[#8FA4BA] font-medium">
                Status Terkini
              </span>
              <StatusBadge status={report.status} />
            </div>

            {/* Tingkat Keparahan Resmi Admin */}
            <div className="py-2.5 flex items-center justify-between">
              <span className="text-muted dark:text-[#8FA4BA] font-medium">
                Tingkat Keparahan Resmi
              </span>
              <SeverityBadge severity={report.severity || "belum_dinilai"} />
            </div>

            {/* Pihak yang Ditugaskan */}
            <div className="py-2.5 flex items-center justify-between">
              <span className="text-muted dark:text-[#8FA4BA] font-medium flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-navy-primary dark:text-blue-pale" />
                <span>Pihak Ditugaskan</span>
              </span>
              <span className="font-semibold text-navy-deepest truncate max-w-52 text-right">
                {report.assignedTo || "— (Belum Ditugaskan)"}
              </span>
            </div>
          </div>
        </div>

        {/* Catatan Admin / Alasan Penolakan (khususnya status ditolak / proses / selesai) */}
        {report.handlingNote && (
          <div className="flex flex-col gap-1.5 p-3.5 rounded-xl border border-blue-pale/40 dark:border-white/10 bg-canvas/60 dark:bg-[#12233A]">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted dark:text-[#8FA4BA] flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-navy-primary dark:text-blue-pale" />
              <span>
                {report.status.toLowerCase() === "ditolak"
                  ? "Alasan Penolakan Laporan"
                  : "Catatan Penanganan Petugas"}
              </span>
            </span>
            <p className="text-[13px] text-navy-deepest dark:text-[#AFC0D4] leading-relaxed">
              {report.handlingNote}
            </p>
          </div>
        )}

        {/* Foto Bukti Penanganan (terutama relevan untuk status selesai) */}
        {report.repairEvidenceUrl && (
          <div className="flex flex-col gap-2 p-3.5 rounded-xl border border-emerald-500/30 dark:border-emerald-900/40 bg-emerald-50/30 dark:bg-emerald-950/20">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-status-selesai flex items-center gap-1.5">
                <span>Foto Bukti Penyelesaian</span>
              </span>
              <button
                type="button"
                onClick={() => setIsEvidenceModalOpen(true)}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-status-selesai hover:underline cursor-pointer"
              >
                <ZoomIn className="w-3.5 h-3.5" />
                <span>Perbesar</span>
              </button>
            </div>
            <div
              onClick={() => setIsEvidenceModalOpen(true)}
              className="relative cursor-pointer group rounded-lg overflow-hidden border border-emerald-500/20 shadow-xs"
            >
              <img
                src={report.repairEvidenceUrl}
                alt="Bukti penanganan jalan"
                className="w-full max-h-56 object-cover group-hover:scale-102 transition-transform duration-300"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-semibold gap-1.5">
                <ZoomIn className="w-4 h-4" />
                <span>Klik untuk memperbesar</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Lightbox Modal for Resolution Proof Photo */}
      {isEvidenceModalOpen && report.repairEvidenceUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-deepest/80 backdrop-blur-xs animate-in fade-in duration-200"
          role="dialog"
          aria-modal="true"
          aria-label="Foto Bukti Penanganan"
        >
          <div
            className="fixed inset-0"
            onClick={() => setIsEvidenceModalOpen(false)}
            aria-hidden="true"
          />
          <div className="relative max-w-3xl w-full max-h-[90vh] bg-white dark:bg-[#0D1A2D] rounded-3xl overflow-hidden shadow-2xl z-10 flex flex-col border border-emerald-500/30">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-white/10">
              <div>
                <h3 className="text-base font-bold text-navy-deepest">
                  Foto Bukti Penyelesaian Penanganan
                </h3>
                <p className="text-xs text-muted dark:text-[#8FA4BA]">
                  Bukti resmi penanganan kerusakan jalan oleh petugas
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsEvidenceModalOpen(false)}
                className="w-9 h-9 rounded-full bg-canvas dark:bg-[#12233A] hover:bg-gray-200 text-navy-deepest flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Tutup"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-auto bg-slate-950 flex items-center justify-center p-2">
              <img
                src={report.repairEvidenceUrl}
                alt="Bukti penanganan resolusi penuh"
                className="max-h-[75vh] w-auto object-contain rounded-xl"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default ReportInformationCard;
