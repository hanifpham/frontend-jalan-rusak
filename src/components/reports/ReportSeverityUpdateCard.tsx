import React, { useState, useEffect } from "react";
import {
  ShieldAlert,
  Save,
  Loader2,
  CheckCircle,
  AlertCircle,
  Info,
  Lock,
} from "lucide-react";
import { type Severity } from "@/types/domain";
import { useUpdateReportSeverity } from "@/features/admin-pemdes/api/useAdminPemdesData";
import { cn } from "@/lib/utils";

export interface ReportSeverityUpdateCardProps {
  reportId: number;
  initialSeverity?: Severity;
  isAuthorized: boolean;
  authorityLabel?: string;
}

const SEVERITY_OPTIONS: {
  value: Severity;
  label: string;
  desc: string;
  badgeClass: string;
  activeBorder: string;
}[] = [
  {
    value: "belum_dinilai",
    label: "Belum Dinilai",
    desc: "Menunggu verifikasi lapangan petugas",
    badgeClass: "bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-300 border-slate-300 dark:border-white/10",
    activeBorder: "border-slate-500 ring-2 ring-slate-500/20 bg-slate-50/70 dark:bg-white/5",
  },
  {
    value: "ringan",
    label: "Ringan",
    desc: "Kerusakan minor, lalu lintas aman",
    badgeClass: "bg-emerald-500/15 text-status-selesai dark:text-emerald-400 border-emerald-500/30",
    activeBorder: "border-emerald-500 ring-2 ring-emerald-500/20 bg-emerald-50/50 dark:bg-emerald-950/20",
  },
  {
    value: "sedang",
    label: "Sedang",
    desc: "Mengganggu kenyamanan & kecepatan",
    badgeClass: "bg-amber-500/15 text-[#B45309] dark:text-amber-400 border-amber-500/30",
    activeBorder: "border-amber-500 ring-2 ring-amber-500/20 bg-amber-50/50 dark:bg-amber-950/20",
  },
  {
    value: "berat",
    label: "Berat",
    desc: "Berbahaya, risiko kecelakaan tinggi",
    badgeClass: "bg-red-500/15 text-severity-berat dark:text-red-400 border-red-500/30",
    activeBorder: "border-red-500 ring-2 ring-red-500/20 bg-red-50/50 dark:bg-red-950/20",
  },
];

