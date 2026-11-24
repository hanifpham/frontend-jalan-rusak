import React from "react";
import { useNavigate } from "react-router-dom";
import { AlertTriangle, ArrowRight, CheckSquare } from "lucide-react";
import { type Report, type Severity } from "@/types/domain";
import { PriorityBadge } from "@/components/ui/Badge";
import { useAuth } from "@/features/auth/useAuth";

export function compareReportsByPriority(a: Report, b: Report): number {
  const getSevRank = (sev?: string) => {
    const s = (sev || "belum_dinilai").toLowerCase();
    if (s === "berat") return 1;
    if (s === "belum_dinilai") return 2;
    if (s === "sedang") return 3;
    if (s === "ringan") return 4;
    return 5;
  };

  const rankA = getSevRank(a.severity);
  const rankB = getSevRank(b.severity);
  if (rankA !== rankB) {
    return rankA - rankB;
  }

  // Same priority: older creation date first (ASC)
  const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
  const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
  if (timeA !== timeB) {
    return timeA - timeB;
  }

  // Deterministic tie-breaker: ID ASC
  return (a.id || 0) - (b.id || 0);
}

const prioritySeverityStyles: Record<
  Severity,
  { iconBg: string; iconText: string; badge: string; label: string }
> = {
  berat: {
    iconBg: "bg-red-100 dark:bg-red-950/50",
    iconText: "text-severity-berat",
    badge:
      "bg-red-50 dark:bg-red-950/40 text-severity-berat border-red-200/50 dark:border-red-900/40",
    label: "Berat",
  },
  sedang: {
    iconBg: "bg-amber-100 dark:bg-amber-950/50",
    iconText: "text-severity-sedang",
    badge:
      "bg-amber-50 dark:bg-amber-950/40 text-severity-sedang border-amber-200/50 dark:border-amber-900/40",
    label: "Sedang",
  },
  ringan: {
    iconBg: "bg-emerald-100 dark:bg-emerald-950/50",
    iconText: "text-status-selesai dark:text-emerald-400",
    badge:
      "bg-emerald-50 dark:bg-emerald-950/40 text-status-selesai dark:text-emerald-400 border-emerald-200/50 dark:border-emerald-900/40",
    label: "Ringan",
  },
  belum_dinilai: {
    iconBg: "bg-slate-100 dark:bg-white/10",
    iconText: "text-slate-500 dark:text-slate-400",
    badge:
      "bg-slate-50 dark:bg-white/5 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10",
    label: "Belum Dinilai",
  },
};

export interface PriorityReportsCardProps {
  reports?: Report[] | null;
  isLoading?: boolean;
  onViewAll?: () => void;
  onFollowUp?: () => void;
  onDetailClick?: (reportId: number) => void;
}

