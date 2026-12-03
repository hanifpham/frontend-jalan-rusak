import { useState } from "react";
import {
  Brain,
  CheckCircle2,
  ChevronDown,
  Info,
  RefreshCcw,
  Sparkles,
} from "lucide-react";
import {
  aiProviderLabels,
  severityLabels,
} from "@/features/admin-pemdes/api/reportSeverity";
import { type AIProvider, type ReportAI, type Severity } from "@/types/domain";

const confidencePercent = new Intl.NumberFormat("id-ID", {
  style: "percent",
  maximumFractionDigits: 1,
});

const providerBadgeStyles: Record<AIProvider, string> = {
  yolo: "bg-indigo-50 text-indigo-700 border-indigo-200/80 dark:bg-indigo-950/50 dark:text-indigo-200 dark:border-indigo-800/60",
  groq: "bg-sky-50 text-sky-700 border-sky-200/80 dark:bg-sky-950/50 dark:text-sky-200 dark:border-sky-800/60",
};

const estimateSeverityStyles: Record<Severity, string> = {
  ringan:
    "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900/50",
  sedang:
    "bg-amber-50 text-amber-800 border-amber-200/80 dark:bg-amber-950/40 dark:text-amber-200 dark:border-amber-900/50",
  berat:
    "bg-red-50 text-red-700 border-red-200/80 dark:bg-red-950/40 dark:text-red-300 dark:border-red-900/50",
};

function getConfidenceBarColor(confidence: number): string {
  if (confidence >= 0.75) return "bg-status-selesai";
  if (confidence >= 0.45) return "bg-severity-sedang";
  return "bg-severity-berat";
}

