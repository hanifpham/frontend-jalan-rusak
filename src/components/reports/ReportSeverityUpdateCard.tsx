import { useState, type FormEvent } from "react";
import {
  CheckCircle2,
  Clock,
  Loader2,
  RotateCcw,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import {
  severityLevels,
  type Severity,
  type SeverityVerificationStatus,
} from "@/types/domain";
import {
  useAdminSeverityHistory,
  useUpdateReportSeverity,
} from "@/features/admin-pemdes/api/useAdminPemdesData";
import {
  severityDecisionLabels,
  severityDecisionSchema,
  severityLabels,
  type SeverityDecision,
} from "@/features/admin-pemdes/api/reportSeverity";
import { SeverityBadge } from "@/components/ui/Badge";
import { formatRoleLabel } from "@/lib/permissions";
import { cn } from "@/lib/utils";

interface ReportSeverityUpdateCardProps {
  reportId: number;
  officialSeverity: Severity | null;
  verificationStatus: SeverityVerificationStatus | null;
  verifiedBy?: number | null;
  verifiedAt?: string | null;
  estimate?: Severity;
  isAuthorized: boolean;
}

const verificationDateFormatter = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Jakarta",
});

const severityOptionStyles: Record<Severity, { active: string; dot: string; accentBorder: string }> = {
  ringan: {
    active: "bg-status-selesai text-white border-status-selesai shadow-xs",
    dot: "bg-status-selesai",
    accentBorder: "border-l-status-selesai",
  },
  sedang: {
    active: "bg-severity-sedang text-white border-severity-sedang shadow-xs",
    dot: "bg-severity-sedang",
    accentBorder: "border-l-severity-sedang",
  },
  berat: {
    active: "bg-severity-berat text-white border-severity-berat shadow-xs",
    dot: "bg-severity-berat",
    accentBorder: "border-l-severity-berat",
  },
};

function formatVerifiedDate(dateStr?: string | null): string {
  if (!dateStr) return "Belum tersedia";
  const parsed = new Date(dateStr);
  if (isNaN(parsed.getTime())) return "Belum tersedia";
  return `${verificationDateFormatter.format(parsed)} WIB`;
}