export function ReportSeverityUpdateCard({
  reportId,
  initialSeverity = "belum_dinilai",
  isAuthorized,
  authorityLabel,
}: ReportSeverityUpdateCardProps): React.JSX.Element {
  const [selectedSeverity, setSelectedSeverity] = useState<Severity>(initialSeverity);
  const [successFeedback, setSuccessFeedback] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const updateMutation = useUpdateReportSeverity();

  useEffect(() => {
    setSelectedSeverity(initialSeverity || "belum_dinilai");
  }, [initialSeverity]);

  const hasChanged = selectedSeverity !== (initialSeverity || "belum_dinilai");

  const handleSave = () => {
    if (!hasChanged || !isAuthorized) return;
    setErrorMessage(null);
    setSuccessFeedback(null);

    updateMutation.mutate(
      { id: reportId, severity: selectedSeverity },
      {
        onSuccess: () => {
          setSuccessFeedback("Tingkat keparahan resmi berhasil disimpan dan disinkronkan.");
          setTimeout(() => setSuccessFeedback(null), 4000);
        },
        onError: (err: unknown) => {
          const errObj = err as { response?: { data?: { message?: string } }; message?: string };
          const msg =
            errObj?.response?.data?.message ||
            errObj?.message ||
            "Gagal memperbarui tingkat keparahan.";
          setErrorMessage(msg);
          // Do not fake UI change on error: retain original
          setSelectedSeverity(initialSeverity || "belum_dinilai");
        },
      }
    );
  };

  return (
    <div className="bg-white dark:bg-[#0D1A2D] rounded-card border border-blue-pale/40 dark:border-[rgba(193,232,255,0.12)] shadow-sm p-6 flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-gray-100 dark:border-white/10 pb-4">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-navy-primary dark:text-blue-pale" aria-hidden="true" />
          <h2 className="text-[17px] font-bold text-navy-deepest">
            Penilaian Tingkat Keparahan
          </h2>
        </div>

        <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-blue-pale/30 dark:bg-[#5483B3]/20 text-navy-primary dark:text-blue-pale border border-blue-supporting/30 dark:border-[#5483B3]/40 select-none">
          Penilaian Resmi Admin
        </span>
      </div>

      {/* Distinction notice */}
      <div className="p-3 rounded-xl bg-blue-pale/15 dark:bg-[#5483B3]/10 border border-blue-pale/40 dark:border-white/10 flex items-start gap-2.5 text-[12px] text-muted dark:text-[#AFC0D4]">
        <Info className="w-4 h-4 text-navy-primary dark:text-blue-pale shrink-0 mt-0.5" aria-hidden="true" />
        <p className="leading-relaxed">
          Tingkat keparahan ditetapkan secara objektif oleh admin berwenang berdasarkan pemeriksaan visual/lapangan, bukan estimasi probabilitas AI.
        </p>
      </div>

      {/* Read-Only Notice if Unauthorized */}
      {!isAuthorized ? (
        <div className="p-4 rounded-xl bg-amber-50/80 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/30 flex items-start gap-3">
          <Lock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1 text-[12px]">
            <p className="font-bold text-navy-deepest dark:text-amber-300">
              Di Luar Kewenangan Penilaian
            </p>
            <p className="text-muted dark:text-[#AFC0D4]">
              Anda hanya memiliki hak pantau untuk laporan {authorityLabel || "kewenangan ini"}. Penilaian keparahan hanya dapat ditetapkan oleh instansi pengelola jalan yang sah.
            </p>
          </div>
        </div>
      ) : (
        <>
          {/* Options Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            {SEVERITY_OPTIONS.map((opt) => {
              const isSelected = selectedSeverity === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setSelectedSeverity(opt.value);
                    setSuccessFeedback(null);
                    setErrorMessage(null);
                  }}
                  disabled={updateMutation.isPending}
                  className={cn(
                    "text-left p-3 rounded-xl border transition-all cursor-pointer flex flex-col gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-medium",
                    isSelected
                      ? opt.activeBorder
                      : "border-gray-200/80 dark:border-white/10 hover:border-gray-300 dark:hover:border-white/20 bg-white dark:bg-[#07111F]"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={cn("text-[11px] font-bold px-2 py-0.5 rounded-full border", opt.badgeClass)}>
                      {opt.label}
                    </span>
                    <span
                      className={cn(
                        "w-3.5 h-3.5 rounded-full border flex items-center justify-center transition-all",
                        isSelected
                          ? "border-navy-primary bg-navy-primary dark:border-blue-pale dark:bg-blue-pale"
                          : "border-gray-300 dark:border-white/20"
                      )}
                    >
                      {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-white dark:bg-[#001234]" />}
                    </span>
                  </div>
                  <p className="text-[11px] text-muted dark:text-[#8FA4BA] line-clamp-1">
                    {opt.desc}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Feedback Alerts */}
          {errorMessage && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/40 flex items-start gap-2.5 text-[12px] text-severity-berat">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
          )}

          {successFeedback && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/40 flex items-start gap-2.5 text-[12px] text-emerald-700 dark:text-emerald-300">
              <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{successFeedback}</span>
            </div>
          )}

          {/* Save Action Button */}
          <div className="flex items-center justify-end gap-3 pt-2 border-t border-gray-100 dark:border-white/10">
            <button
              type="button"
              onClick={handleSave}
              disabled={!hasChanged || updateMutation.isPending}
              className={cn(
                "inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-[13px] font-semibold transition-all shadow-xs cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-medium",
                hasChanged && !updateMutation.isPending
                  ? "bg-navy-primary hover:bg-navy-deepest text-white active:scale-98"
                  : "bg-slate-100 dark:bg-white/5 text-slate-400 dark:text-slate-500 cursor-not-allowed border border-slate-200 dark:border-white/10 shadow-none"
              )}
            >
              {updateMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Menyimpan...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" aria-hidden="true" />
                  <span>Simpan Penilaian</span>
                </>
              )}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export default ReportSeverityUpdateCard;
