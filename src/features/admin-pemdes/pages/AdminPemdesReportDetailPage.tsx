import React from "react";
import { ReportDetailView } from "@/components/reports/ReportDetailView";

export function AdminPemdesReportDetailPage(): React.JSX.Element {
  return (
    <ReportDetailView
      role="admin_pemdes"
      backPath="/pemdes/laporan"
      subtitle="Data pengamatan citra AI, koordinat spasial, verifikasi pelapor, dan kontrol penanganan Pemdes."
    />
  );
}

export default AdminPemdesReportDetailPage;