export function ReportSeverityUpdateCard({
  reportId,
  officialSeverity,
  verificationStatus,
  verifiedBy,
  verifiedAt,
  estimate,
  isAuthorized,
}: ReportSeverityUpdateCardProps) {
  const mutation = useUpdateReportSeverity();
  const history = useAdminSeverityHistory(reportId);
  const [reassessing, setReassessing] = useState(false);
  const [decision, setDecision] = useState<SeverityDecision>(
    estimate ? "confirm_ai" : "manual_assessment",
  );
  const [severity, setSeverity] = useState<Severity | "">("");
  const [note, setNote] = useState("");

  const verified = verificationStatus === "verified";
  const showForm =
    isAuthorized &&
    (verificationStatus === "pending" || (verified && reassessing));
  const selectedDecision = estimate ? decision : "manual_assessment";
  const needsAssessment = selectedDecision !== "confirm_ai";
  const choices: SeverityDecision[] = estimate
    ? ["confirm_ai", "correct_ai", "manual_assessment"]
    : ["manual_assessment"];

  const latestDecision =
    history.data && history.data.length > 0
      ? history.data[history.data.length - 1]
      : undefined;

  const verifierName =
    latestDecision?.admin_name ||
    (verifiedBy ? `Admin #${verifiedBy}` : "Admin berwenang");
  const verifierRole = latestDecision?.admin_role
    ? formatRoleLabel(latestDecision.admin_role)
    : undefined;
  const effectiveVerifiedAt = latestDecision?.verified_at || verifiedAt;
  const accentBorder = officialSeverity
    ? severityOptionStyles[officialSeverity].accentBorder
    : "border-l-navy-primary";

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!showForm || mutation.isPending) return;
    const result = severityDecisionSchema.safeParse({
      decision: selectedDecision,
      severity,
      note,
    });
    if (!result.success) return;

    mutation.mutate(
      { id: reportId, ...result.data },
      {
        onSuccess: () => {
          setReassessing(false);
          setSeverity("");
          setNote("");
        },
      },
    );
  }

  return (
    <section
      aria-label="Verifikasi keparahan"
      className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#0D1A2D] p-4 sm:p-5 shadow-[0_1px_3px_rgba(2,16,36,0.04),0_4px_16px_rgba(2,16,36,0.03)] dark:shadow-black/20 flex flex-col gap-3.5"
    >
      {/* Single-line Crisp Card Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-white/10">
        <div className="flex items-center gap-2 min-w-0">
          <span className="grid size-7 place-items-center rounded-lg bg-navy-primary/8 dark:bg-blue-pale/12 text-navy-primary dark:text-blue-pale shrink-0">
            <ShieldCheck className="size-4" aria-hidden="true" />
          </span>
          <h2 className="text-sm sm:text-[15px] font-bold text-navy-deepest truncate">
            Verifikasi Keparahan
          </h2>
        </div>

        {verified ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-900/50 px-2.5 py-0.5 text-[11px] font-bold text-status-selesai">
            <CheckCircle2 className="size-3" aria-hidden="true" />
            <span>Terverifikasi</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-900/50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:text-amber-300">
            <Clock className="size-3" aria-hidden="true" />
            <span>Menunggu Verifikasi</span>
          </span>
        )}
      </div>

      {/* Verified Summary Card */}
      {verified && !showForm && (
        <div
          className={`rounded-xl bg-canvas/75 dark:bg-white/4 border border-slate-200/70 dark:border-white/10 border-l-3 ${accentBorder} p-3.5 space-y-3`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold text-muted dark:text-[#8FA4BA]">
                Keparahan Resmi
              </span>
              <SeverityBadge
                severity={officialSeverity}
                verificationStatus={verificationStatus}
                className="py-0.5 px-2.5 text-[11px]"
              />
            </div>

            {isAuthorized && (
              <button
                type="button"
                onClick={() => {
                  mutation.reset();
                  setSeverity(officialSeverity ?? "");
                  setReassessing(true);
                }}
                className="inline-flex items-center gap-1 rounded-full border border-navy-primary/25 dark:border-blue-pale/30 bg-white dark:bg-[#0D1A2D] hover:bg-canvas dark:hover:bg-white/10 px-3 py-1 text-[11px] font-semibold text-navy-primary dark:text-blue-pale transition-colors cursor-pointer"
              >
                <RotateCcw className="size-3" aria-hidden="true" />
                <span>Verifikasi Ulang</span>
              </button>
            )}
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 pt-2.5 border-t border-slate-200/70 dark:border-white/10 text-xs">
            <div className="min-w-0">
              <dt className="text-[11px] text-muted dark:text-[#8FA4BA] flex items-center gap-1">
                <UserCheck className="size-3 shrink-0" aria-hidden="true" />
                <span>Petugas Verifikasi</span>
              </dt>
              <dd className="mt-0.5 font-semibold text-navy-deepest truncate">
                {verifierName}
                {verifierRole ? ` · ${verifierRole}` : ""}
              </dd>
            </div>

            <div className="min-w-0">
              <dt className="text-[11px] text-muted dark:text-[#8FA4BA]">
                Waktu Verifikasi
              </dt>
              <dd className="mt-0.5 font-semibold text-navy-deepest tabular-nums">
                {formatVerifiedDate(effectiveVerifiedAt)}
              </dd>
            </div>

            {latestDecision && (
              <div className="sm:col-span-2 min-w-0">
                <dt className="text-[11px] text-muted dark:text-[#8FA4BA]">
                  Metode &amp; Catatan Keputusan
                </dt>
                <dd className="mt-0.5 text-xs text-navy-deepest dark:text-[#AFC0D4] leading-relaxed">
                  <span className="font-semibold">
                    {severityDecisionLabels[latestDecision.decision]}
                  </span>
                  {latestDecision.note
                    ? ` — ${latestDecision.note}`
                    : " — Tanpa catatan tambahan."}
                </dd>
              </div>
            )}
          </dl>
        </div>
      )}

      {/* Unauthorized / Missing Verification Status Notices */}
      {!isAuthorized && !verified && (
        <p className="rounded-xl bg-canvas/70 dark:bg-white/4 px-3 py-2.5 text-xs text-muted dark:text-[#8FA4BA]">
          Mode pantau saja — verifikasi keparahan hanya dapat dilakukan oleh admin sesuai kewenangan jalan.
        </p>
      )}
      {isAuthorized && verificationStatus === null && (
        <p className="rounded-xl bg-canvas/70 dark:bg-white/4 px-3 py-2.5 text-xs text-muted dark:text-[#8FA4BA]">
          Status verifikasi belum tersedia dari server.
        </p>
      )}

      {/* Verification / Re-verification Form */}
      {showForm && (
        <form onSubmit={handleSubmit} aria-busy={mutation.isPending}>
          <fieldset disabled={mutation.isPending} className="flex flex-col gap-3 min-w-0">
            {choices.length > 1 ? (
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-bold text-navy-deepest">
                  Metode Verifikasi
                </span>
                <div
                  className="grid grid-cols-1 sm:grid-cols-3 gap-1 rounded-xl bg-canvas dark:bg-[#07111F] p-1 border border-slate-200/75 dark:border-white/10"
                  role="radiogroup"
                  aria-label="Pilih tindakan verifikasi keparahan"
                >
                  {choices.map((choice) => {
                    const isActive = selectedDecision === choice;
                    return (
                      <button
                        key={choice}
                        type="button"
                        role="radio"
                        aria-checked={isActive}
                        onClick={() => {
                          mutation.reset();
                          setDecision(choice);
                        }}
                        className={cn(
                          "rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all cursor-pointer select-none",
                          isActive
                            ? "bg-navy-primary text-white shadow-xs"
                            : "text-muted dark:text-[#8FA4BA] hover:bg-white dark:hover:bg-white/10 hover:text-navy-deepest",
                        )}
                      >
                        {severityDecisionLabels[choice]}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <p className="rounded-xl bg-canvas/70 dark:bg-white/4 px-3 py-2 text-xs text-muted dark:text-[#8FA4BA]">
                Estimasi AI belum tersedia. Tetapkan keparahan resmi melalui penilaian manual.
              </p>
            )}

            {needsAssessment ? (
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-bold text-navy-deepest">
                  Keparahan Resmi <span className="text-severity-berat">*</span>
                </span>
                <div
                  className="grid grid-cols-3 gap-2"
                  role="radiogroup"
                  aria-label="Keparahan resmi"
                >
                  {severityLevels.map((level) => {
                    const isSelected = severity === level;
                    const styles = severityOptionStyles[level];
                    return (
                      <button
                        key={level}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => setSeverity(level)}
                        className={cn(
                          "flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-all cursor-pointer select-none",
                          isSelected
                            ? styles.active
                            : "border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#12233A] text-navy-deepest hover:bg-canvas dark:hover:bg-white/10",
                        )}
                      >
                        <span
                          className={cn(
                            "size-2 rounded-full",
                            isSelected ? "bg-white" : styles.dot,
                          )}
                          aria-hidden="true"
                        />
                        <span>{severityLabels[level]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2 rounded-xl bg-blue-pale/20 dark:bg-blue-medium/10 px-3 py-2 text-xs">
                <span className="text-navy-primary dark:text-blue-pale font-medium">
                  Konfirmasi estimasi AI sebagai keparahan resmi:
                </span>
                <strong className="shrink-0 font-extrabold text-navy-deepest">
                  {estimate ? severityLabels[estimate] : "Belum tersedia"}
                </strong>
              </div>
            )}

            <label className="flex flex-col gap-1.5 text-xs font-bold text-navy-deepest">
              <span className="flex items-center justify-between">
                <span>
                  Catatan Keputusan{" "}
                  {needsAssessment && (
                    <span className="text-severity-berat">*</span>
                  )}
                </span>
                <span className="text-[11px] font-normal text-muted dark:text-[#8FA4BA]">
                  {needsAssessment ? "Wajib diisi" : "Opsional"}
                </span>
              </span>
              <textarea
                rows={2}
                required={needsAssessment}
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder={
                  needsAssessment
                    ? "Tuliskan hasil tinjauan lapangan atau alasan koreksi estimasi AI..."
                    : "Tambahkan catatan verifikasi singkat (opsional)..."
                }
                className="w-full rounded-xl border border-slate-200/85 dark:border-white/10 bg-white dark:bg-[#12233A] px-3 py-2 text-xs text-navy-deepest placeholder:text-muted/60 dark:placeholder:text-[#8FA4BA]/60 focus:outline-none focus:border-navy-primary focus:ring-1 focus:ring-navy-primary transition-all resize-y"
              />
            </label>

            <div className="flex flex-wrap items-center justify-end gap-2">
              {verified && (
                <button
                  type="button"
                  onClick={() => {
                    mutation.reset();
                    setReassessing(false);
                  }}
                  className="rounded-full px-3.5 py-2 text-xs font-semibold text-muted hover:bg-canvas dark:hover:bg-white/5 transition-colors cursor-pointer"
                >
                  Batal
                </button>
              )}
              <button
                type="submit"
                disabled={needsAssessment && (!severity || !note.trim())}
                className="inline-flex items-center justify-center gap-1.5 rounded-full bg-navy-primary hover:bg-navy-deepest px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
              >
                {mutation.isPending && (
                  <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                )}
                <span>
                  {mutation.isPending ? "Menyimpan…" : "Simpan Verifikasi"}
                </span>
              </button>
            </div>
          </fieldset>
        </form>
      )}

      {mutation.isError && (
        <p
          role="alert"
          className="wrap-break-word rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200/80 dark:border-red-900/40 px-3 py-2 text-xs text-red-800 dark:text-red-200"
        >
          {mutation.error.message}
        </p>
      )}
      {mutation.isSuccess && (
        <p
          role="status"
          className="rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-900/40 px-3 py-2 text-xs font-medium text-emerald-700 dark:text-emerald-300"
        >
          Keparahan resmi berhasil disimpan. Badge keparahan dan prioritas telah diperbarui.
        </p>
      )}
    </section>
  );
}

export default ReportSeverityUpdateCard;
