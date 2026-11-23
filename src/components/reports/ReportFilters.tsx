import React, { useState, useRef, useEffect, useMemo } from "react";
import {
  Search,
  Filter,
  AlertTriangle,
  Calendar,
  ArrowUpDown,
  RotateCcw,
  Download,
  ChevronDown,
  Check,
  Building2,
  MapPin,
} from "lucide-react";
import { ReportExportModal } from "./ReportExportModal";
import { getDateRangeFromFilter } from "@/lib/date";
import { cn } from "@/lib/utils";

export type StatusFilterValue =
  | "all"
  | "menunggu"
  | "proses"
  | "selesai"
  | "ditolak";
export type AuthorityFilterValue =
  | "all"
  | "desa"
  | "kabupaten"
  | "provinsi"
  | "nasional";
export type SeverityFilterValue =
  | "all"
  | "ringan"
  | "sedang"
  | "berat"
  | "belum_dinilai";
export type DateFilterValue =
  | "all"
  | "today"
  | "this_week"
  | "this_month"
  | "custom";
export type SortFilterValue = "newest" | "oldest" | "default";

export interface ReportFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  status: StatusFilterValue;
  onStatusChange: (status: StatusFilterValue) => void;
  authority?: AuthorityFilterValue;
  onAuthorityChange?: (authority: AuthorityFilterValue) => void;
  allowedAuthorities?: AuthorityFilterValue[];
  wilayahId?: string;
  onWilayahChange?: (wilayahId: string) => void;
  wilayahList?: Array<{ id: number; nama: string; tipe?: string }>;
  severity: SeverityFilterValue;
  onSeverityChange: (severity: SeverityFilterValue) => void;
  dateFilter: DateFilterValue;
  onDateFilterChange: (dateFilter: DateFilterValue) => void;
  customStartDate?: string;
  onCustomStartDateChange?: (val: string) => void;
  customEndDate?: string;
  onCustomEndDateChange?: (val: string) => void;
  sortBy: SortFilterValue;
  onSortByChange: (sortBy: SortFilterValue) => void;
  onReset: () => void;
  onExport?: () => void;
  searchPlaceholder?: string;
}

