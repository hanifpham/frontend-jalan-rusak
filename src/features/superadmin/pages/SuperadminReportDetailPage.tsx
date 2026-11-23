import React from "react";
import { ReportDetailView } from "@/components/reports/ReportDetailView";

export function SuperadminReportDetailPage(): React.JSX.Element {
  return (
    <ReportDetailView
      role="super_admin"
      backPath="/superadmin/laporan"
      subtitle="Data pengamatan citra AI, koordinat spasial, verifikasi pelapor, dan supervisi penanganan Superadmin."
    />
  );
}

export default SuperadminReportDetailPage;
