import React, { useState, useEffect, useMemo } from "react";
import { useSettings } from "@/hooks/useSettings";
import { useAdminLaporan } from "@/features/admin-pemdes/api/useAdminPemdesData";
import { getDateRangeFromFilter } from "@/lib/date";
import { ReportPageHeader } from "@/components/reports/ReportPageHeader";
import { ReportScopeChips } from "@/components/reports/ReportScopeChips";
import {
  ReportFilters,
  type StatusFilterValue,
  type AuthorityFilterValue,
  type SeverityFilterValue,
  type DateFilterValue,
  type SortFilterValue,
} from "@/components/reports/ReportFilters";
import { ReportTable } from "@/components/reports/ReportTable";
import { ReportPagination } from "@/components/reports/ReportPagination";

export function AdminPUReportsPage(): React.JSX.Element {
  const { data: settings } = useSettings();

  // Backend pagination states (standard pageSize = 10)
  const [page, setPage] = useState(1);
  const pageSize = 10;

  // Filter states
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [status, setStatus] = useState<StatusFilterValue>("all");
  const [authority, setAuthority] = useState<AuthorityFilterValue>("all");
  const [severity, setSeverity] = useState<SeverityFilterValue>("all");
  const [dateFilter, setDateFilter] = useState<DateFilterValue>("all");
  const [sortBy, setSortBy] = useState<SortFilterValue>("newest");

  // Debounce search query by 300ms before sending to backend API
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  // Derive date range for backend query
  const { start_date, end_date } = useMemo(
    () => getDateRangeFromFilter(dateFilter),
    [dateFilter],
  );

  // Query live backend endpoint with true server-side pagination & filtering:
  // PU-5.1: Admin PU views reports from all road authorities, or filtered by jenis_jalan if chosen
  const {
    data: laporanData,
    isLoading,
    error,
    refetch,
  } = useAdminLaporan({
    page,
    limit: pageSize,
    status: status !== "all" ? status : undefined,
    severity: severity !== "all" ? severity : undefined,
    search: debouncedSearch.trim() || undefined,
    jenis_jalan: authority !== "all" ? authority : undefined,
    start_date,
    end_date,
    sort_by: sortBy === "oldest" ? "oldest" : "newest",
  });

  const displayedReports = laporanData?.reports || [];
  const totalReports = laporanData?.total ?? 0;

  // Handlers with page reset
  const handleSearchChange = (val: string) => {
    setSearch(val);
  };

  const handleStatusChange = (val: StatusFilterValue) => {
    setStatus(val);
    setPage(1);
  };

  const handleAuthorityChange = (val: AuthorityFilterValue) => {
    setAuthority(val);
    setPage(1);
  };

  const handleSeverityChange = (val: SeverityFilterValue) => {
    setSeverity(val);
    setPage(1);
  };

  const handleDateFilterChange = (val: DateFilterValue) => {
    setDateFilter(val);
    setPage(1);
  };

  const handleSortByChange = (val: SortFilterValue) => {
    setSortBy(val);
    setPage(1);
  };

  const handleResetFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setStatus("all");
    setAuthority("all");
    setSeverity("all");
    setDateFilter("all");
    setSortBy("newest");
    setPage(1);
  };

  const isFiltered =
    (status !== "all" ||
      authority !== "all" ||
      severity !== "all" ||
      debouncedSearch.trim() !== "" ||
      dateFilter !== "all") &&
    totalReports === 0;

  const scopeLabelDisplay = useMemo(() => {
    if (authority === "all") return "Semua Kewenangan";
    return `Jalan ${authority.charAt(0).toUpperCase() + authority.slice(1)}`;
  }, [authority]);

  return (
    <div className="flex flex-col gap-6 max-w-full">
      {/* 1. Header & Subtitle */}
      <ReportPageHeader
        title="Daftar Laporan Kerusakan Jalan"
        subtitle="Pusat inventarisasi dan pemantauan laporan kerusakan jalan seluruh kewenangan di Kabupaten Indramayu."
      />

      {/* 2. Scope Chips (Lokasi, Wewenang & Counter from Backend Total) */}
      <ReportScopeChips
        locationLabel="Kabupaten Indramayu"
        scopeLabel={scopeLabelDisplay}
        totalReports={totalReports}
        isLoading={isLoading}
      />

      {/* 3. Toolbar & Filters (Search, Status, Kewenangan, Severity, Date, Sort, Reset, Export) */}
      <ReportFilters
        search={search}
        onSearchChange={handleSearchChange}
        searchPlaceholder="Cari berdasarkan judul, deskripsi, atau pelapor..."
        status={status}
        onStatusChange={handleStatusChange}
        authority={authority}
        onAuthorityChange={handleAuthorityChange}
        severity={severity}
        onSeverityChange={handleSeverityChange}
        dateFilter={dateFilter}
        onDateFilterChange={handleDateFilterChange}
        sortBy={sortBy}
        onSortByChange={handleSortByChange}
        onReset={handleResetFilters}
      />

      {/* 4. Main Table Card */}
      <div className="bg-white dark:bg-[#0D1A2D] rounded-card border border-blue-pale/40 dark:border-white/10 shadow-sm p-6 flex flex-col gap-4 overflow-hidden">
        <ReportTable
          reports={displayedReports}
          isLoading={isLoading}
          error={error instanceof Error ? error.message : null}
          onRetry={refetch}
          scopeLabel="Seluruh Kewenangan Jalan"
          detailPathPrefix="/pu/laporan"
          density={settings?.preferences?.report_display_preference}
          isFiltered={isFiltered}
          onResetFilters={handleResetFilters}
          showAuthorityColumn={true}
        />

        {/* Table Footer with True Backend Pagination */}
        <ReportPagination
          currentPage={page}
          totalItems={totalReports}
          pageSize={pageSize}
          onPageChange={setPage}
        />
      </div>
    </div>
  );
}

export default AdminPUReportsPage;
