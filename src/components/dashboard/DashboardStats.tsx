import React from "react";
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Clock,
  HardHat,
  Hourglass,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { useAdminSeverityStats } from "@/features/admin-pemdes/api/useAdminPemdesData";
import { severityLabels } from "@/features/admin-pemdes/api/reportSeverity";
import { type SeverityFilter } from "@/types/domain";

export interface DashboardStatsData {
  total_laporan: number;
  total_menunggu: number;
  total_proses: number;
  total_selesai: number;
  total_ditolak?: number;
}

export interface DashboardStatsProps {
  stats?: DashboardStatsData | null;
  isLoading?: boolean;
}

const statusMetrics = [
  {
    field: "total_menunggu",
    label: "Menunggu",
    tooltip: "Menunggu Penanganan",
    icon: Hourglass,
    colors: "bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-200",
  },
  {
    field: "total_proses",
    label: "Sedang Ditangani",
    tooltip: "Sedang Ditangani",
    icon: HardHat,
    colors: "bg-blue-50 text-blue-800 dark:bg-blue-950/40 dark:text-blue-pale",
  },
  {
    field: "total_selesai",
    label: "Selesai",
    tooltip: "Selesai",
    icon: CheckCircle2,
    colors: "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200",
  },
  {
    field: "total_ditolak",
    label: "Ditolak",
    tooltip: "Ditolak",
    icon: XCircle,
    colors: "bg-red-50 text-red-800 dark:bg-red-950/40 dark:text-red-200",
  },
] as const;

type OfficialSeverityBucket = Exclude<SeverityFilter, "all">;

const severityCardStyles: Record<
  OfficialSeverityBucket,
  {
    label: string;
    icon: LucideIcon;
    cardBg: string;
    iconBg: string;
    badgeBg: string;
    dotColor: string;
    barColor: string;
    labelColor: string;
  }
> = {
  belum_dinilai: {
    label: severityLabels.belum_dinilai,
    icon: Clock,
    cardBg:
      "border-slate-200/70 bg-slate-50/75 hover:border-slate-300/80 dark:border-white/10 dark:bg-white/4 dark:hover:border-white/20",
    iconBg:
      "bg-slate-200/75 text-slate-600 dark:bg-white/10 dark:text-slate-300",
    badgeBg:
      "bg-slate-200/70 text-slate-700 dark:bg-white/10 dark:text-slate-200",
    dotColor: "bg-slate-400 dark:bg-slate-400",
    barColor: "bg-slate-400 dark:bg-slate-500",
    labelColor: "text-slate-600 dark:text-slate-300",
  },
  ringan: {
    label: severityLabels.ringan,
    icon: Activity,
    cardBg:
      "border-emerald-200/60 bg-emerald-50/55 hover:border-emerald-300/80 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:hover:border-emerald-800/60",
    iconBg:
      "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300",
    badgeBg:
      "bg-emerald-100/90 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-200",
    dotColor: "bg-status-selesai",
    barColor: "bg-status-selesai",
    labelColor: "text-emerald-800 dark:text-emerald-200",
  },
  sedang: {
    label: severityLabels.sedang,
    icon: AlertCircle,
    cardBg:
      "border-amber-200/60 bg-amber-50/55 hover:border-amber-300/80 dark:border-amber-900/40 dark:bg-amber-950/20 dark:hover:border-amber-800/60",
    iconBg:
      "bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300",
    badgeBg:
      "bg-amber-100/90 text-amber-800 dark:bg-amber-950/70 dark:text-amber-200",
    dotColor: "bg-severity-sedang",
    barColor: "bg-severity-sedang",
    labelColor: "text-amber-800 dark:text-amber-200",
  },
  berat: {
    label: severityLabels.berat,
    icon: AlertTriangle,
    cardBg:
      "border-red-200/60 bg-red-50/55 hover:border-red-300/80 dark:border-red-900/40 dark:bg-red-950/20 dark:hover:border-red-800/60",
    iconBg:
      "bg-red-100 text-severity-berat dark:bg-red-950/70 dark:text-red-300",
    badgeBg:
      "bg-red-100/90 text-red-800 dark:bg-red-950/70 dark:text-red-200",
    dotColor: "bg-severity-berat",
    barColor: "bg-severity-berat",
    labelColor: "text-red-800 dark:text-red-200",
  },
};