export function PriorityReportsCard({
  reports = null,
  isLoading = false,
  onViewAll,
  onFollowUp,
  onDetailClick,
}: PriorityReportsCardProps): React.JSX.Element {
  const navigate = useNavigate();
  const { role } = useAuth();

  // Filter only active reports: status === "menunggu" || status === "proses"
  // Selesai and ditolak are strictly excluded.
  const activeReports = (reports || []).filter(
    (r) => r.status === "menunggu" || r.status === "proses"
  );

  // Remove potential duplicates by ID
  const seenIds = new Set<number>();
  const uniqueActiveReports: Report[] = [];
  for (const item of activeReports) {
    if (!seenIds.has(item.id)) {
      seenIds.add(item.id);
      uniqueActiveReports.push(item);
    }
  }

  // Sort by priority rules: Berat (1) -> Belum Dinilai (2) -> Sedang (3) -> Ringan (4)
  // Tie-breaker: older createdAt first, then ID ASC
  const urgentReports = uniqueActiveReports
    .sort(compareReportsByPriority)
    .slice(0, 3);

  const hasUrgent = urgentReports.length > 0;

  return (
    <div className="bg-white dark:bg-[#0D1A2D] rounded-card p-6 shadow-[0_4px_20px_rgba(0,18,52,0.04)] dark:shadow-black/20 border border-slate-100 dark:border-white/10 flex flex-col justify-between">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-navy-deepest">
              Perlu Tindakan
            </h2>
            <span
              className="w-2 h-2 rounded-full bg-severity-berat animate-pulse"
              aria-hidden="true"
            />
          </div>
          <p className="text-xs text-slate-500 dark:text-[#8FA4BA]">
            Laporan yang perlu segera diperhatikan.
          </p>
        </div>

        <button
          type="button"
          onClick={onViewAll}
          className="text-xs font-bold text-navy-primary dark:text-[#5483B3] hover:underline flex items-center gap-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-medium rounded"
        >
          <span>Lihat Semua</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* 3 Urgent Items List */}
      <div className="flex flex-col gap-3 my-1">
        {isLoading ? (
          [1, 2, 3].map((idx) => (
            <div
              key={`priority-skel-${idx}`}
              className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#07111F] border border-slate-100 dark:border-white/10 flex items-center justify-between gap-3 animate-pulse"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-9 h-9 rounded-full bg-slate-200 dark:bg-white/10 shrink-0 mt-0.5" />
                <div className="space-y-1.5 flex-1 min-w-32">
                  <div className="h-3.5 bg-slate-200 dark:bg-white/10 rounded w-40" />
                  <div className="h-2.5 bg-slate-100 dark:bg-white/5 rounded w-24" />
                </div>
              </div>
              <div className="h-6 w-20 bg-slate-200 dark:bg-white/10 rounded-full shrink-0" />
            </div>
          ))
        ) : hasUrgent ? (
          urgentReports.map((item) => {
            const normalizedSeverity = (item.severity?.toLowerCase() ||
              "belum_dinilai") as Severity;
            const sevConfig =
              prioritySeverityStyles[normalizedSeverity] ||
              prioritySeverityStyles.belum_dinilai;
            const dateStr = item.createdAt
              ? new Date(item.createdAt).toLocaleDateString("id-ID", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })
              : "—";

            return (
              <div
                key={item.id}
                onClick={() => {
                  if (item.id) {
                    if (onDetailClick) {
                      onDetailClick(item.id);
                    } else {
                      const targetPath =
                        role === "super_admin"
                          ? `/superadmin/laporan/${item.id}`
                          : role === "admin_pu"
                            ? `/pu/laporan/${item.id}`
                            : `/pemdes/laporan/${item.id}`;
                      navigate(targetPath);
                    }
                  }
                }}
                className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#07111F] hover:bg-blue-50/40 dark:hover:bg-white/4 border border-slate-100 dark:border-white/10 hover:border-blue-pale dark:hover:border-white/20 transition-all flex items-center justify-between gap-3 group cursor-pointer"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${sevConfig.iconBg} ${sevConfig.iconText}`}
                  >
                    <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                  </div>

                  <div className="min-w-0">
                    <h3 className="text-xs sm:text-sm font-bold text-navy-deepest truncate group-hover:text-navy-primary dark:group-hover:text-[#5483B3] transition-colors">
                      {item.title}
                    </h3>
                    <div className="flex items-center gap-2 mt-1 flex-wrap text-[11px]">
                      <span
                        className={`px-2 py-0.5 rounded-full font-semibold border ${sevConfig.badge}`}
                      >
                        {sevConfig.label}
                      </span>
                      <span className="text-slate-300 dark:text-white/20">
                        •
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full font-semibold ${
                          item.status === "menunggu"
                            ? "bg-amber-50 dark:bg-amber-950/40 text-status-menunggu"
                            : "bg-blue-50 dark:bg-blue-950/40 text-status-proses"
                        }`}
                      >
                        {item.status === "menunggu" ? "Menunggu" : "Proses"}
                      </span>
                      <span className="text-slate-300 dark:text-white/20">
                        •
                      </span>
                      <span className="text-slate-400 dark:text-[#8FA4BA]">
                        {dateStr}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  <PriorityBadge severity={item.severity} status={item.status} />
                </div>
              </div>
            );
          })
        ) : (
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#07111F] border border-slate-100 dark:border-white/10 text-center py-7">
            <p className="text-xs font-semibold text-navy-deepest">
              Tidak ada laporan darurat saat ini
            </p>
            <p className="text-[11px] text-slate-400 dark:text-[#8FA4BA] mt-0.5">
              Semua laporan kerusakan jalan berada dalam status aman atau telah
              ditangani.
            </p>
          </div>
        )}
      </div>

      {/* Bottom Action CTA */}
      <div className="pt-2">
        <button
          type="button"
          onClick={onFollowUp}
          className="inline-flex items-center justify-center gap-1.5 w-full py-2.5 rounded-full bg-navy-primary dark:bg-[#001234] dark:border dark:border-white/20 hover:bg-navy-deepest text-white text-xs font-bold transition-all shadow-sm cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-medium"
        >
          <CheckSquare className="w-4 h-4" aria-hidden="true" />
          <span>Tindak Lanjuti Laporan Prioritas</span>
        </button>
      </div>
    </div>
  );
}
