import React, { useState } from "react";
import { createPortal } from "react-dom";
import { useParams, Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  AlertCircle,
  RefreshCw,
  Lock,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { isForbiddenError } from "@/services/api/errors";
import { useAuth } from "@/features/auth/useAuth";
import { useAdminReportDetail } from "@/features/admin-pemdes/api/useAdminPemdesData";
import { useDeleteSpamReport } from "@/features/superadmin/api/useSuperadminReports";
import { ReportDetailHeader } from "@/components/reports/ReportDetailHeader";
import { ReportImageCard } from "@/components/reports/ReportImageCard";
import { ReportDetectionCard } from "@/components/reports/ReportDetectionCard";
import { ReportLocationCard } from "@/components/reports/ReportLocationCard";
import { ReportInformationCard } from "@/components/reports/ReportInformationCard";
import { ReportStatusHistoryCard } from "@/components/reports/ReportStatusHistoryCard";
import { ReportStatusUpdateCard } from "@/components/reports/ReportStatusUpdateCard";
import { ReportSeverityUpdateCard } from "@/components/reports/ReportSeverityUpdateCard";
import { ReportSeverityHistoryCard } from "@/components/reports/ReportSeverityHistoryCard";
import { canVerifyReportSeverity } from "@/features/admin-pemdes/api/reportSeverity";
import { ReportChatCard } from "@/components/reports/ReportChatCard";

export interface ReportDetailViewProps {
  role: "admin_pemdes" | "admin_pu" | "super_admin";
  backPath: string;
  subtitle?: string;
}

function formatRoadAuthorityLabel(authority?: string): string {
  switch ((authority || "").toLowerCase()) {
    case "kabupaten":
      return "Jalan Kabupaten";
    case "desa":
      return "Jalan Desa";
    case "provinsi":
      return "Jalan Provinsi";
    case "nasional":
      return "Jalan Nasional";
    default:
      return "Belum teridentifikasi";
  }
}

function getManagingEntity(authority?: string): string {
  switch ((authority || "").toLowerCase()) {
    case "desa":
      return "Pemerintah Desa";
    case "provinsi":
      return "Dinas Bina Marga Provinsi";
    case "nasional":
      return "Kementerian PUPR (BBPJN)";
    default:
      return "instansi teknis pengelola terkait";
  }
}

export function ReportDetailView({
  role,
  backPath,
  subtitle,
}: ReportDetailViewProps): React.JSX.Element {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const { data, isLoading, error, refetch } = useAdminReportDetail(id);
  const deleteSpamMutation = useDeleteSpamReport();

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const report = data?.report;

  // 1. Loading State: Proportional 12-column Skeleton
  if (isLoading) {
    return (
      <div
        className="mx-auto w-full max-w-[1360px] flex flex-col gap-5 animate-pulse select-none"
        aria-busy="true"
        aria-label="Memuat detail laporan"
      >
        {/* Compact Header Skeleton */}
        <div className="rounded-2xl sm:rounded-card border border-slate-200/75 dark:border-white/10 bg-white dark:bg-[#0D1A2D] p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-24 bg-slate-200 dark:bg-white/10 rounded-full" />
              <div className="h-6 w-14 bg-slate-200 dark:bg-white/10 rounded-full" />
              <div className="h-6 w-28 bg-slate-200 dark:bg-white/10 rounded-full" />
            </div>
            <div className="h-9 w-80 max-w-full bg-slate-100 dark:bg-white/5 rounded-2xl" />
          </div>
          <div className="pt-3 border-t border-slate-100 dark:border-white/10 space-y-2">
            <div className="h-7 w-72 max-w-full bg-slate-200 dark:bg-white/10 rounded-lg" />
            <div className="h-4 w-96 max-w-full bg-slate-100 dark:bg-white/5 rounded" />
          </div>
        </div>

        {/* Two-Column Skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
          <div className="lg:col-span-7 flex flex-col gap-5">
            <div className="rounded-2xl sm:rounded-card border border-slate-200/75 dark:border-white/10 bg-white dark:bg-[#0D1A2D] p-5 h-104 flex flex-col gap-3.5">
              <div className="h-5 w-44 bg-slate-200 dark:bg-white/10 rounded" />
              <div className="flex-1 bg-slate-200 dark:bg-white/10 rounded-2xl" />
            </div>
            <div className="rounded-2xl sm:rounded-card border border-slate-200/75 dark:border-white/10 bg-white dark:bg-[#0D1A2D] p-5 h-64 flex flex-col gap-3.5">
              <div className="h-5 w-40 bg-slate-200 dark:bg-white/10 rounded" />
              <div className="grid grid-cols-2 gap-3 flex-1">
                <div className="bg-slate-100 dark:bg-white/5 rounded-xl" />
                <div className="bg-slate-100 dark:bg-white/5 rounded-xl" />
                <div className="bg-slate-100 dark:bg-white/5 rounded-xl" />
                <div className="bg-slate-100 dark:bg-white/5 rounded-xl" />
              </div>
            </div>
            <div className="rounded-2xl sm:rounded-card border border-slate-200/75 dark:border-white/10 bg-white dark:bg-[#0D1A2D] p-5 h-76 flex flex-col gap-3.5">
              <div className="h-5 w-36 bg-slate-200 dark:bg-white/10 rounded" />
              <div className="flex-1 bg-slate-200 dark:bg-white/10 rounded-2xl" />
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col gap-5">
            <div className="rounded-2xl sm:rounded-card border border-slate-200/75 dark:border-white/10 bg-white dark:bg-[#0D1A2D] p-5 h-76 flex flex-col gap-3">
              <div className="h-5 w-40 bg-slate-200 dark:bg-white/10 rounded" />
              <div className="h-20 bg-slate-100 dark:bg-white/5 rounded-xl" />
              <div className="grid grid-cols-2 gap-3 flex-1">
                <div className="bg-slate-100 dark:bg-white/5 rounded-xl" />
                <div className="bg-slate-100 dark:bg-white/5 rounded-xl" />
              </div>
            </div>
            <div className="rounded-2xl sm:rounded-card border border-slate-200/75 dark:border-white/10 bg-white dark:bg-[#0D1A2D] p-5 h-60 flex flex-col gap-3">
              <div className="h-5 w-44 bg-slate-200 dark:bg-white/10 rounded" />
              <div className="h-10 bg-slate-100 dark:bg-white/5 rounded-xl" />
              <div className="h-20 bg-slate-100 dark:bg-white/5 rounded-xl" />
            </div>
            <div className="rounded-2xl sm:rounded-card border border-slate-200/75 dark:border-white/10 bg-white dark:bg-[#0D1A2D] p-5 h-72 flex flex-col gap-3">
              <div className="h-5 w-48 bg-slate-200 dark:bg-white/10 rounded" />
              <div className="h-10 bg-slate-100 dark:bg-white/5 rounded-xl" />
              <div className="flex-1 bg-slate-100 dark:bg-white/5 rounded-xl" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 2. Error / Forbidden / Not Found State
  if (error || !report) {
    const isForbidden = isForbiddenError(error);
    const errorMessage =
      error instanceof Error ? error.message : "Laporan tidak ditemukan";

    const errorDescription = isForbidden
      ? role === "admin_pemdes"
        ? "Anda tidak memiliki hak akses untuk melihat laporan ini. Pastikan laporan berada dalam wilayah kewenangan desa Anda dan bertipe jalan desa."
        : "Anda tidak memiliki hak akses untuk melihat laporan ini."
      : errorMessage === "Laporan tidak ditemukan"
        ? `Laporan dengan ID #RD-${id} tidak ditemukan pada basis data sistem.`
        : errorMessage;

    return (
      <div className="mx-auto w-full max-w-[1360px] flex flex-col gap-6 py-4">
        <div>
          <Link
            to={backPath}
            className="inline-flex items-center gap-2 bg-white dark:bg-[#0D1A2D] hover:bg-canvas dark:hover:bg-white/5 border border-slate-200/80 dark:border-white/10 px-4 py-2 rounded-full text-xs font-semibold text-navy-deepest shadow-xs transition-colors select-none"
          >
            <ArrowLeft
              className="w-4 h-4 text-navy-primary dark:text-blue-pale"
              aria-hidden="true"
            />
            <span>Kembali ke Laporan</span>
          </Link>
        </div>

        <div className="bg-white dark:bg-[#0D1A2D] rounded-card border border-slate-200/75 dark:border-white/10 shadow-sm p-8 sm:p-10 flex flex-col items-center justify-center text-center gap-4 max-w-xl mx-auto w-full">
          <div className="w-14 h-14 rounded-full bg-red-50 dark:bg-red-950/30 text-severity-berat flex items-center justify-center">
            <AlertCircle className="w-7 h-7" aria-hidden="true" />
          </div>

          <div className="space-y-1">
            <h2 className="text-lg font-bold text-navy-deepest">
              {isForbidden ? "Akses Ditolak" : "Laporan Tidak Ditemukan"}
            </h2>
            <p className="text-xs text-muted dark:text-[#AFC0D4] max-w-md leading-relaxed">
              {errorDescription}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => refetch()}
              className="inline-flex items-center gap-1.5 bg-canvas dark:bg-[#12233A] hover:bg-slate-200 dark:hover:bg-white/10 text-navy-deepest text-xs font-semibold px-4 py-2 rounded-full transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Coba Lagi</span>
            </button>

            <Link
              to={backPath}
              className="inline-flex items-center gap-1.5 bg-navy-primary hover:bg-navy-deepest text-white text-xs font-semibold px-4 py-2 rounded-full shadow-xs transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Kembali ke Laporan</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // 3. Authority and Scope Calculations
  const roadAuthorityLower = (report.roadAuthority || "").toLowerCase();
  const isDesa = roadAuthorityLower === "desa";
  const isKabupaten = roadAuthorityLower === "kabupaten";
  const authorityLabel = formatRoadAuthorityLabel(report.roadAuthority);

  const isSeverityAuthorized = canVerifyReportSeverity(user, report);
  let isOperationalAuthorized = false;
  let effectiveVillageName = report.villageName;

  if (role === "admin_pemdes") {
    isOperationalAuthorized = isDesa;
    if (!effectiveVillageName && user?.wilayahId) {
      effectiveVillageName =
        user.wilayahId === 2
          ? "Lobener Lor"
          : `Wilayah #${user.wilayahId}`;
    }
  } else if (role === "admin_pu") {
    isOperationalAuthorized = isKabupaten;
    if (!effectiveVillageName) {
      effectiveVillageName = "Kabupaten Indramayu";
    }
  } else if (role === "super_admin") {
    isOperationalAuthorized = true;
    if (!effectiveVillageName) {
      effectiveVillageName = "Seluruh Wilayah";
    }
  }

  const handleDeleteSpam = async () => {
    if (!report.id) return;
    setDeleteError(null);
    try {
      await deleteSpamMutation.mutateAsync(report.id);
      setIsDeleteModalOpen(false);
      navigate(backPath, { replace: true });
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : "Gagal menghapus laporan spam.",
      );
    }
  };

  // 4. Render Redesigned Unified Detail View
  return (
    <div className="mx-auto w-full max-w-[1360px] flex flex-col gap-4 sm:gap-5">
      {/* A. Compact Executive Header */}
      <ReportDetailHeader
        reportId={report.id}
        reportTitle={report.title}
        createdAt={report.createdAt}
        villageName={effectiveVillageName}
        status={report.status}
        severity={report.severity}
        severityVerificationStatus={report.severityVerificationStatus}
        priorityScore={report.priorityScore}
        backPath={backPath}
        subtitle={
          subtitle ||
          "Ringkasan bukti visual, analisis AI, lokasi spasial, serta kontrol verifikasi dan penanganan."
        }
        roadAuthority={report.roadAuthority}
      />

      {/* Superadmin Moderation Bar */}
      {role === "super_admin" && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-red-50/75 dark:bg-red-950/20 border border-red-200/80 dark:border-red-900/40 rounded-2xl">
          <div className="flex items-center gap-2 text-xs text-red-900 dark:text-red-200">
            <ShieldAlert className="w-4 h-4 text-severity-berat shrink-0" aria-hidden="true" />
            <span>
              <strong>Moderasi Superadmin:</strong> Hapus laporan secara permanen jika terbukti tidak valid atau spam.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setIsDeleteModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-severity-berat hover:bg-red-700 text-white text-xs font-semibold shadow-xs transition-colors shrink-0 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Hapus Spam</span>
          </button>
        </div>
      )}

      {/* B. Proportional Two-Column Layout: Left 7 cols (Visual & Spatial) + Right 5 cols (Info, Actions, Timelines, Chat) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 w-full items-start">
        {/* LEFT COLUMN (7 cols): 1. Foto, 2. Ringkasan AI, 3. Lokasi */}
        <div className="lg:col-span-7 flex flex-col gap-4 sm:gap-5 min-w-0">
          <ReportImageCard
            key={report.imageUrl}
            imageUrl={report.imageUrl}
            title={report.title}
          />

          <ReportDetectionCard ai={report.ai} />

          <ReportLocationCard
            latitude={report.latitude}
            longitude={report.longitude}
            roadName={report.roadName}
            villageName={effectiveVillageName}
            roadAuthority={authorityLabel}
            status={report.status}
          />
        </div>

        {/* RIGHT COLUMN (5 cols): 1. Informasi, 2. Verifikasi Keparahan, 3. Update Status, 4. Riwayat Verifikasi, 5. Riwayat Status, 6. Chat */}
        <div className="lg:col-span-5 flex flex-col gap-4 sm:gap-5 min-w-0">
          <ReportInformationCard report={report} />

          <ReportSeverityUpdateCard
            key={report.id}
            reportId={report.id}
            officialSeverity={report.severity}
            verificationStatus={report.severityVerificationStatus}
            verifiedBy={report.severityVerifiedBy}
            verifiedAt={report.severityVerifiedAt}
            estimate={report.ai?.severityEstimate}
            isAuthorized={isSeverityAuthorized}
          />

          {isOperationalAuthorized ? (
            <ReportStatusUpdateCard
              reportId={report.id}
              initialStatus={report.status}
              initialHandlingNote={report.handlingNote}
              initialAssignedTo={report.assignedTo}
              existingEvidenceUrl={report.repairEvidenceUrl}
            />
          ) : (
            <section
              aria-label="Informasi kewenangan penanganan"
              className="rounded-2xl sm:rounded-card border border-amber-200/80 dark:border-amber-900/40 bg-white dark:bg-[#0D1A2D] shadow-[0_2px_12px_rgba(2,16,36,0.04)] p-4 sm:p-5 flex flex-col gap-3"
            >
              <div className="flex items-center gap-2.5">
                <span className="grid size-8 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 place-items-center shrink-0">
                  <Lock className="w-4 h-4" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-navy-deepest leading-tight">
                    Di Luar Kewenangan Penanganan
                  </h3>
                  <p className="text-[11px] text-muted dark:text-[#8FA4BA]">
                    Mode Pantau Saja (View-Only)
                  </p>
                </div>
              </div>

              <p className="text-xs text-slate-600 dark:text-[#AFC0D4] leading-relaxed">
                Laporan ini berklasifikasi{" "}
                <strong className="text-navy-primary dark:text-blue-pale">
                  {authorityLabel}
                </strong>
                . Pembaruan status operasional dan komunikasi tindak lanjut dikelola oleh{" "}
                <strong className="text-navy-deepest dark:text-white">
                  {getManagingEntity(report.roadAuthority)}
                </strong>
                .
              </p>
            </section>
          )}

          <ReportSeverityHistoryCard reportId={report.id} />

          <ReportStatusHistoryCard
            reportId={report.id}
            currentAssignedTo={report.assignedTo}
          />

          {isOperationalAuthorized && (
            <ReportChatCard
              reportId={report.id}
              reporterName={report.reporterName}
            />
          )}
        </div>
      </div>

      {/* Delete Spam Confirmation Modal (Superadmin Only) */}
      {role === "super_admin" &&
        isDeleteModalOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto overscroll-contain p-4 bg-navy-deepest/50 dark:bg-black/70 backdrop-blur-xs animate-in fade-in duration-200"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-report-heading"
          >
            <div className="bg-white dark:bg-[#0D1A2D] rounded-3xl border border-red-200 dark:border-red-900/40 shadow-2xl max-w-md w-full p-6 text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-950/40 text-severity-berat flex items-center justify-center mx-auto">
                <Trash2 className="w-6 h-6" />
              </div>
              <h3
                id="delete-report-heading"
                className="text-lg font-bold text-navy-deepest"
              >
                Hapus Laporan Spam?
              </h3>
              <p className="text-xs text-muted dark:text-[#AFC0D4] leading-relaxed">
                Laporan <strong>&ldquo;{report.title}&rdquo;</strong> (ID #
                {report.id}) akan dihapus secara permanen beserta berkas fotonya
                dari server. Tindakan ini tidak dapat dibatalkan.
              </p>

              {deleteError && (
                <p className="text-xs text-severity-berat bg-red-50 dark:bg-red-950/40 p-2.5 rounded-xl">
                  {deleteError}
                </p>
              )}

              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsDeleteModalOpen(false)}
                  disabled={deleteSpamMutation.isPending}
                  className="px-4 py-2 rounded-full text-xs font-semibold border border-slate-200 text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleDeleteSpam}
                  disabled={deleteSpamMutation.isPending}
                  className="px-5 py-2 rounded-full text-xs font-semibold bg-severity-berat hover:bg-red-700 text-white shadow-xs transition-colors cursor-pointer"
                >
                  {deleteSpamMutation.isPending
                    ? "Menghapus..."
                    : "Ya, Hapus Spam"}
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}

export default ReportDetailView;