export function ReportFilters({
  search,
  onSearchChange,
  status,
  onStatusChange,
  authority,
  onAuthorityChange,
  allowedAuthorities,
  wilayahId,
  onWilayahChange,
  wilayahList,
  severity,
  onSeverityChange,
  dateFilter,
  onDateFilterChange,
  customStartDate,
  onCustomStartDateChange,
  customEndDate,
  onCustomEndDateChange,
  sortBy,
  onSortByChange,
  onReset,
  onExport,
  searchPlaceholder,
}: ReportFiltersProps): React.JSX.Element {
  const [openDropdown, setOpenDropdown] = useState<
    "status" | "authority" | "wilayah" | "severity" | "date" | "sort" | null
  >(null);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Close dropdown on outside click or escape
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpenDropdown(null);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpenDropdown(null);
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const toggleDropdown = (
    name: "status" | "authority" | "wilayah" | "severity" | "date" | "sort",
  ) => {
    setOpenDropdown((prev) => (prev === name ? null : name));
  };

  const statusLabels: Record<StatusFilterValue, string> = {
    all: "Semua",
    menunggu: "Menunggu",
    proses: "Proses",
    selesai: "Selesai",
    ditolak: "Ditolak",
  };

  const authorityLabels: Record<AuthorityFilterValue, string> = {
    all: "Semua Kewenangan",
    desa: "Desa",
    kabupaten: "Kabupaten",
    provinsi: "Provinsi",
    nasional: "Nasional",
  };

  const severityLabels: Record<SeverityFilterValue, string> = {
    all: "Semua",
    ringan: "Ringan",
    sedang: "Sedang",
    berat: "Berat",
    belum_dinilai: "Belum Dinilai",
  };

  const dateLabels: Record<DateFilterValue, string> = {
    all: "Semua",
    today: "Hari Ini",
    this_week: "Minggu Ini",
    this_month: "Bulan Ini",
    custom: "Kustom",
  };

  const sortLabels: Record<SortFilterValue, string> = {
    default: "Default",
    newest: "Terbaru",
    oldest: "Terlama",
  };

  const selectedWilayahLabel = useMemo(() => {
    if (!wilayahId || wilayahId === "all") return "Semua Wilayah";
    const found = (wilayahList || []).find((w) => String(w.id) === String(wilayahId));
    if (!found) return `Wilayah #${wilayahId}`;
    return found.nama.toLowerCase().startsWith("desa ") ? found.nama : `Desa ${found.nama}`;
  }, [wilayahId, wilayahList]);

  const effectiveAuthorities: AuthorityFilterValue[] =
    allowedAuthorities && allowedAuthorities.length > 0
      ? allowedAuthorities
      : ["all", "desa", "kabupaten", "provinsi", "nasional"];

  const exportFilters = useMemo(() => {
    const { start_date, end_date } = getDateRangeFromFilter(
      dateFilter,
      customStartDate,
      customEndDate,
    );
    const params: Record<string, string | number | undefined> = {};
    if (search && search.trim() !== "") params.search = search.trim();
    if (status && status !== "all") params.status = status;
    if (severity && severity !== "all") params.severity = severity;
    if (authority && authority !== "all") params.jenis_jalan = authority;
    if (wilayahId && wilayahId !== "all") params.wilayah_id = wilayahId;
    if (start_date) params.start_date = start_date;
    if (end_date) params.end_date = end_date;
    if (sortBy && sortBy !== "default") params.sort_by = sortBy;
    return params;
  }, [
    search,
    status,
    severity,
    authority,
    wilayahId,
    dateFilter,
    customStartDate,
    customEndDate,
    sortBy,
  ]);

  const handleExportClick = () => {
    if (onExport) {
      onExport();
    } else {
      setExportModalOpen(true);
    }
  };

  return (
    <div
      ref={containerRef}
      className="flex flex-col gap-3.5 w-full select-none"
    >
      {/* Row 1: Search & Filter Pills */}
      <div className="flex items-center gap-3 flex-wrap">
        {/* Search Input */}
        <div className="flex-1 min-w-64 sm:min-w-72 relative flex items-center bg-white dark:bg-[#0D1A2D] border border-blue-pale/50 dark:border-white/10 rounded-full px-4 py-2 shadow-xs transition-all focus-within:border-navy-primary focus-within:ring-1 focus-within:ring-navy-primary">
          <Search
            className="w-4 h-4 text-muted dark:text-[#8FA4BA] mr-2 shrink-0"
            aria-hidden="true"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={
              searchPlaceholder ||
              "Cari berdasarkan judul, deskripsi, atau pelapor..."
            }
            className="w-full bg-transparent border-0 p-0 text-[13px] text-navy-deepest dark:text-white placeholder:text-muted/70 dark:placeholder:text-[#8FA4BA] focus:outline-none focus:ring-0"
          />
        </div>

        {/* 1. Status Filter */}
        <div className="relative">
          <button
            type="button"
            onClick={() => toggleDropdown("status")}
            className={cn(
              "inline-flex items-center gap-2 bg-white dark:bg-[#0D1A2D] hover:bg-canvas dark:hover:bg-white/5 border border-blue-pale/50 dark:border-white/10 px-4 py-2 rounded-full text-[13px] font-medium text-navy-deepest dark:text-white shadow-xs transition-colors cursor-pointer",
              openDropdown === "status" &&
                "ring-2 ring-blue-medium/30 border-blue-medium",
            )}
            aria-expanded={openDropdown === "status"}
            aria-haspopup="true"
          >
            <Filter
              className="w-4 h-4 text-blue-medium shrink-0"
              aria-hidden="true"
            />
            <span>
              Status:{" "}
              <b className="font-semibold text-navy-deepest dark:text-blue-pale">
                {statusLabels[status]}
              </b>
            </span>
            <ChevronDown
              className={cn(
                "w-3.5 h-3.5 text-muted dark:text-[#8FA4BA] transition-transform duration-200",
                openDropdown === "status" && "rotate-180",
              )}
              aria-hidden="true"
            />
          </button>

          {openDropdown === "status" && (
            <div className="absolute left-0 mt-2 w-48 bg-white dark:bg-[#0D1A2D] border border-blue-pale/50 dark:border-white/10 rounded-2xl shadow-xl py-2 z-50 animate-in fade-in zoom-in-95 duration-100">
              {(
                [
                  "all",
                  "menunggu",
                  "proses",
                  "selesai",
                  "ditolak",
                ] as StatusFilterValue[]
              ).map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => {
                    onStatusChange(val);
                    setOpenDropdown(null);
                  }}
                  className={cn(
                    "w-full text-left px-4 py-2 text-[13px] flex items-center justify-between hover:bg-canvas dark:hover:bg-white/5 transition-colors cursor-pointer",
                    status === val
                      ? "font-bold text-navy-primary dark:text-blue-pale bg-blue-pale/20 dark:bg-[#5483B3]/20"
                      : "text-navy-deepest dark:text-[#AFC0D4]",
                  )}
                >
                  <span>{statusLabels[val]}</span>
                  {status === val && (
                    <Check
                      className="w-4 h-4 text-navy-primary dark:text-blue-pale"
                      aria-hidden="true"
                    />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 2. Authority / Kewenangan Filter (Hanya tampil jika authority & onAuthorityChange diberikan) */}
        {authority !== undefined && onAuthorityChange !== undefined && (
          <div className="relative">
            <button
              type="button"
              onClick={() => toggleDropdown("authority")}
              className={cn(
                "inline-flex items-center gap-2 bg-white dark:bg-[#0D1A2D] hover:bg-canvas dark:hover:bg-white/5 border border-blue-pale/50 dark:border-white/10 px-4 py-2 rounded-full text-[13px] font-medium text-navy-deepest dark:text-white shadow-xs transition-colors cursor-pointer",
                openDropdown === "authority" &&
                  "ring-2 ring-blue-medium/30 border-blue-medium",
              )}
              aria-expanded={openDropdown === "authority"}
              aria-haspopup="true"
            >
              <Building2
                className="w-4 h-4 text-blue-medium shrink-0"
                aria-hidden="true"
              />
              <span>
                Kewenangan:{" "}
                <b className="font-semibold text-navy-deepest dark:text-blue-pale">
                  {authorityLabels[authority]}
                </b>
              </span>
              <ChevronDown
                className={cn(
                  "w-3.5 h-3.5 text-muted dark:text-[#8FA4BA] transition-transform duration-200",
                  openDropdown === "authority" && "rotate-180",
                )}
                aria-hidden="true"
              />
            </button>

            {openDropdown === "authority" && (
              <div className="absolute left-0 mt-2 w-52 bg-white dark:bg-[#0D1A2D] border border-blue-pale/50 dark:border-white/10 rounded-2xl shadow-xl py-2 z-50 animate-in fade-in zoom-in-95 duration-100">
                {effectiveAuthorities.map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => {
                      onAuthorityChange(val);
                      setOpenDropdown(null);
                    }}
                    className={cn(
                      "w-full text-left px-4 py-2 text-[13px] flex items-center justify-between hover:bg-canvas dark:hover:bg-white/5 transition-colors cursor-pointer",
                      authority === val
                        ? "font-bold text-navy-primary dark:text-blue-pale bg-blue-pale/20 dark:bg-[#5483B3]/20"
                        : "text-navy-deepest dark:text-[#AFC0D4]",
                    )}
                  >
                    <span>{authorityLabels[val]}</span>
                    {authority === val && (
                      <Check
                        className="w-4 h-4 text-navy-primary dark:text-blue-pale"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 3. Wilayah Filter (Tampil jika wilayahId & onWilayahChange diberikan untuk PU & Superadmin) */}
        {wilayahId !== undefined && onWilayahChange !== undefined && (
          <div className="relative">
            <button
              type="button"
              onClick={() => toggleDropdown("wilayah")}
              className={cn(
                "inline-flex items-center gap-2 bg-white dark:bg-[#0D1A2D] hover:bg-canvas dark:hover:bg-white/5 border border-blue-pale/50 dark:border-white/10 px-4 py-2 rounded-full text-[13px] font-medium text-navy-deepest dark:text-white shadow-xs transition-colors cursor-pointer",
                openDropdown === "wilayah" &&
                  "ring-2 ring-blue-medium/30 border-blue-medium",
              )}
              aria-expanded={openDropdown === "wilayah"}
              aria-haspopup="true"
            >
              <MapPin
                className="w-4 h-4 text-blue-medium shrink-0"
                aria-hidden="true"
              />
              <span>
                Wilayah:{" "}
                <b className="font-semibold text-navy-deepest dark:text-blue-pale max-w-36 truncate inline-block align-bottom">
                  {selectedWilayahLabel}
                </b>
              </span>
              <ChevronDown
                className={cn(
                  "w-3.5 h-3.5 text-muted dark:text-[#8FA4BA] transition-transform duration-200",
                  openDropdown === "wilayah" && "rotate-180",
                )}
                aria-hidden="true"
              />
            </button>

            {openDropdown === "wilayah" && (
              <div className="absolute left-0 mt-2 w-56 max-h-64 overflow-y-auto bg-white dark:bg-[#0D1A2D] border border-blue-pale/50 dark:border-white/10 rounded-2xl shadow-xl py-2 z-50 animate-in fade-in zoom-in-95 duration-100">
                <button
                  type="button"
                  onClick={() => {
                    onWilayahChange("all");
                    setOpenDropdown(null);
                  }}
                  className={cn(
                    "w-full text-left px-4 py-2 text-[13px] flex items-center justify-between hover:bg-canvas dark:hover:bg-white/5 transition-colors cursor-pointer",
                    wilayahId === "all"
                      ? "font-bold text-navy-primary dark:text-blue-pale bg-blue-pale/20 dark:bg-[#5483B3]/20"
                      : "text-navy-deepest dark:text-[#AFC0D4]",
                  )}
                >
                  <span>Semua Wilayah</span>
                  {wilayahId === "all" && (
                    <Check
                      className="w-4 h-4 text-navy-primary dark:text-blue-pale"
                      aria-hidden="true"
                    />
                  )}
                </button>

                {(wilayahList || []).map((w) => {
                  const val = String(w.id);
                  const isSelected = wilayahId === val;
                  const label = w.nama.toLowerCase().startsWith("desa ")
                    ? w.nama
                    : `Desa ${w.nama}`;
                  return (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => {
                        onWilayahChange(val);
                        setOpenDropdown(null);
                      }}
                      className={cn(
                        "w-full text-left px-4 py-2 text-[13px] flex items-center justify-between hover:bg-canvas dark:hover:bg-white/5 transition-colors cursor-pointer",
                        isSelected
                          ? "font-bold text-navy-primary dark:text-blue-pale bg-blue-pale/20 dark:bg-[#5483B3]/20"
                          : "text-navy-deepest dark:text-[#AFC0D4]",
                      )}
                    >
                      <span className="truncate">{label}</span>
                      {isSelected && (
                        <Check
                          className="w-4 h-4 text-navy-primary dark:text-blue-pale shrink-0"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* 4. Keparahan / Severity Filter (Wajib Aktif untuk seluruh role) */}
        <div className="relative">
          <button
            type="button"
            onClick={() => toggleDropdown("severity")}
            className={cn(
              "inline-flex items-center gap-2 bg-white dark:bg-[#0D1A2D] hover:bg-canvas dark:hover:bg-white/5 border border-blue-pale/50 dark:border-white/10 px-4 py-2 rounded-full text-[13px] font-medium text-navy-deepest dark:text-white shadow-xs transition-colors cursor-pointer",
              openDropdown === "severity" &&
                "ring-2 ring-blue-medium/30 border-blue-medium",
            )}
            aria-expanded={openDropdown === "severity"}
            aria-haspopup="true"
          >
            <AlertTriangle
              className="w-4 h-4 text-blue-medium shrink-0"
              aria-hidden="true"
            />
            <span>
              Keparahan:{" "}
              <b className="font-semibold text-navy-deepest dark:text-blue-pale">
                {severityLabels[severity]}
              </b>
            </span>
            <ChevronDown
              className={cn(
                "w-3.5 h-3.5 text-muted dark:text-[#8FA4BA] transition-transform duration-200",
                openDropdown === "severity" && "rotate-180",
              )}
              aria-hidden="true"
            />
          </button>

          {openDropdown === "severity" && (
            <div className="absolute left-0 mt-2 w-48 bg-white dark:bg-[#0D1A2D] border border-blue-pale/50 dark:border-white/10 rounded-2xl shadow-xl py-2 z-50 animate-in fade-in zoom-in-95 duration-100">
              {(
                [
                  "all",
                  "ringan",
                  "sedang",
                  "berat",
                  "belum_dinilai",
                ] as SeverityFilterValue[]
              ).map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => {
                    onSeverityChange(val);
                    setOpenDropdown(null);
                  }}
                  className={cn(
                    "w-full text-left px-4 py-2 text-[13px] flex items-center justify-between hover:bg-canvas dark:hover:bg-white/5 transition-colors cursor-pointer",
                    severity === val
                      ? "font-bold text-navy-primary dark:text-blue-pale bg-blue-pale/20 dark:bg-[#5483B3]/20"
                      : "text-navy-deepest dark:text-[#AFC0D4]",
                  )}
                >
                  <span>{severityLabels[val]}</span>
                  {severity === val && (
                    <Check
                      className="w-4 h-4 text-navy-primary dark:text-blue-pale"
                      aria-hidden="true"
                    />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 5. Tanggal / Date Filter */}
        <div className="relative">
          <button
            type="button"
            onClick={() => toggleDropdown("date")}
            className={cn(
              "inline-flex items-center gap-2 bg-white dark:bg-[#0D1A2D] hover:bg-canvas dark:hover:bg-white/5 border border-blue-pale/50 dark:border-white/10 px-4 py-2 rounded-full text-[13px] font-medium text-navy-deepest dark:text-white shadow-xs transition-colors cursor-pointer",
              openDropdown === "date" &&
                "ring-2 ring-blue-medium/30 border-blue-medium",
            )}
            aria-expanded={openDropdown === "date"}
            aria-haspopup="true"
          >
            <Calendar
              className="w-4 h-4 text-blue-medium shrink-0"
              aria-hidden="true"
            />
            <span>
              Tanggal:{" "}
              <b className="font-semibold text-navy-deepest dark:text-blue-pale">
                {dateLabels[dateFilter]}
              </b>
            </span>
            <ChevronDown
              className={cn(
                "w-3.5 h-3.5 text-muted dark:text-[#8FA4BA] transition-transform duration-200",
                openDropdown === "date" && "rotate-180",
              )}
              aria-hidden="true"
            />
          </button>

          {openDropdown === "date" && (
            <div className="absolute left-0 mt-2 w-48 bg-white dark:bg-[#0D1A2D] border border-blue-pale/50 dark:border-white/10 rounded-2xl shadow-xl py-2 z-50 animate-in fade-in zoom-in-95 duration-100">
              {(
                [
                  "all",
                  "today",
                  "this_week",
                  "this_month",
                  "custom",
                ] as DateFilterValue[]
              ).map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => {
                    onDateFilterChange(val);
                    setOpenDropdown(null);
                  }}
                  className={cn(
                    "w-full text-left px-4 py-2 text-[13px] flex items-center justify-between hover:bg-canvas dark:hover:bg-white/5 transition-colors cursor-pointer",
                    dateFilter === val
                      ? "font-bold text-navy-primary dark:text-blue-pale bg-blue-pale/20 dark:bg-[#5483B3]/20"
                      : "text-navy-deepest dark:text-[#AFC0D4]",
                  )}
                >
                  <span>{dateLabels[val]}</span>
                  {dateFilter === val && (
                    <Check
                      className="w-4 h-4 text-navy-primary dark:text-blue-pale"
                      aria-hidden="true"
                    />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 6. Custom Date Range Pickers (Tampil jika dateFilter === 'custom') */}
        {dateFilter === "custom" && (
          <div className="inline-flex items-center gap-2 bg-white dark:bg-[#0D1A2D] border border-blue-pale/50 dark:border-white/10 rounded-full px-3 py-1.5 shadow-xs text-xs">
            <span className="text-muted dark:text-[#8FA4BA] font-medium">Dari:</span>
            <input
              type="date"
              value={customStartDate || ""}
              onChange={(e) => onCustomStartDateChange?.(e.target.value)}
              className="bg-transparent border-0 text-navy-deepest dark:text-white text-xs p-0 focus:outline-none"
            />
            <span className="text-muted dark:text-[#8FA4BA] font-medium">Sampai:</span>
            <input
              type="date"
              value={customEndDate || ""}
              min={customStartDate || undefined}
              onChange={(e) => onCustomEndDateChange?.(e.target.value)}
              className="bg-transparent border-0 text-navy-deepest dark:text-white text-xs p-0 focus:outline-none"
            />
          </div>
        )}
      </div>

      {/* Row 2: Sort, Reset & Export */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3 flex-wrap">
          {/* Sorting Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => toggleDropdown("sort")}
              className={cn(
                "inline-flex items-center gap-2 bg-white dark:bg-[#0D1A2D] hover:bg-canvas dark:hover:bg-white/5 border border-blue-pale/50 dark:border-white/10 px-4 py-2 rounded-full text-[13px] font-medium text-navy-deepest dark:text-white shadow-xs transition-colors cursor-pointer",
                openDropdown === "sort" &&
                  "ring-2 ring-blue-medium/30 border-blue-medium",
              )}
              aria-expanded={openDropdown === "sort"}
              aria-haspopup="true"
            >
              <ArrowUpDown
                className="w-4 h-4 text-blue-medium shrink-0"
                aria-hidden="true"
              />
              <span>
                Urutkan:{" "}
                <b className="font-semibold text-navy-deepest dark:text-blue-pale">
                  {sortLabels[sortBy] || sortBy}
                </b>
              </span>
              <ChevronDown
                className={cn(
                  "w-3.5 h-3.5 text-muted dark:text-[#8FA4BA] transition-transform duration-200",
                  openDropdown === "sort" && "rotate-180",
                )}
                aria-hidden="true"
              />
            </button>

            {openDropdown === "sort" && (
              <div className="absolute left-0 mt-2 w-52 bg-white dark:bg-[#0D1A2D] border border-blue-pale/50 dark:border-white/10 rounded-2xl shadow-xl py-2 z-50 animate-in fade-in zoom-in-95 duration-100">
                {(["newest", "oldest"] as SortFilterValue[]).map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => {
                      onSortByChange(val);
                      setOpenDropdown(null);
                    }}
                    className={cn(
                      "w-full text-left px-4 py-2 text-[13px] flex items-center justify-between hover:bg-canvas dark:hover:bg-white/5 transition-colors cursor-pointer",
                      sortBy === val
                        ? "font-bold text-navy-primary dark:text-blue-pale bg-blue-pale/20 dark:bg-[#5483B3]/20"
                        : "text-navy-deepest dark:text-[#AFC0D4]",
                    )}
                  >
                    <span>{sortLabels[val]}</span>
                    {sortBy === val && (
                      <Check
                        className="w-4 h-4 text-navy-primary dark:text-blue-pale"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Reset Filter Button */}
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-2 bg-white dark:bg-[#0D1A2D] hover:bg-canvas dark:hover:bg-white/5 border border-blue-pale/50 dark:border-white/10 px-4 py-2 rounded-full text-[13px] font-medium text-navy-deepest dark:text-white shadow-xs transition-colors cursor-pointer active:scale-95"
            title="Reset semua filter pencarian dan filter"
          >
            <RotateCcw
              className="w-4 h-4 text-muted dark:text-[#8FA4BA] shrink-0"
              aria-hidden="true"
            />
            <span>Reset Filter</span>
          </button>
        </div>

        {/* Export Button (Matching design screenshot) */}
        <div className="flex items-center">
          <button
            type="button"
            onClick={handleExportClick}
            className="inline-flex items-center gap-2 bg-white dark:bg-[#0D1A2D] hover:bg-canvas dark:hover:bg-white/5 border border-blue-pale/50 dark:border-white/10 px-4 py-2 rounded-full text-[13px] font-medium text-navy-deepest dark:text-white shadow-xs transition-colors cursor-pointer active:scale-95"
            title="Export data laporan ke file Excel (.xlsx), CSV, atau PDF"
          >
            <Download
              className="w-4 h-4 text-blue-medium shrink-0"
              aria-hidden="true"
            />
            <span className="font-semibold text-navy-deepest dark:text-white">
              Export
            </span>
            <span className="bg-blue-pale/40 dark:bg-[#5483B3]/20 text-navy-primary dark:text-blue-pale text-[10px] font-bold px-1.5 py-0.5 rounded">
              PDF/XLS/CSV
            </span>
          </button>
        </div>
      </div>

      {/* Export Modal Dialog */}
      <ReportExportModal
        isOpen={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        filters={exportFilters}
      />
    </div>
  );
}

export default ReportFilters;
