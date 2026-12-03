import React, { useState } from "react";
import {
  FileText,
  Maximize2,
  Shield,
  UserCheck,
} from "lucide-react";
import { ReportPhotoViewer } from "@/components/reports/ReportPhoto";
import { type Report } from "@/types/domain";
import { StatusBadge } from "@/components/ui/Badge";

export interface ReportInformationCardProps {
  report: Report;
}

function formatIndoDateTime(dateStr?: string): string {
  if (!dateStr) return "Belum tersedia";
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return "Belum tersedia";
    const dateFormatted = d.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
    const hours = String(d.getHours()).padStart(2, "0");
    const minutes = String(d.getMinutes()).padStart(2, "0");
    return `${dateFormatted} • ${hours}:${minutes} WIB`;
  } catch {
    return "Belum tersedia";
  }
}

function formatRoadAuthority(authority?: string): string {
  switch ((authority || "").toLowerCase()) {
    case "kabupaten":
      return "Pemerintah Kabupaten (Dinas PUPR)";
    case "desa":
      return "Pemerintah Desa (Pemdes)";
    case "provinsi":
      return "Pemerintah Provinsi";
    case "nasional":
      return "Pemerintah Pusat (Kementerian PUPR)";
    default:
      return "Belum teridentifikasi";
  }
}

function formatRoadType(authority?: string): string {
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
      return "Belum teridentifikasi";
  }
}