export function DashboardStats({
  stats,
  isLoading = false,
}: DashboardStatsProps): React.JSX.Element {
  const total = stats?.total_laporan ?? 0;
  const severityStats = useAdminSeverityStats();

  const severityItems = severityStats.data ?? [];
  const severityTotal = severityItems.reduce((sum, item) => sum + item.count, 0);
  const verifiedTotal = severityItems.reduce(
    (sum, item) => (item.severity === "belum_dinilai" ? sum : sum + item.count),
    0,
  );

  return (
    <div className="@container">
      <div
        className="grid grid-cols-1 gap-4 @min-[23rem]:grid-cols-2 @min-[36rem]:grid-cols-3 @min-[60rem]:grid-cols-5"
        aria-busy={isLoading}
      >
        <div className="relative flex min-w-0 flex-col gap-3 overflow-hidden rounded-card border border-transparent bg-navy-primary p-4 text-white shadow-[0_8px_24px_rgba(5,38,89,0.18)] @min-[23rem]:col-span-2 @min-[60rem]:col-span-1 dark:border-white/10 dark:bg-[#001234] dark:shadow-black/40">
          <div className="pointer-events-none absolute -right-4 -top-4 size-28 rounded-full bg-white/5" />
          <div className="flex min-h-8 items-center justify-between gap-2">
            <span className="truncate whitespace-nowrap text-[11px] font-bold uppercase leading-4 tracking-wide text-slate-300 dark:text-[#AFC0D4]">
              Total Laporan
            </span>
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white/10 text-slate-200">
              <BarChart3 className="size-4" aria-hidden="true" />
            </span>
          </div>

          <div className="min-h-10 text-4xl font-extrabold tracking-tight tabular-nums">
            {isLoading ? (
              <span aria-hidden="true" className="block h-10 w-16 animate-pulse rounded bg-white/10" />
            ) : (
              total
            )}
          </div>

          <div className="mt-auto flex min-h-6 items-center gap-1.5 text-xs font-semibold text-blue-pale">
            <TrendingUp className="size-4 shrink-0" aria-hidden="true" />
            <span className="truncate whitespace-nowrap">Laporan terdaftar</span>
          </div>
        </div>

        {statusMetrics.map(({ field, label, tooltip, icon: Icon, colors }) => {
          const count = stats?.[field] ?? 0;
          const percentage = total > 0 ? Math.round((count / total) * 100) : 0;

          return (
            <div
              key={field}
              className="flex min-w-0 flex-col gap-3 rounded-card border border-slate-100 bg-white p-4 shadow-[0_4px_20px_rgba(0,18,52,0.04)] transition-shadow hover:shadow-md dark:border-white/10 dark:bg-[#0D1A2D] dark:shadow-black/20"
            >
              <div className="flex min-h-8 items-center justify-between gap-2">
                <span
                  title={tooltip}
                  className="truncate whitespace-nowrap text-[11px] font-bold uppercase leading-4 tracking-wide text-slate-500 dark:text-[#8FA4BA]"
                >
                  {label}
                </span>
                <span className={`grid size-8 shrink-0 place-items-center rounded-full ${colors}`}>
                  <Icon className="size-4" aria-hidden="true" />
                </span>
              </div>

              <div className="min-h-10 text-4xl font-extrabold tracking-tight text-navy-deepest tabular-nums">
                {isLoading ? (
                  <span aria-hidden="true" className="block h-10 w-14 animate-pulse rounded bg-slate-100 dark:bg-white/10" />
                ) : (
                  count
                )}
              </div>

              {isLoading ? (
                <span aria-hidden="true" className="mt-auto h-6 w-24 animate-pulse rounded-full bg-slate-100 dark:bg-white/10" />
              ) : (
                <span className={`mt-auto inline-flex min-h-6 w-fit items-center rounded-full px-2.5 text-xs font-semibold whitespace-nowrap tabular-nums ${colors}`}>
                  {percentage}% dari total
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* Distribusi Keparahan Resmi */}
      <section
        aria-label="Statistik keparahan resmi"
        className="mt-5 rounded-card border border-slate-100 bg-white p-5 shadow-[0_4px_20px_rgba(0,18,52,0.04)] sm:p-6 dark:border-white/10 dark:bg-[#0D1A2D] dark:shadow-black/20"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-navy-primary/8 text-navy-primary dark:bg-blue-pale/10 dark:text-blue-pale">
              <ShieldCheck className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="text-base font-bold tracking-tight text-navy-deepest">
                Keparahan Resmi
              </h2>
              <p className="text-xs text-muted dark:text-[#8FA4BA]">
                Sebaran tingkat kerusakan jalan berdasarkan verifikasi resmi admin
              </p>
            </div>
          </div>

          {!severityStats.isPending && !severityStats.isError && (
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-slate-200/80 bg-canvas px-3.5 py-1.5 text-xs font-semibold text-navy-deepest tabular-nums dark:border-white/10 dark:bg-white/5">
              <span
                className={`size-2 rounded-full ${verifiedTotal > 0 ? "bg-status-selesai" : "bg-slate-400"}`}
                aria-hidden="true"
              />
              <span>
                {verifiedTotal.toLocaleString("id-ID")} dari{" "}
                {severityTotal.toLocaleString("id-ID")} terverifikasi
              </span>
            </div>
          )}
        </div>

        {severityStats.isPending ? (
          <div className="mt-5 space-y-4" role="status" aria-live="polite">
            <span className="sr-only">Memuat statistik keparahan…</span>
            <div className="h-2.5 w-full animate-pulse rounded-full bg-slate-100 dark:bg-white/10" />
            <div className="grid grid-cols-1 gap-3 @min-[23rem]:grid-cols-2 @min-[47rem]:grid-cols-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  className="h-28 animate-pulse rounded-2xl border border-slate-100 bg-slate-50/80 p-4 dark:border-white/10 dark:bg-white/5"
                />
              ))}
            </div>
          </div>
        ) : severityStats.isError ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200/80 bg-red-50/70 px-4 py-3 text-xs font-medium text-red-700 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-300">
            <p role="alert">{severityStats.error.message}</p>
            <button
              type="button"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-severity-berat px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-red-700"
              onClick={() => void severityStats.refetch()}
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              <span>Coba lagi</span>
            </button>
          </div>
        ) : (
          <>
            {/* Segmented proportion bar */}
            <div
              className="mt-5 flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-white/10"
              aria-hidden="true"
            >
              {severityTotal > 0 &&
                severityItems.map(({ severity, count }) => {
                  if (count <= 0) return null;
                  const style = severityCardStyles[severity];
                  const widthPct = (count / severityTotal) * 100;
                  return (
                    <div
                      key={severity}
                      title={`${style.label}: ${count.toLocaleString("id-ID")} (${Math.round(widthPct)}%)`}
                      className={`h-full transition-all duration-500 first:rounded-l-full last:rounded-r-full ${style.barColor}`}
                      style={{ width: `${widthPct}%` }}
                    />
                  );
                })}
            </div>

            {/* 4 Severity Breakdown Tiles */}
            <dl className="mt-4 grid grid-cols-1 gap-3 @min-[23rem]:grid-cols-2 @min-[47rem]:grid-cols-4">
              {severityItems.map(({ severity, count }) => {
                const style = severityCardStyles[severity];
                const Icon = style.icon;
                const pct =
                  severityTotal > 0 ? Math.round((count / severityTotal) * 100) : 0;

                return (
                  <div
                    key={severity}
                    className={`flex min-w-0 flex-col justify-between gap-3 rounded-2xl border p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xs ${style.cardBg}`}
                  >
                    <dt className="flex items-center justify-between gap-2">
                      <span className="flex min-w-0 items-center gap-1.5">
                        <span
                          className={`size-2 shrink-0 rounded-full ${style.dotColor}`}
                          aria-hidden="true"
                        />
                        <span
                          title={style.label}
                          className={`truncate whitespace-nowrap text-xs font-semibold ${style.labelColor}`}
                        >
                          {style.label}
                        </span>
                      </span>
                      <span
                        className={`grid size-8 shrink-0 place-items-center rounded-full ${style.iconBg}`}
                      >
                        <Icon className="size-4" aria-hidden="true" />
                      </span>
                    </dt>

                    <dd className="flex items-end justify-between gap-2">
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-2xl font-extrabold tracking-tight text-navy-deepest tabular-nums">
                          {count.toLocaleString("id-ID")}
                        </span>
                        <span className="text-xs font-medium text-muted dark:text-[#8FA4BA]">
                          laporan
                        </span>
                      </div>
                      <span
                        className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold tabular-nums ${style.badgeBg}`}
                      >
                        {pct}%
                      </span>
                    </dd>

                    <div
                      className="h-1.5 w-full overflow-hidden rounded-full bg-slate-900/6 dark:bg-white/10"
                      aria-hidden="true"
                    >
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${style.barColor}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </dl>
          </>
        )}
      </section>
    </div>
  );
}