export function ReportDetectionCard({ ai }: { ai?: ReportAI }) {
  const [showDetections, setShowDetections] = useState(false);

  const hasConfidence = ai?.confidence !== undefined;
  const confidenceRatio = hasConfidence
    ? Math.max(0, Math.min(1, ai.confidence ?? 0))
    : 0;
  const confidenceHint =
    ai?.confidenceType === "self_reported"
      ? "Dilaporkan oleh model"
      : ai?.confidenceType === "model_score"
        ? "Skor model"
        : undefined;

  const hasFallbackInfo = Boolean(
    ai &&
      (ai.fallbackUsed !== undefined || ai.fallbackReason || ai.requestedEngine),
  );

  return (
    <section
      aria-label="Ringkasan Estimasi AI"
      className="min-w-0 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#0D1A2D] p-4 sm:p-5 shadow-[0_1px_3px_rgba(2,16,36,0.04),0_4px_16px_rgba(2,16,36,0.03)] dark:shadow-black/20 flex flex-col gap-3.5"
    >
      {/* Single-line Crisp Card Header + Provider Pill */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-white/10">
        <div className="flex items-center gap-2 min-w-0">
          <span className="grid size-7 place-items-center rounded-lg bg-navy-primary/8 dark:bg-blue-pale/12 text-navy-primary dark:text-blue-pale shrink-0">
            <Brain className="size-4" aria-hidden="true" />
          </span>
          <h2 className="text-sm sm:text-[15px] font-bold text-navy-deepest truncate">
            Ringkasan Estimasi AI
          </h2>
        </div>

        {ai?.provider ? (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold select-none ${providerBadgeStyles[ai.provider]}`}
          >
            <Sparkles className="size-3" aria-hidden="true" />
            <span>{aiProviderLabels[ai.provider]}</span>
          </span>
        ) : (
          <span className="inline-flex items-center rounded-full border border-slate-200 dark:border-white/10 bg-canvas dark:bg-white/5 px-2.5 py-0.5 text-xs font-semibold text-muted dark:text-[#8FA4BA]">
            Belum tersedia
          </span>
        )}
      </div>

      {!ai ? (
        <p className="rounded-xl bg-canvas/70 dark:bg-white/5 px-3.5 py-3 text-xs text-muted dark:text-[#8FA4BA]">
          Metadata analisis AI belum tersedia untuk laporan ini.
        </p>
      ) : (
        <>
          {/* Clean 3-Column Core AI Metrics */}
          <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="min-w-0">
              <dt className="text-[11px] font-medium text-muted dark:text-[#8FA4BA]">
                Model AI
              </dt>
              <dd className="mt-0.5 wrap-break-word font-mono text-xs sm:text-[13px] font-bold text-navy-deepest">
                {ai.model || "Belum tersedia"}
              </dd>
            </div>

            <div className="min-w-0">
              <dt className="text-[11px] font-medium text-muted dark:text-[#8FA4BA]">
                Jenis Kerusakan (AI)
              </dt>
              <dd className="mt-0.5 wrap-break-word text-xs sm:text-[13px] font-bold text-navy-deepest">
                {ai.damageType || "Belum tersedia"}
              </dd>
            </div>

            <div className="min-w-0">
              <dt className="text-[11px] font-medium text-muted dark:text-[#8FA4BA]">
                Estimasi Keparahan AI
              </dt>
              <dd className="mt-1">
                {ai.severityEstimate ? (
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${estimateSeverityStyles[ai.severityEstimate]}`}
                  >
                    {severityLabels[ai.severityEstimate]}
                  </span>
                ) : (
                  <span className="text-xs font-semibold text-muted dark:text-[#8FA4BA]">
                    Belum tersedia
                  </span>
                )}
              </dd>
            </div>
          </dl>

          {/* Confidence Meter + Fallback Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 rounded-xl bg-canvas/75 dark:bg-white/4 border border-slate-200/60 dark:border-white/8 p-3">
            <div className="sm:col-span-7 flex flex-col justify-center">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold text-navy-deepest">
                    Confidence
                  </span>
                  {confidenceHint && (
                    <span className="rounded-full bg-white dark:bg-white/10 px-2 py-0.5 text-[10px] font-medium text-muted dark:text-[#AFC0D4]">
                      {confidenceHint}
                    </span>
                  )}
                </div>
                <span className="text-xs font-extrabold tabular-nums text-navy-deepest">
                  {hasConfidence
                    ? confidencePercent.format(confidenceRatio)
                    : "Belum tersedia"}
                </span>
              </div>
              {hasConfidence && (
                <div
                  className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200/90 dark:bg-white/10"
                  aria-hidden="true"
                >
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${getConfidenceBarColor(confidenceRatio)}`}
                    style={{ width: `${Math.round(confidenceRatio * 100)}%` }}
                  />
                </div>
              )}
            </div>

            <div className="sm:col-span-5 sm:border-l sm:border-slate-200/80 dark:sm:border-white/10 sm:pl-3 flex flex-col justify-center min-w-0">
              <span className="text-[11px] font-medium text-muted dark:text-[#8FA4BA]">
                Status Fallback
              </span>
              {hasFallbackInfo ? (
                <div className="mt-0.5 space-y-0.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-navy-deepest">
                    {ai.fallbackUsed === true ? (
                      <RefreshCcw
                        className="size-3.5 text-amber-600 dark:text-amber-400 shrink-0"
                        aria-hidden="true"
                      />
                    ) : (
                      <CheckCircle2
                        className="size-3.5 text-status-selesai shrink-0"
                        aria-hidden="true"
                      />
                    )}
                    <span>
                      {ai.fallbackUsed === true
                        ? "Fallback digunakan"
                        : ai.fallbackUsed === false
                          ? "Tanpa fallback"
                          : "Mesin deteksi tercatat"}
                    </span>
                  </div>
                  {ai.requestedEngine && (
                    <p className="text-[11px] text-muted dark:text-[#8FA4BA]">
                      Pilihan awal: {aiProviderLabels[ai.requestedEngine]}
                    </p>
                  )}
                  {ai.fallbackReason && (
                    <p className="text-[11px] text-amber-700 dark:text-amber-300 wrap-break-word">
                      Alasan: {ai.fallbackReason}
                    </p>
                  )}
                </div>
              ) : (
                <span className="mt-0.5 text-xs font-semibold text-muted dark:text-[#8FA4BA]">
                  Belum tersedia
                </span>
              )}
            </div>
          </div>

          {/* Collapsible Rincian Deteksi */}
          {ai.detections.length > 0 && (
            <div>
              <button
                type="button"
                onClick={() => setShowDetections((prev) => !prev)}
                aria-expanded={showDetections}
                className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-200/70 dark:border-white/10 bg-canvas/50 dark:bg-white/4 px-3 py-2 text-left text-xs font-bold text-navy-primary dark:text-blue-pale hover:bg-canvas dark:hover:bg-white/8 transition-colors cursor-pointer"
              >
                <span>
                  {showDetections
                    ? `Sembunyikan Rincian Deteksi (${ai.detections.length})`
                    : `Lihat Rincian Deteksi (${ai.detections.length})`}
                </span>
                <ChevronDown
                  className={`size-4 transition-transform duration-200 ${
                    showDetections ? "rotate-180" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>

              {showDetections && (
                <ul className="mt-2 divide-y divide-slate-100 dark:divide-white/10 rounded-xl border border-slate-200/60 dark:border-white/10 bg-canvas/40 dark:bg-white/4 px-3">
                  {ai.detections.map((detection, index) => (
                    <li
                      key={index}
                      className="flex min-w-0 items-center justify-between gap-3 py-2 text-xs"
                    >
                      <span className="min-w-0 wrap-break-word font-medium text-navy-deepest">
                        {detection.className}
                      </span>
                      <span className="shrink-0 font-mono font-semibold tabular-nums text-muted dark:text-[#AFC0D4]">
                        {detection.confidence !== undefined
                          ? confidencePercent.format(detection.confidence)
                          : "Belum tersedia"}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </>
      )}

      {/* Compact Distinction Footnote */}
      <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-muted dark:text-[#8FA4BA] pt-1 border-t border-slate-100 dark:border-white/10">
        <Info className="size-3.5 shrink-0 mt-0.5 text-blue-medium" aria-hidden="true" />
        <span>
          <strong className="text-navy-deepest font-semibold">Estimasi AI</strong> adalah hasil analisis model dan bukan keputusan resmi.{" "}
          <strong className="text-navy-deepest font-semibold">Keparahan resmi</strong> ditetapkan melalui verifikasi admin.
        </span>
      </p>
    </section>
  );
}

export default ReportDetectionCard;
