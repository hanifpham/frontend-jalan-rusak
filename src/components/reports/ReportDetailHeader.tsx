import React from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Calendar, MapPin } from "lucide-react";
import {
  type ReportStatus,
  type Severity,
  type SeverityVerificationStatus,
} from "@/types/domain";
import {
  PriorityBadge,
  SeverityBadge,
  StatusBadge,
  getOperationalPriority,
} from "@/components/ui/Badge";
import { AuthorityBadge } from "@/components/ui/AuthorityBadge";

export interface ReportDetailHeaderProps {
  reportId: number | string;
  reportTitle?: string;
  createdAt?: string;
  villageName?: string;
  status: ReportStatus;
  severity: Severity | null;
  severityVerificationStatus: SeverityVerificationStatus | null;
  priorityScore?: number;
  backPath?: string;
  subtitle?: string;
  roadAuthority?: string;
}

function formatShortDateTime(dateStr?: string): string | null {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return null;
  const dateFormatted = d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const hours = String(d.getHours()).padStart(2, "0");
  const minutes = String(d.getMinutes()).padStart(2, "0");
  return `${dateFormatted} • ${hours}:${minutes} WIB`;
}

export function ReportDetailHeader({
  reportId,
  reportTitle,
  createdAt,
  villageName,
  status,
  severity,
  severityVerificationStatus,
  priorityScore,
  backPath = "/pemdes/laporan",
  subtitle,
  roadAuthority,
}: ReportDetailHeaderProps): React.JSX.Element {
  const displayVillage = villageName
    ? villageName.toLowerCase().startsWith("kabupaten") ||
      villageName.toLowerCase().startsWith("desa") ||
      villageName.toLowerCase().startsWith("seluruh")
      ? villageName
      : `Desa ${villageName.replace(/^Desa\s+/i, "")}`
    : "Belum tersedia";

  const derivedPriority = getOperationalPriority(
    severity,
    status,
    severityVerificationStatus,
  );
  const hasServerPriorityScore =
    typeof priorityScore === "number" && Number.isFinite(priorityScore);
  const formattedCreatedAt = formatShortDateTime(createdAt);

  return (
    <header className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#0D1A2D] px-4 py-4 sm:px-5 sm:py-4 shadow-[0_1px_3px_rgba(2,16,36,0.04),0_4px_16px_rgba(2,16,36,0.03)] dark:shadow-black/20">
      {/* Row 1: Navigation + Context Metadata */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-slate-100 dark:border-white/10">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <Link
            to={backPath}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/85 dark:border-white/10 bg-canvas/80 dark:bg-white/5 hover:bg-slate-100 dark:hover:bg-white/10 px-3 py-1 text-xs font-semibold text-navy-deepest transition-colors select-none group"
            title="Kembali ke Daftar Laporan"
          >
            <ArrowLeft
              className="w-3.5 h-3.5 text-navy-primary dark:text-blue-pale group-hover:-translate-x-0.5 transition-transform"
              aria-hidden="true"
            />
            <span>Kembali</span>
          </Link>

          <span className="inline-flex items-center rounded-full bg-navy-primary/8 dark:bg-blue-pale/12 px-2.5 py-0.5 font-mono text-xs font-bold text-navy-primary dark:text-blue-pale select-none">
            #RD-{reportId}
          </span>

          <span
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-[#AFC0D4] min-w-0"
            title="Wilayah Administrasi Laporan"
          >
            <MapPin
              className="w-3.5 h-3.5 text-blue-medium shrink-0"
              aria-hidden="true"
            />
            <span className="truncate">{displayVillage}</span>
          </span>

          {roadAuthority && (
            <AuthorityBadge authority={roadAuthority} size="sm" />
          )}
        </div>

        {formattedCreatedAt && (
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted dark:text-[#8FA4BA] tabular-nums">
            <Calendar className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Dilaporkan {formattedCreatedAt}</span>
          </span>
        )}
      </div>

      {/* Row 2: Title (Left) & 3 Clean Non-Redundant Indicators (Right) */}
      <div className="mt-3.5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3.5">
        <div className="min-w-0">
          <h1 className="text-lg sm:text-[22px] font-extrabold text-navy-deepest tracking-tight leading-snug">
            {reportTitle || "Detail Laporan Kerusakan Jalan"}
          </h1>
          {subtitle && (
            <p className="mt-0.5 text-xs text-muted dark:text-[#8FA4BA]">
              {subtitle}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 lg:flex lg:items-center gap-2.5 lg:gap-4 rounded-xl bg-canvas/75 dark:bg-[#07111F]/80 border border-slate-200/70 dark:border-white/10 px-3.5 py-2.5 shrink-0">
          <div className="flex sm:flex-col items-center sm:items-start justify-between gap-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted dark:text-[#8FA4BA]">
              Status
            </span>
            <StatusBadge
              status={status}
              className="py-0.5 px-2.5 text-[11px]"
            />
          </div>

          <span
            className="hidden lg:inline-block h-7 w-px bg-slate-200/90 dark:bg-white/10"
            aria-hidden="true"
          />

          <div className="flex sm:flex-col items-center sm:items-start justify-between gap-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted dark:text-[#8FA4BA]">
              Keparahan Resmi
            </span>
            <SeverityBadge
              severity={severity}
              verificationStatus={severityVerificationStatus}
              title="Keparahan resmi berdasarkan verifikasi admin"
              className="py-0.5 px-2.5 text-[11px]"
            />
          </div>

          <span
            className="hidden lg:inline-block h-7 w-px bg-slate-200/90 dark:bg-white/10"
            aria-hidden="true"
          />

          <div className="flex sm:flex-col items-center sm:items-start justify-between gap-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted dark:text-[#8FA4BA]">
              Prioritas
            </span>
            {hasServerPriorityScore ? (
              <span
                className="inline-flex items-center gap-1.5 rounded-full bg-navy-primary dark:bg-[#5483B3] text-white px-2.5 py-0.5 text-[11px] font-semibold select-none tabular-nums"
                title={`Skor Prioritas Resmi: ${priorityScore.toFixed(1)}`}
              >
                {priorityScore.toFixed(1)}
              </span>
            ) : (
              <PriorityBadge
                severity={severity}
                status={status}
                verificationStatus={severityVerificationStatus}
                variant="detail"
                title={derivedPriority.tooltip}
                className="py-0.5 px-2.5 text-[11px]"
              />
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

export default ReportDetailHeader;
