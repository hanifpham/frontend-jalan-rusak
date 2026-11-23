import React, { useState } from "react";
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
      return "Tidak Teridentifikasi";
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

  // 1. Loading State: Skeleton structure preserving exact 12-column layout
  if (isLoading) {
    return (
      <div
        className="flex flex-col gap-6 max-w-full animate-pulse select-none"
        aria-busy="true"
        aria-label="Memuat detail laporan"
      >
        {/* Header Skeleton */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <div className="h-9 w-40 bg-gray-200 dark:bg-white/10 rounded-full" />
              <div className="h-8 w-20 bg-gray-200 dark:bg-white/10 rounded-full" />
              <div className="h-8 w-32 bg-gray-200 dark:bg-white/10 rounded-full" />
            </div>
            <div className="flex items-center gap-2">
              <div className="h-8 w-24 bg-gray-200 dark:bg-white/10 rounded-full" />
              <div className="h-8 w-24 bg-gray-200 dark:bg-white/10 rounded-full" />
              <div className="h-8 w-28 bg-gray-200 dark:bg-white/10 rounded-full" />
            </div>
          </div>
          <div className="h-8 w-80 bg-gray-200 dark:bg-white/10 rounded-lg mt-2" />
          <div className="h-4 w-96 bg-gray-150 dark:bg-white/5 rounded" />
        </div>

        {/* Desktop 12-Column Grid Skeletons */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 w-full items-start">
          {/* Left Column Skeletons (col-span-7) */}
          <div className="lg:col-span-7 flex flex-col gap-6">
            <div className="bg-white dark:bg-[#0D1A2D] rounded-card border border-blue-pale/40 dark:border-white/10 p-6 h-110 flex flex-col gap-4">
              <div className="h-6 w-48 bg-gray-200 dark:bg-white/10 rounded-lg" />
              <div className="flex-1 bg-gray-200 dark:bg-white/10 rounded-2xl" />
            </div>
            <div className="bg-white dark:bg-[#0D1A2D] rounded-card border border-blue-pale/40 dark:border-white/10 p-6 h-65 flex flex-col gap-4">
              <div className="h-6 w-40 bg-gray-200 dark:bg-white/10 rounded-lg" />
              <div className="flex-1 bg-gray-150 dark:bg-white/5 rounded-xl" />
            </div>
            <div className="bg-white dark:bg-[#0D1A2D] rounded-card border border-blue-pale/40 dark:border-white/10 p-6 h-80 flex flex-col gap-4">
              <div className="h-6 w-36 bg-gray-200 dark:bg-white/10 rounded-lg" />
              <div className="h-45 bg-gray-200 dark:bg-white/10 rounded-2xl" />
              <div className="grid grid-cols-2 gap-3">
                <div className="h-12 bg-gray-150 dark:bg-white/5 rounded-xl" />
                <div className="h-12 bg-gray-150 dark:bg-white/5 rounded-xl" />
              </div>
            </div>
          </div>

          {/* Right Column Skeletons (col-span-5) */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            <div className="bg-white dark:bg-[#0D1A2D] rounded-card border border-blue-pale/40 dark:border-white/10 p-6 h-100 flex flex-col gap-4">
              <div className="h-6 w-44 bg-gray-200 dark:bg-white/10 rounded-lg" />
              <div className="h-16 bg-gray-150 dark:bg-white/5 rounded-xl" />
              <div className="space-y-3 pt-2">
                <div className="h-4 bg-gray-150 dark:bg-white/5 rounded" />
                <div className="h-4 bg-gray-150 dark:bg-white/5 rounded" />
                <div className="h-4 bg-gray-150 dark:bg-white/5 rounded" />
                <div className="h-4 bg-gray-150 dark:bg-white/5 rounded" />
              </div>
            </div>
            <div className="bg-white dark:bg-[#0D1A2D] rounded-card border border-blue-pale/40 dark:border-white/10 p-6 h-90 flex flex-col gap-4">
              <div className="h-6 w-52 bg-gray-200 dark:bg-white/10 rounded-lg" />
              <div className="h-10 bg-gray-200 dark:bg-white/10 rounded-xl" />
              <div className="h-20 bg-gray-150 dark:bg-white/5 rounded-xl" />
              <div className="h-12 bg-gray-200 dark:bg-white/10 rounded-full" />
            </div>
            <div className="bg-white dark:bg-[#0D1A2D] rounded-card border border-blue-pale/40 dark:border-white/10 p-6 h-55 flex flex-col gap-4">
              <div className="h-6 w-44 bg-gray-200 dark:bg-white/10 rounded-lg" />
              <div className="flex-1 bg-gray-150 dark:bg-white/5 rounded-2xl" />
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
        ? `Laporan dengan ID #${id} tidak ditemukan pada basis data sistem.`
        : errorMessage;

    return (
      <div className="flex flex-col gap-6 max-w-full py-8">
        <div>
          <Link
            to={backPath}
            className="inline-flex items-center gap-2 bg-white dark:bg-[#0D1A2D] hover:bg-canvas dark:hover:bg-white/5 border border-blue-pale/40 dark:border-white/10 px-4 py-2 rounded-full text-[13px] font-semibold text-navy-deepest shadow-xs transition-colors select-none"
          >
            <ArrowLeft
              className="w-4 h-4 text-navy-primary dark:text-blue-pale"
              aria-hidden="true"
            />
            <span>Kembali ke Laporan</span>
          </Link>
        </div>

        <div className="bg-white dark:bg-[#0D1A2D] rounded-card border border-blue-pale/40 dark:border-white/10 shadow-sm p-10 flex flex-col items-center justify-center text-center gap-4 max-w-xl mx-auto w-full">
          <div className="w-16 h-16 rounded-full bg-red-50 dark:bg-red-950/30 text-severity-berat flex items-center justify-center">
            <AlertCircle className="w-8 h-8" aria-hidden="true" />
          </div>

          <div className="space-y-1">
            <h2 className="text-xl font-bold text-navy-deepest">
              {isForbidden ? "Akses Ditolak" : "Laporan Tidak Ditemukan"}
            </h2>
            <p className="text-xs text-muted dark:text-[#AFC0D4] max-w-md leading-relaxed">
              {errorDescription}
            </p>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => refetch()}
              className="inline-flex items-center gap-2 bg-canvas dark:bg-[#12233A] hover:bg-gray-200 dark:hover:bg-white/10 text-navy-deepest text-xs font-semibold px-4 py-2.5 rounded-full transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              <span>Coba Lagi</span>
            </button>

            <Link
              to={backPath}
              className="inline-flex items-center gap-2 bg-navy-primary hover:bg-navy-deepest text-white text-xs font-semibold px-5 py-2.5 rounded-full shadow-sm transition-colors"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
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

  // Determine operational permissions per role
  let isSeverityAuthorized = false;
  let isOperationalAuthorized = false;
  let effectiveVillageName = report.villageName;

  if (role === "admin_pemdes") {
    // Admin Pemdes can only operate on Desa roads in their assigned village
    isSeverityAuthorized = isDesa;
    isOperationalAuthorized = isDesa;
    if (!effectiveVillageName && user?.wilayahId) {
      effectiveVillageName =
        user.wilayahId === 2
          ? "Lobener Lor"
          : `Wilayah #${user.wilayahId}`;
    }
  } else if (role === "admin_pu") {
    // Admin PU can monitor all roads, but only operate on Kabupaten roads
    isSeverityAuthorized = isKabupaten;
    isOperationalAuthorized = isKabupaten;
    if (!effectiveVillageName) {
      effectiveVillageName = "Kabupaten Indramayu";
    }
  } else if (role === "super_admin") {
    // Superadmin has global supervision authority
    isSeverityAuthorized = true;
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
        err instanceof Error ? err.message : "Gagal menghapus laporan spam."
      );
    }
  };

  // 4. Render Live Unified Detail View
  return (
    <div className="flex flex-col gap-6 max-w-full">
      {/* HEADER: Back Button, ID, Wilayah, Authority & Status Badges */}
      <div className="flex flex-col gap-3">
        <ReportDetailHeader
          reportId={report.id}
          villageName={effectiveVillageName}
          status={report.status}
          severity={report.severity}
          priorityScore={report.priorityScore}
          backPath={backPath}
          subtitle={
            subtitle ||
            "Data pengamatan citra AI, koordinat spasial, verifikasi pelapor, dan tindak lanjut penanganan teknis."
          }
          roadAuthority={report.roadAuthority}
        />

        {/* Superadmin Moderation Bar */}
        {role === "super_admin" && (
          <div className="flex items-center justify-between p-3.5 bg-red-50/70 dark:bg-red-950/20 border border-red-200 dark:border-red-900/40 rounded-2xl">
            <div className="flex items-center gap-2.5 text-xs text-red-900 dark:text-red-200">
              <ShieldAlert className="w-4 h-4 text-severity-berat shrink-0" />
              <span>
                <strong>Aksi Superadmin:</strong> Jika laporan ini terbukti tidak valid atau spam, Anda dapat menghapusnya secara permanen dari sistem.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setIsDeleteModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-severity-berat hover:bg-red-700 text-white text-xs font-semibold shadow-xs transition-colors shrink-0 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Tandai &amp; Hapus Spam</span>
            </button>
          </div>
        )}
      </div>

      {/* DESKTOP CONTENT GRID: col-span-7 (Left) + col-span-5 (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 w-full items-start">
        {/* LEFT COLUMN: Foto, Deteksi AI, Lokasi Laporan */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          {/* Card 1: Foto Kerusakan Jalan (dengan loading state & lightbox) */}
          <ReportImageCard
            imageUrl={report.imageUrl}
            title={report.title}
            detections={report.detections}
          />

          {/* Card 2: Hasil Deteksi AI */}
          <ReportDetectionCard
            damageType={report.damageType}
            detections={report.detections}
            modelVersion={report.aiModel}
            confidence={report.aiConfidence}
          />

          {/* Card 3: Lokasi Laporan (Peta Leaflet & Koordinat GPS) */}
          <ReportLocationCard
            latitude={report.latitude}
            longitude={report.longitude}
            roadName={report.roadName}
            villageName={effectiveVillageName}
            roadAuthority={authorityLabel}
            status={report.status}
          />
        </div>

        {/* RIGHT COLUMN: Informasi Laporan, Riwayat Status, Penilaian Severity, Update Status, Chat */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          {/* Card 1: Informasi Laporan Lengkap */}
          <ReportInformationCard report={report} />

          {/* Card 2: Riwayat Perubahan Status (Timeline Audit Trail) */}
          <ReportStatusHistoryCard reportId={report.id} />

          {/* Card 3: Penilaian Tingkat Keparahan Resmi (Gated) */}
          <ReportSeverityUpdateCard
            reportId={report.id}
            initialSeverity={report.severity}
            isAuthorized={isSeverityAuthorized}
            authorityLabel={authorityLabel}
          />

          {/* Gated Operational Actions: Status Update & Chat */}
          {isOperationalAuthorized ? (
            <>
              {/* Card 3: Update Status Penanganan (dengan ditugaskan_ke & foto bukti) */}
              <ReportStatusUpdateCard
                reportId={report.id}
                initialStatus={report.status}
                initialHandlingNote={report.handlingNote}
                initialAssignedTo={report.assignedTo}
                existingEvidenceUrl={report.repairEvidenceUrl}
              />

              {/* Card 4: Chat dengan Pelapor */}
              <ReportChatCard
                reportId={report.id}
                reporterName={report.reporterName}
              />
            </>
          ) : (
            /* View-Only Mode Notice for Admin PU viewing outside kabupaten roads */
            <div className="bg-white dark:bg-[#0D1A2D] rounded-card border border-amber-200 dark:border-amber-900/40 shadow-sm p-6 flex flex-col gap-4">
              <div className="flex items-center gap-2.5 pb-3 border-b border-gray-100 dark:border-white/10">
                <div className="w-9 h-9 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <Lock className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-[15px] font-bold text-navy-deepest">
                    Di Luar Kewenangan Penanganan
                  </h3>
                  <p className="text-[12px] text-muted dark:text-[#8FA4BA]">
                    Mode Pantau Saja (View-Only)
                  </p>
                </div>
              </div>

              <p className="text-[13px] text-navy-deepest dark:text-[#AFC0D4] leading-relaxed">
                Laporan ini berklasifikasi wewenang{" "}
                <strong className="text-navy-primary dark:text-blue-pale font-bold">
                  {authorityLabel}
                </strong>
                . Sesuai regulasi pembagian wewenang infrastruktur jalan, Admin Dinas PUPR Kabupaten hanya memiliki akses pemantauan (view-only). Pembaruan status operasional dan komunikasi tindak lanjut dikelola langsung oleh{" "}
                <strong className="font-semibold text-navy-deepest dark:text-white">
                  {getManagingEntity(report.roadAuthority)}
                </strong>
                .
              </p>

              <div className="flex items-center gap-2 p-3 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/40 text-[12px] text-amber-900 dark:text-amber-300 font-semibold">
                <ShieldAlert className="w-4 h-4 shrink-0 text-amber-700 dark:text-amber-400" aria-hidden="true" />
                <span>Laporan ini berada di luar kewenangan update Admin PU.</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Delete Spam Confirmation Modal (Superadmin Only) */}
      {role === "super_admin" && isDeleteModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-deepest/50 dark:bg-black/70 backdrop-blur-xs animate-in fade-in duration-200"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white dark:bg-[#0D1A2D] rounded-3xl border border-red-200 dark:border-red-900/40 shadow-2xl max-w-md w-full p-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-950/40 text-severity-berat flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-navy-deepest">
              Hapus Laporan Spam?
            </h3>
            <p className="text-xs text-muted dark:text-[#AFC0D4] leading-relaxed">
              Laporan <strong>&ldquo;{report.title}&rdquo;</strong> (ID #{report.id}) akan dihapus secara permanen beserta berkas fotonya dari server. Tindakan ini tidak dapat dibatalkan.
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
                {deleteSpamMutation.isPending ? "Menghapus..." : "Ya, Hapus Spam"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ReportDetailView;
