import React from "react";
import {
  History,
  ArrowRight,
  UserCheck,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { useAdminReportStatusHistory } from "@/features/admin-pemdes/api/useAdminPemdesData";
import { StatusBadge, type StatusType } from "@/components/ui/Badge";

export interface ReportStatusHistoryCardProps {
  reportId: number | string;
  currentAssignedTo?: string;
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

function getStatusDotColor(status?: string): string {
  switch ((status || "").toLowerCase()) {
    case "selesai":
      return "bg-status-selesai";
    case "proses":
      return "bg-status-proses";
    case "ditolak":
      return "bg-severity-berat";
    default:
      return "bg-status-menunggu";
  }
}

export function ReportStatusHistoryCard({
  reportId,
  currentAssignedTo,
}: ReportStatusHistoryCardProps): React.JSX.Element {
  const {
    data: historyList,
    isLoading,
    error,
    refetch,
  } = useAdminReportStatusHistory(reportId);

  return (
    <section
      aria-label="Riwayat perubahan status"
      className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#0D1A2D] shadow-[0_1px_3px_rgba(2,16,36,0.04),0_4px_16px_rgba(2,16,36,0.03)] dark:shadow-black/20 p-4 sm:p-5 flex flex-col gap-3"
    >
      {/* Single-line Crisp Header */}
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-white/10">
        <div className="flex items-center gap-2 min-w-0">
          <span className="grid size-7 place-items-center rounded-lg bg-navy-primary/8 dark:bg-blue-pale/12 text-navy-primary dark:text-blue-pale shrink-0">
            <History className="w-4 h-4" aria-hidden="true" />
          </span>
          <h2 className="text-sm sm:text-[15px] font-bold text-navy-deepest truncate">
            Riwayat Perubahan Status
          </h2>
        </div>

        {historyList && historyList.length > 0 && (
          <span className="rounded-full bg-canvas dark:bg-white/5 px-2.5 py-0.5 text-[11px] font-semibold text-muted dark:text-[#8FA4BA] tabular-nums shrink-0">
            {historyList.length} catatan
          </span>
        )}
      </div>

      {isLoading && (
        <div className="space-y-2.5 animate-pulse" aria-busy="true">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="space-y-1.5 pl-4 border-l-2 border-slate-200 dark:border-white/10"
            >
              <div className="h-4 w-44 bg-slate-200 dark:bg-white/10 rounded" />
              <div className="h-3 w-32 bg-slate-100 dark:bg-white/5 rounded" />
            </div>
          ))}
        </div>
      )}

      {error && !isLoading && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200/70 dark:border-red-900/40 px-3 py-2 text-xs text-severity-berat dark:text-red-200">
          <div className="flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Gagal memuat riwayat status laporan.</span>
          </div>
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex items-center gap-1 font-semibold hover:underline cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" aria-hidden="true" />
            <span>Coba lagi</span>
          </button>
        </div>
      )}

      {!isLoading && !error && (!historyList || historyList.length === 0) && (
        <p className="rounded-xl bg-canvas/65 dark:bg-white/4 px-3 py-2.5 text-xs text-muted dark:text-[#8FA4BA]">
          Belum ada catatan perubahan status operasional.
        </p>
      )}

      {!isLoading && !error && historyList && historyList.length > 0 && (
        <ol className="relative space-y-3 border-l-2 border-slate-200/80 dark:border-white/10 pl-4 ml-1.5">
          {historyList.map((item, index) => {
            const isLatest = index === historyList.length - 1;
            return (
              <li
                key={item.id || index}
                className="relative min-w-0 wrap-break-word"
              >
                <span
                  aria-hidden="true"
                  className={`absolute -left-5.25 top-1 size-2.5 rounded-full ring-3 ring-white dark:ring-[#0D1A2D] ${getStatusDotColor(item.status_baru)}`}
                />

                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <StatusBadge
                      status={item.status_lama as StatusType}
                      className="px-2 py-0.5 text-[10px]"
                    />
                    <ArrowRight
                      className="w-3 h-3 text-muted dark:text-[#8FA4BA]"
                      aria-hidden="true"
                    />
                    <StatusBadge
                      status={item.status_baru as StatusType}
                      className="px-2 py-0.5 text-[10px]"
                    />
                  </div>
                  <time
                    dateTime={item.created_at}
                    className="text-[11px] text-muted dark:text-[#8FA4BA] tabular-nums"
                  >
                    {formatIndoDateTime(item.created_at)}
                  </time>
                </div>

                <p className="mt-1 text-[11px] text-muted dark:text-[#8FA4BA]">
                  <span className="font-semibold text-navy-deepest">
                    {item.user?.name || "Petugas Verifikator"}
                  </span>{" "}
                  · {formatRoleLabel(item.role)}
                </p>

                {isLatest && currentAssignedTo && (
                  <p className="mt-1 flex items-center gap-1 text-[11px] font-medium text-navy-primary dark:text-blue-pale">
                    <UserCheck className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>Petugas: {currentAssignedTo}</span>
                  </p>
                )}

                {item.catatan && (
                  <p className="mt-1.5 rounded-lg bg-canvas/70 dark:bg-white/4 px-2.5 py-1.5 text-xs text-slate-600 dark:text-[#AFC0D4] leading-relaxed">
                    {item.catatan}
                  </p>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

export default ReportStatusHistoryCard;
