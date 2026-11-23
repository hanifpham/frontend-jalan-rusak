import React, { useState } from "react";
import { type Report } from "@/types/domain";
import { type BackendTrendItem } from "@/features/admin-pemdes/api/useAdminPemdesData";

export interface ReportTrendCardProps {
  reports?: Report[] | null;
  villageName?: string;
  scopeLabel?: string;
  trendBulanan?: BackendTrendItem[];
  trendMingguan?: BackendTrendItem[];
}

interface MonthStat {
  name: string;
  count: number;
  heightPx: number;
  isPeak: boolean;
  isCurrent: boolean;
}

export function ReportTrendCard({
  reports = null,
  villageName = "Sukamaju",
  scopeLabel,
  trendBulanan,
  trendMingguan,
}: ReportTrendCardProps): React.JSX.Element {
  const [periodType, setPeriodType] = useState<"minggu" | "bulan">("bulan");

  const monthNames = [
    "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
    "Jul", "Agu", "Sep", "Okt", "Nov", "Des"
  ];

  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  // Aggregate actual reports based on active period filter:
  // 1. Prefer verified backend aggregation from GET /api/admin/dashboard (unlimited by pagination)
  // 2. Fall back to client-side trailing window from reports array
  let buckets: { name: string; count: number; isCurrent: boolean }[] = [];

  if (periodType === "bulan") {
    if (trendBulanan && trendBulanan.length === 6) {
      buckets = trendBulanan.map((item) => ({
        name: item.name,
        count: item.count,
        isCurrent: item.is_current,
      }));
    } else {
      buckets = Array.from({ length: 6 }, (_, i) => {
        // Trailing 6 months ending in the current month
        const targetDate = new Date(currentYear, currentMonth - (5 - i), 1);
        const targetMonth = targetDate.getMonth();
        const targetYear = targetDate.getFullYear();
        const count = reports
          ? reports.filter((r) => {
              if (!r.createdAt) return false;
              const date = new Date(r.createdAt);
              return date.getMonth() === targetMonth && date.getFullYear() === targetYear;
            }).length
          : 0;

        return {
          name: monthNames[targetMonth] ?? "",
          count,
          isCurrent: i === 5,
        };
      });
    }
  } else {
    // periodType === "minggu"
    if (trendMingguan && trendMingguan.length === 6) {
      buckets = trendMingguan.map((item) => ({
        name: item.name,
        count: item.count,
        isCurrent: item.is_current,
      }));
    } else {
      // Trailing 6 weekly buckets ending in the current week
      const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000;
      const nowTime = now.getTime();
      buckets = Array.from({ length: 6 }, (_, i) => {
        const minTime = nowTime - (6 - i) * ONE_WEEK_MS;
        const maxTime = nowTime - (5 - i) * ONE_WEEK_MS;
        const count = reports
          ? reports.filter((r) => {
              if (!r.createdAt) return false;
              const time = new Date(r.createdAt).getTime();
              return time >= minTime && time < maxTime;
            }).length
          : 0;

        return {
          name: i === 5 ? "Mg Ini" : `Mg -${5 - i}`,
          count,
          isCurrent: i === 5,
        };
      });
    }
  }

  const counts = buckets.map((b) => b.count);
  const maxCount = Math.max(...counts, 1);
  const maxIdx = counts.indexOf(Math.max(...counts));

  const monthStats: MonthStat[] = buckets.map((item, index) => {
    const heightPx = item.count > 0 ? Math.round((item.count / maxCount) * 110) + 20 : 16;
    return {
      name: item.name,
      count: item.count,
      heightPx,
      isPeak: item.count > 0 && index === maxIdx,
      isCurrent: item.isCurrent,
    };
  });

  return (
    <div className="bg-white dark:bg-[#0D1A2D] rounded-card p-6 shadow-[0_4px_20px_rgba(0,18,52,0.04)] dark:shadow-black/20 border border-slate-100 dark:border-white/10 flex flex-col justify-between">
      {/* Header: Title & Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-base font-bold text-navy-deepest">
            Tren Laporan
          </h2>
          <p className="text-xs text-slate-500 dark:text-[#8FA4BA]">
            Statistik laporan kerusakan jalan per {periodType}{" "}
            {scopeLabel || `di Desa ${villageName}`}
          </p>
        </div>

        {/* Toggle: Minggu / Bulan */}
        <div className="flex items-center bg-canvas dark:bg-[#07111F] p-1 rounded-full border border-slate-200/60 dark:border-white/10 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setPeriodType("minggu")}
            className={`px-3.5 py-1 text-xs font-semibold rounded-full transition-all cursor-pointer ${
              periodType === "minggu"
                ? "bg-navy-primary dark:bg-[#001234] text-white shadow-xs dark:border dark:border-white/20"
                : "text-slate-500 dark:text-[#8FA4BA] hover:text-navy-deepest"
            }`}
          >
            Minggu
          </button>
          <button
            type="button"
            onClick={() => setPeriodType("bulan")}
            className={`px-3.5 py-1 text-xs font-semibold rounded-full transition-all cursor-pointer ${
              periodType === "bulan"
                ? "bg-navy-primary dark:bg-[#001234] text-white shadow-xs dark:border dark:border-white/20"
                : "text-slate-500 dark:text-[#8FA4BA] hover:text-navy-deepest"
            }`}
          >
            Bulan
          </button>
        </div>
      </div>

      {/* Chart Visual Container with Dashed Horizontal Guide Lines */}
      <div className="mt-4 pt-4 border-t border-slate-100 dark:border-white/10">
        <div className="relative h-56 flex items-end justify-between px-4 pb-6">
          {/* Background Horizontal Grid Lines */}
          <div className="absolute inset-x-4 top-0 border-b border-dashed border-slate-100 dark:border-white/10" />
          <div className="absolute inset-x-4 top-1/4 border-b border-dashed border-slate-100 dark:border-white/10" />
          <div className="absolute inset-x-4 top-2/4 border-b border-dashed border-slate-100 dark:border-white/10" />
          <div className="absolute inset-x-4 top-3/4 border-b border-dashed border-slate-100 dark:border-white/10" />

          {/* 6 Month Bars matching Stitch layout */}
          {monthStats.map((item, index) => (
            <div
              key={index}
              className="flex flex-col items-center gap-2 z-10 w-12 relative group"
            >
              {item.isPeak && item.count > 0 && (
                <div className="absolute -top-7 px-2 py-0.5 bg-navy-primary text-white text-[10px] font-bold rounded-full shadow-sm whitespace-nowrap animate-in fade-in">
                  Tertinggi
                </div>
              )}

              <span
                className={`text-[11px] transition-colors ${
                  item.isPeak
                    ? "text-navy-primary dark:text-[#5483B3] font-bold"
                    : "text-slate-400 dark:text-[#8FA4BA] group-hover:text-navy-primary font-medium"
                }`}
              >
                {item.count}
              </span>

              <div
                className={`w-8 rounded-t-xl transition-all duration-300 ${
                  item.isPeak
                    ? "bg-navy-primary shadow-md"
                    : item.isCurrent
                      ? "bg-blue-medium hover:bg-navy-primary"
                      : "bg-blue-pale hover:bg-blue-medium"
                }`}
                style={{ height: `${item.heightPx}px` }}
              />

              <span
                className={`text-xs font-semibold ${
                  item.isPeak || item.isCurrent
                    ? "text-navy-deepest font-bold"
                    : "text-slate-500 dark:text-[#8FA4BA]"
                }`}
              >
                {item.name}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