export function ReportInformationCard({
  report,
}: ReportInformationCardProps): React.JSX.Element {
  const [isEvidenceModalOpen, setIsEvidenceModalOpen] = useState(false);

  const displayVillage = report.villageName
    ? report.villageName.toLowerCase().startsWith("kabupaten") ||
      report.villageName.toLowerCase().startsWith("desa")
      ? report.villageName
      : `Desa ${report.villageName.replace(/^Desa\s+/i, "")}`
    : "Belum tersedia";

  return (
    <>
      <section
        aria-label="Informasi laporan"
        className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#0D1A2D] shadow-[0_1px_3px_rgba(2,16,36,0.04),0_4px_16px_rgba(2,16,36,0.03)] dark:shadow-black/20 p-4 sm:p-5 flex flex-col gap-3.5"
      >
        {/* Single-line Crisp Card Header */}
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-white/10">
          <div className="flex items-center gap-2 min-w-0">
            <span className="grid size-7 place-items-center rounded-lg bg-navy-primary/8 dark:bg-blue-pale/12 text-navy-primary dark:text-blue-pale shrink-0">
              <FileText className="w-4 h-4" aria-hidden="true" />
            </span>
            <h2 className="text-sm sm:text-[15px] font-bold text-navy-deepest truncate">
              Informasi Laporan
            </h2>
          </div>

          <span className="font-mono text-[11px] font-bold text-navy-primary dark:text-blue-pale bg-canvas dark:bg-white/5 border border-slate-200/70 dark:border-white/10 px-2.5 py-0.5 rounded-full">
            #{report.id}
          </span>
        </div>

        {/* Group 1: Informasi Utama */}
        <div className="space-y-2.5">
          <h3 className="text-[10px] font-bold uppercase tracking-wider text-muted dark:text-[#8FA4BA]">
            Informasi Utama
          </h3>

          <div className="border-l-2 border-navy-primary/35 dark:border-blue-pale/40 pl-3 py-0.5 space-y-1">
            <p className="text-xs sm:text-[13px] font-bold text-navy-deepest leading-snug">
              {report.title}
            </p>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-[#AFC0D4]">
              {report.description
                ? report.description
                : "Tidak ada deskripsi tambahan dari pelapor."}
            </p>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 pt-1 text-xs">
            <div className="min-w-0">
              <dt className="text-[11px] font-medium text-muted dark:text-[#8FA4BA]">
                Pelapor
              </dt>
              <dd className="mt-0.5 font-semibold text-navy-deepest truncate">
                {report.reporterName || "Belum tersedia"}
              </dd>
              {report.reporterEmail && (
                <dd className="text-[11px] text-muted dark:text-[#8FA4BA] truncate">
                  {report.reporterEmail}
                </dd>
              )}
            </div>

            <div className="min-w-0">
              <dt className="text-[11px] font-medium text-muted dark:text-[#8FA4BA]">
                Tanggal Dibuat
              </dt>
              <dd className="mt-0.5 font-semibold text-navy-deepest tabular-nums">
                {formatIndoDateTime(report.createdAt)}
              </dd>
              {report.updatedAt && (
                <dd className="text-[11px] text-muted dark:text-[#8FA4BA] tabular-nums">
                  Diperbarui {formatIndoDateTime(report.updatedAt)}
                </dd>
              )}
            </div>
          </dl>
        </div>

        {/* Group 2: Informasi Administratif */}
        <div className="space-y-2.5 border-t border-slate-100 dark:border-white/10 pt-3">
          <h3 className="text-[10px] font-bold uppercase tracking-wider text-muted dark:text-[#8FA4BA]">
            Informasi Administratif
          </h3>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2.5 text-xs">
            <div className="min-w-0">
              <dt className="text-[11px] font-medium text-muted dark:text-[#8FA4BA]">
                Wilayah
              </dt>
              <dd className="mt-0.5 font-semibold text-navy-deepest truncate">
                {displayVillage}
              </dd>
            </div>

            <div className="min-w-0">
              <dt className="text-[11px] font-medium text-muted dark:text-[#8FA4BA]">
                Jenis Jalan
              </dt>
              <dd className="mt-0.5 font-semibold text-navy-deepest truncate">
                {formatRoadType(report.roadAuthority)}
              </dd>
            </div>

            <div className="min-w-0">
              <dt className="text-[11px] font-medium text-muted dark:text-[#8FA4BA]">
                Kewenangan Jalan
              </dt>
              <dd className="mt-0.5 font-semibold text-navy-deepest truncate">
                {formatRoadAuthority(report.roadAuthority)}
              </dd>
            </div>

            <div className="min-w-0">
              <dt className="text-[11px] font-medium text-muted dark:text-[#8FA4BA]">
                Jenis Kerusakan
              </dt>
              <dd className="mt-0.5 font-semibold text-navy-deepest truncate">
                {report.damageType || "Belum tersedia"}
              </dd>
            </div>

            <div className="min-w-0">
              <dt className="text-[11px] font-medium text-muted dark:text-[#8FA4BA]">
                Status Terkini
              </dt>
              <dd className="mt-1">
                <StatusBadge
                  status={report.status}
                  className="py-0.5 px-2.5 text-[11px]"
                />
              </dd>
            </div>

            <div className="min-w-0">
              <dt className="text-[11px] font-medium text-muted dark:text-[#8FA4BA] flex items-center gap-1">
                <UserCheck
                  className="w-3 h-3 text-blue-medium shrink-0"
                  aria-hidden="true"
                />
                <span>Petugas Ditugaskan</span>
              </dt>
              <dd className="mt-0.5 font-semibold text-navy-deepest truncate">
                {report.assignedTo || "Belum ditugaskan"}
              </dd>
            </div>
          </dl>
        </div>

        {/* Handling Note (if present) */}
        {report.handlingNote && (
          <div className="rounded-xl bg-canvas/75 dark:bg-white/4 px-3 py-2.5 space-y-1 border border-slate-200/60 dark:border-white/8">
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted dark:text-[#8FA4BA] flex items-center gap-1.5">
              <Shield
                className="w-3 h-3 text-navy-primary dark:text-blue-pale"
                aria-hidden="true"
              />
              <span>
                {report.status.toLowerCase() === "ditolak"
                  ? "Alasan Penolakan Laporan"
                  : "Catatan Penanganan Terkini"}
              </span>
            </span>
            <p className="text-xs text-navy-deepest dark:text-[#AFC0D4] leading-relaxed">
              {report.handlingNote}
            </p>
          </div>
        )}

        {/* Repair Evidence Photo (if present) */}
        {report.repairEvidenceUrl && (
          <div className="flex flex-col gap-2 rounded-xl border border-emerald-500/25 dark:border-emerald-900/40 bg-emerald-50/35 dark:bg-emerald-950/20 p-2.5">
            <div className="flex items-center justify-between gap-2 px-0.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-status-selesai">
                Foto Bukti Perbaikan
              </span>
              <button
                type="button"
                onClick={() => setIsEvidenceModalOpen(true)}
                aria-haspopup="dialog"
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-status-selesai hover:underline cursor-pointer"
              >
                <Maximize2 className="w-3 h-3" aria-hidden="true" />
                <span>Perbesar</span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => setIsEvidenceModalOpen(true)}
              className="relative w-full h-36 cursor-zoom-in group rounded-lg overflow-hidden bg-slate-950 border border-emerald-500/20 flex items-center justify-center"
              aria-label="Perbesar foto bukti perbaikan"
            >
              <img
                src={report.repairEvidenceUrl}
                alt="Bukti penanganan jalan"
                className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-102"
                loading="lazy"
              />
            </button>
          </div>
        )}
      </section>

      {isEvidenceModalOpen && report.repairEvidenceUrl && (
        <ReportPhotoViewer
          key={report.repairEvidenceUrl}
          src={report.repairEvidenceUrl}
          title="Foto Bukti Penyelesaian Penanganan"
          subtitle="Bukti resmi penanganan kerusakan jalan oleh petugas"
          alt="Bukti penanganan resolusi penuh"
          onClose={() => setIsEvidenceModalOpen(false)}
        />
      )}
    </>
  );
}

export default ReportInformationCard;
