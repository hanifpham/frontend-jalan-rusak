import React from "react";
import { History, ArrowRight, UserCheck, AlertCircle, RefreshCw } from "lucide-react";
import { useAdminReportStatusHistory } from "@/features/admin-pemdes/api/useAdminPemdesData";
import { StatusBadge, type StatusType } from "@/components/ui/Badge";

export interface ReportStatusHistoryCardProps {
  reportId: number | string;
}

/**
 * Format ISO datetime into Indonesian locale e.g. "24 Jun 2026 • 14:20 WIB"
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

function formatRoleLabel(role?: string): string {
  switch ((role || "").toLowerCase()) {
    case "admin_pemdes":
      return "Admin Pemdes";
    case "admin_pu":
      return "Admin Dinas PUPR";
    case "super_admin":
      return "Superadmin";
    case "warga":
      return "Warga";
    default:
      return role || "Petugas";
  }
}

export function ReportStatusHistoryCard({
  reportId,
}: ReportStatusHistoryCardProps): React.JSX.Element {
  const { data: historyList, isLoading, error, refetch } =
    useAdminReportStatusHistory(reportId);

  return (
    <div className="bg-white dark:bg-[#0D1A2D] rounded-card border border-blue-pale/40 dark:border-[rgba(193,232,255,0.12)] shadow-sm p-6 flex flex-col gap-4">
      {/* Header: History Icon + Title & Audit Pill */}
      <div className="flex items-center justify-between border-b border-gray-100 dark:border-white/10 pb-4">
        <div className="flex items-center gap-2">
          <History
            className="w-5 h-5 text-navy-primary dark:text-blue-pale"
            aria-hidden="true"
          />
          <h2 className="text-[17px] font-bold text-navy-deepest">
            Riwayat Perubahan Status
          </h2>
        </div>

        <span
          className="inline-flex items-center gap-1 bg-canvas dark:bg-[#12233A] text-navy-primary dark:text-blue-pale border border-blue-pale/40 dark:border-white/10 px-3 py-1 rounded-full text-[11px] font-bold select-none"
          title="Jejak Audit Resmi"
        >
          Audit Trail
        </span>
      </div>

      {/* Loading State Skeleton */}
      {isLoading && (
        <div className="flex flex-col gap-4 py-2 animate-pulse" aria-busy="true">
          {[1, 2].map((i) => (
            <div key={i} className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-gray-200 dark:bg-white/10 shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-48 bg-gray-200 dark:bg-white/10 rounded" />
                <div className="h-3 w-32 bg-gray-150 dark:bg-white/5 rounded" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Error State */}
      {error && !isLoading && (
        <div className="p-4 rounded-2xl bg-red-50/70 dark:bg-red-950/20 border border-red-200 dark:border-red-900/40 flex items-center justify-between gap-3 text-xs text-severity-berat">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>Gagal memuat riwayat status laporan.</span>
          </div>
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex items-center gap-1 font-semibold hover:underline cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Coba Lagi</span>
          </button>
        </div>
      )}

      {/* Empty State (Legacy Report without recorded transitions) */}
      {!isLoading && !error && (!historyList || historyList.length === 0) && (
        <div className="p-5 rounded-2xl bg-canvas/60 dark:bg-[#12233A] border border-blue-pale/40 dark:border-white/10 flex flex-col items-center justify-center text-center gap-2">
          <div className="w-10 h-10 rounded-full bg-blue-pale/30 dark:bg-white/10 text-navy-primary dark:text-blue-pale flex items-center justify-center">
            <History className="w-5 h-5 opacity-70" />
          </div>
          <p className="text-[13px] font-bold text-navy-deepest">
            Belum Ada Riwayat Perubahan Status
          </p>
          <p className="text-[12px] text-muted dark:text-[#AFC0D4] max-w-sm leading-relaxed">
            Laporan ini belum memiliki catatan transisi status operasional, atau dibuat sebelum sistem audit status diaktifkan.
          </p>
        </div>
      )}

      {/* Chronological Vertical Timeline */}
      {!isLoading && !error && historyList && historyList.length > 0 && (
        <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-3 before:bottom-3 before:w-0.5 before:bg-blue-pale/50 dark:before:bg-white/10">
          {historyList.map((item, index) => (
            <div key={item.id || index} className="relative group">
              {/* Timeline Bullet Point */}
              <div className="absolute -left-6 top-1.5 w-5 h-5 rounded-full border-2 border-white dark:border-[#0D1A2D] bg-navy-primary dark:bg-blue-pale shadow-xs flex items-center justify-center">
                <span className="w-1.5 h-1.5 rounded-full bg-white dark:bg-[#0D1A2D]" />
              </div>

              {/* Timeline Item Box */}
              <div className="flex flex-col gap-2 p-3.5 rounded-2xl bg-canvas/60 dark:bg-[#12233A] border border-blue-pale/40 dark:border-white/10 transition-colors">
                {/* Row 1: Transition Badges + Timestamp */}
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-1.5">
                    <StatusBadge status={item.status_lama as StatusType} />
                    <ArrowRight className="w-3 h-3 text-muted dark:text-[#8FA4BA]" />
                    <StatusBadge status={item.status_baru as StatusType} />
                  </div>

                  <span className="text-[11px] text-muted dark:text-[#8FA4BA] font-medium">
                    {formatIndoDateTime(item.created_at)}
                  </span>
                </div>

                {/* Row 2: Actor Info & Role Badge */}
                <div className="flex items-center gap-2 text-xs pt-0.5">
                  <UserCheck className="w-3.5 h-3.5 text-navy-primary dark:text-blue-pale shrink-0" />
                  <span className="font-semibold text-navy-deepest truncate">
                    {item.user?.name || "Petugas Verifikator"}
                  </span>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-pale/30 dark:bg-white/10 text-navy-primary dark:text-blue-pale border border-blue-pale/40 dark:border-white/10">
                    {formatRoleLabel(item.role)}
                  </span>
                </div>

                {/* Row 3: Change Note (if provided) */}
                {item.catatan && (
                  <div className="mt-1 p-2.5 rounded-xl bg-white dark:bg-[#0D1A2D] border border-blue-pale/30 dark:border-white/10 text-[12px] text-navy-deepest dark:text-[#AFC0D4] leading-relaxed italic">
                    &ldquo;{item.catatan}&rdquo;
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default ReportStatusHistoryCard;
