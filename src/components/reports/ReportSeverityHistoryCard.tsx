import { ArrowRight, History, Loader2, RefreshCw } from "lucide-react";
import {
  severityDecisionLabels,
  severityLabels,
} from "@/features/admin-pemdes/api/reportSeverity";
import { useAdminSeverityHistory } from "@/features/admin-pemdes/api/useAdminPemdesData";
import { formatRoleLabel } from "@/lib/permissions";
import { type Severity } from "@/types/domain";

const verificationDate = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Jakarta",
});

const severityDotColor: Record<Severity, string> = {
  ringan: "bg-status-selesai",
  sedang: "bg-severity-sedang",
  berat: "bg-severity-berat",
};

export function ReportSeverityHistoryCard({ reportId }: { reportId: number }) {
  const history = useAdminSeverityHistory(reportId);

  return (
    <section
      aria-label="Riwayat verifikasi keparahan"
      className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#0D1A2D] p-4 sm:p-5 shadow-[0_1px_3px_rgba(2,16,36,0.04),0_4px_16px_rgba(2,16,36,0.03)] dark:shadow-black/20 flex flex-col gap-3"
    >
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-white/10">
        <div className="flex items-center gap-2 min-w-0">
          <span className="grid size-7 place-items-center rounded-lg bg-navy-primary/8 dark:bg-blue-pale/12 text-navy-primary dark:text-blue-pale shrink-0">
            <History className="size-4" aria-hidden="true" />
          </span>
          <h2 className="text-sm sm:text-[15px] font-bold text-navy-deepest truncate">
            Riwayat Verifikasi
          </h2>
        </div>

        {history.data && history.data.length > 0 && (
          <span className="rounded-full bg-canvas dark:bg-white/5 px-2.5 py-0.5 text-[11px] font-semibold text-muted dark:text-[#8FA4BA] tabular-nums shrink-0">
            {history.data.length} catatan
          </span>
        )}
      </div>

      {history.isPending ? (
        <p
          role="status"
          className="flex items-center gap-2 text-xs text-muted dark:text-[#8FA4BA]"
        >
          <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
          <span>Memuat riwayat verifikasi…</span>
        </p>
      ) : history.isError ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200/70 dark:border-red-900/40 px-3 py-2 text-xs text-red-800 dark:text-red-200">
          <p role="alert">{history.error.message}</p>
          <button
            type="button"
            className="inline-flex items-center gap-1 font-semibold hover:underline cursor-pointer"
            onClick={() => void history.refetch()}
          >
            <RefreshCw className="size-3" aria-hidden="true" />
            <span>Coba lagi</span>
          </button>
        </div>
      ) : history.data.length === 0 ? (
        <p className="rounded-xl bg-canvas/65 dark:bg-white/4 px-3 py-2.5 text-xs text-muted dark:text-[#8FA4BA]">
          Belum ada riwayat verifikasi keparahan.
        </p>
      ) : (
        <ol className="relative space-y-3 border-l-2 border-slate-200/80 dark:border-white/10 pl-4 ml-1.5">
          {history.data.map((item) => (
            <li key={item.id} className="relative min-w-0 wrap-break-word">
              <span
                aria-hidden="true"
                className={`absolute -left-5.25 top-1 size-2.5 rounded-full ring-3 ring-white dark:ring-[#0D1A2D] ${severityDotColor[item.new_severity]}`}
              />

              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-navy-deepest">
                  <span>
                    {item.previous_severity
                      ? severityLabels[item.previous_severity]
                      : severityLabels.belum_dinilai}
                  </span>
                  <ArrowRight
                    className="size-3 text-muted dark:text-[#8FA4BA]"
                    aria-hidden="true"
                  />
                  <span className="text-navy-primary dark:text-blue-pale">
                    {severityLabels[item.new_severity]}
                  </span>
                </div>
                <time
                  dateTime={item.verified_at}
                  className="text-[11px] text-muted dark:text-[#8FA4BA] tabular-nums"
                >
                  {verificationDate.format(new Date(item.verified_at))} WIB
                </time>
              </div>

              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-muted dark:text-[#8FA4BA]">
                <span className="rounded-md bg-canvas dark:bg-white/8 px-1.5 py-0.5 font-semibold text-navy-deepest">
                  {severityDecisionLabels[item.decision]}
                </span>
                <span>
                  {item.admin_name || `Admin #${item.admin_id}`} ·{" "}
                  {formatRoleLabel(item.admin_role)}
                </span>
              </div>

              {item.note && (
                <p className="mt-1.5 rounded-lg bg-canvas/70 dark:bg-white/4 px-2.5 py-1.5 text-xs text-slate-600 dark:text-[#AFC0D4] whitespace-pre-wrap leading-relaxed">
                  {item.note}
                </p>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

export default ReportSeverityHistoryCard;
