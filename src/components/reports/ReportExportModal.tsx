import React, { useState, useEffect } from 'react';
import { Download, AlertCircle, CheckCircle2, Loader2, X, FileSpreadsheet, FileText, Info } from 'lucide-react';
import { apiClient } from '@/services/api/client';

export interface ReportExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  filters?: Record<string, string | number | boolean | undefined | null>;
}

export function ReportExportModal({
  isOpen,
  onClose,
  filters,
}: ReportExportModalProps): React.JSX.Element | null {
  const [selectedFormat, setSelectedFormat] = useState<'xlsx' | 'csv' | 'pdf'>('pdf');
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [exportSuccess, setExportSuccess] = useState<string | null>(null);

  // Reset modal state on open / close
  useEffect(() => {
    if (isOpen) {
      setExportError(null);
      setExportSuccess(null);
      setIsExporting(false);
      setSelectedFormat('pdf');
    }
  }, [isOpen]);

  // Handle ESC key press
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && !isExporting) {
        onClose();
      }
    }
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, isExporting, onClose]);

  if (!isOpen) return null;

  // Compute active filters summary labels for user visibility
  const activeFilterEntries: Array<{ label: string; value: string }> = [];
  if (filters) {
    if (filters.status && filters.status !== 'all') {
      activeFilterEntries.push({ label: 'Status', value: String(filters.status) });
    }
    if (filters.severity && filters.severity !== 'all') {
      activeFilterEntries.push({ label: 'Tingkat Keparahan', value: String(filters.severity) });
    }
    if (filters.jenis_jalan && filters.jenis_jalan !== 'all') {
      activeFilterEntries.push({ label: 'Jenis Jalan', value: String(filters.jenis_jalan) });
    }
    if (filters.wilayah_id && filters.wilayah_id !== 'all') {
      activeFilterEntries.push({ label: 'Wilayah ID', value: String(filters.wilayah_id) });
    }
    if (filters.start_date || filters.end_date) {
      const start = filters.start_date ? String(filters.start_date) : 'Awal';
      const end = filters.end_date ? String(filters.end_date) : 'Sekarang';
      activeFilterEntries.push({ label: 'Periode', value: `${start} s/d ${end}` });
    }
    if (filters.search && String(filters.search).trim() !== '') {
      activeFilterEntries.push({ label: 'Pencarian', value: `"${String(filters.search).trim()}"` });
    }
    if (filters.sort_by && filters.sort_by !== 'default') {
      activeFilterEntries.push({ label: 'Urutan', value: String(filters.sort_by) });
    }
  }

  const handleDownload = async () => {
    setIsExporting(true);
    setExportError(null);
    setExportSuccess(null);

    try {
      // Build clean query params excluding 'all', undefined, or empty values
      const params: Record<string, string | number> = {};
      if (filters) {
        Object.entries(filters).forEach(([key, val]) => {
          if (val !== undefined && val !== null && val !== '' && val !== 'all' && val !== 'default') {
            params[key] = typeof val === 'boolean' ? String(val) : val;
          }
        });
      }

      const dateStamp = new Date().toISOString().slice(0, 10);

      if (selectedFormat === 'pdf') {
        // Fetch binary PDF blob
        const blobData = await apiClient.get<Blob>('/admin/laporan/export/pdf', {
          params,
          responseType: 'blob',
          headers: {
            Accept: 'application/pdf, application/json',
          },
        });

        if (!blobData || !(blobData instanceof Blob) || blobData.size === 0) {
          throw new Error('Data berkas PDF yang diterima dari server kosong');
        }

        const downloadUrl = window.URL.createObjectURL(blobData);
        const downloadLink = document.createElement('a');
        downloadLink.href = downloadUrl;
        downloadLink.setAttribute('download', `laporan-jalan-rusak-${dateStamp}.pdf`);

        document.body.appendChild(downloadLink);
        downloadLink.click();
        document.body.removeChild(downloadLink);
        window.URL.revokeObjectURL(downloadUrl);

        setExportSuccess('Dokumen PDF resmi berhasil dibuat dan diunduh ke perangkat Anda.');
      } else if (selectedFormat === 'xlsx') {
        // Fetch binary XLSX blob
        const blobData = await apiClient.get<Blob>('/admin/laporan/export/xlsx', {
          params,
          responseType: 'blob',
          headers: {
            Accept: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/json',
          },
        });

        if (!blobData || !(blobData instanceof Blob) || blobData.size === 0) {
          throw new Error('Data berkas Excel yang diterima dari server kosong');
        }

        const downloadUrl = window.URL.createObjectURL(blobData);
        const downloadLink = document.createElement('a');
        downloadLink.href = downloadUrl;
        downloadLink.setAttribute('download', `laporan-jalan-rusak-${dateStamp}.xlsx`);

        document.body.appendChild(downloadLink);
        downloadLink.click();
        document.body.removeChild(downloadLink);
        window.URL.revokeObjectURL(downloadUrl);

        setExportSuccess('File Excel (.xlsx) berhasil dibuat dan diunduh ke perangkat Anda.');
      } else {
        // Fetch CSV string via existing apiClient
        const csvData = await apiClient.get<string>('/admin/laporan/export/csv', {
          params,
          headers: {
            Accept: 'text/csv, text/plain, */*',
          },
        });

        if (!csvData || typeof csvData !== 'string' || csvData.trim().length === 0) {
          throw new Error('Data CSV yang diterima dari server kosong');
        }

        // Create native UTF-8 Blob and trigger browser download
        const blob = new Blob([csvData], { type: 'text/csv;charset=utf-8;' });
        const downloadUrl = window.URL.createObjectURL(blob);
        const downloadLink = document.createElement('a');
        downloadLink.href = downloadUrl;
        downloadLink.setAttribute('download', `laporan-jalan-rusak-${dateStamp}.csv`);

        document.body.appendChild(downloadLink);
        downloadLink.click();
        document.body.removeChild(downloadLink);
        window.URL.revokeObjectURL(downloadUrl);

        setExportSuccess('File CSV berhasil dibuat dan diunduh ke perangkat Anda.');
      }
    } catch (err: unknown) {
      const errorMessage =
        err instanceof Error ? err.message : 'Terjadi kesalahan saat memproses ekspor data laporan.';
      setExportError(errorMessage);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-deepest/50 backdrop-blur-xs animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
    >
      <div className="bg-white dark:bg-[#0D1A2D] rounded-3xl border border-blue-pale/50 dark:border-white/10 shadow-2xl max-w-lg w-full p-6 relative overflow-hidden animate-in zoom-in-95 duration-150 flex flex-col gap-5">
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          disabled={isExporting}
          className="absolute right-5 top-5 p-1.5 rounded-full hover:bg-canvas dark:hover:bg-white/10 text-muted hover:text-navy-deepest dark:hover:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          aria-label="Tutup Dialog"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3.5 pr-8">
          <div className="w-12 h-12 rounded-full bg-blue-pale/40 dark:bg-white/10 text-navy-primary dark:text-blue-pale flex items-center justify-center shrink-0">
            <Download className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <h3 id="export-modal-title" className="text-lg font-bold text-navy-deepest dark:text-white">
              Export Dokumen Laporan
            </h3>
            <p className="text-xs text-muted dark:text-[#8FA4BA]">
              Unduh data laporan jalan rusak sesuai kewenangan dan filter aktif
            </p>
          </div>
        </div>

        {/* Format Selection Cards */}
        <div className="flex flex-col gap-2.5">
          <span className="text-xs font-semibold text-navy-deepest dark:text-white">
            Pilih Format Berkas:
          </span>

          {/* Option 1: PDF (Active & Downloadable) */}
          <div
            onClick={() => !isExporting && setSelectedFormat('pdf')}
            className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-start gap-3.5 ${
              selectedFormat === 'pdf'
                ? 'border-rose-500 bg-rose-50/40 dark:bg-rose-950/20 shadow-xs'
                : 'border-blue-pale/50 dark:border-white/10 hover:border-rose-400/50'
            }`}
          >
            <div className="w-9 h-9 rounded-xl bg-rose-100 dark:bg-rose-900/50 text-rose-700 dark:text-rose-300 flex items-center justify-center shrink-0 mt-0.5">
              <FileText className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-navy-deepest dark:text-white">
                  Dokumen PDF Resmi (.pdf)
                </span>
                <span className="text-[10px] bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded-full font-bold">
                  Siap Unduh
                </span>
              </div>
              <p className="text-[11px] text-muted dark:text-[#8FA4BA] mt-0.5 leading-relaxed">
                Dokumen rekapitulasi administratif landscape A4 resmi dengan penomoran halaman otomatis, header tabel berulang, dan ringkasan filter aktif.
              </p>
            </div>
          </div>

          {/* Option 2: Excel (.xlsx) (Active & Downloadable) */}
          <div
            onClick={() => !isExporting && setSelectedFormat('xlsx')}
            className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-start gap-3.5 ${
              selectedFormat === 'xlsx'
                ? 'border-emerald-500 bg-emerald-50/40 dark:bg-emerald-950/20 shadow-xs'
                : 'border-blue-pale/50 dark:border-white/10 hover:border-emerald-400/50'
            }`}
          >
            <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0 mt-0.5">
              <FileSpreadsheet className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-navy-deepest dark:text-white">
                  Microsoft Excel (.xlsx)
                </span>
                <span className="text-[10px] bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded-full font-bold">
                  Siap Unduh
                </span>
              </div>
              <p className="text-[11px] text-muted dark:text-[#8FA4BA] mt-0.5 leading-relaxed">
                Format spreadsheet resmi OpenXML dengan 20 kolom terstruktur, styling header, dan kompatibel langsung dengan Microsoft Excel, Google Sheets, dan Numbers.
              </p>
            </div>
          </div>

          {/* Option 3: CSV (Active & Downloadable) */}
          <div
            onClick={() => !isExporting && setSelectedFormat('csv')}
            className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-start gap-3.5 ${
              selectedFormat === 'csv'
                ? 'border-navy-primary bg-blue-pale/20 dark:bg-white/5 dark:border-blue-pale shadow-xs'
                : 'border-blue-pale/50 dark:border-white/10 hover:border-blue-medium/50'
            }`}
          >
            <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 mt-0.5">
              <FileText className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-navy-deepest dark:text-white">
                  CSV (Comma-Separated Values)
                </span>
                <span className="text-[10px] bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 px-2 py-0.5 rounded-full font-bold">
                  Siap Unduh
                </span>
              </div>
              <p className="text-[11px] text-muted dark:text-[#8FA4BA] mt-0.5 leading-relaxed">
                Format teks tabular standar UTF-8 dengan sanitasi formula injection, cocok untuk pengolahan data analitik, Python, R, atau sistem basis data.
              </p>
            </div>
          </div>
        </div>

        {/* Active Filters Summary Box */}
        <div className="bg-canvas dark:bg-white/5 border border-blue-pale/40 dark:border-white/10 rounded-2xl p-3.5 flex flex-col gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-navy-deepest dark:text-white">
            <Info className="w-4 h-4 text-blue-medium shrink-0" aria-hidden="true" />
            <span>Cakupan Ekspor Data:</span>
          </div>
          {activeFilterEntries.length > 0 ? (
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {activeFilterEntries.map((item, idx) => (
                <span
                  key={idx}
                  className="text-[11px] bg-white dark:bg-[#0D1A2D] text-navy-deepest dark:text-white border border-blue-pale/60 dark:border-white/10 px-2 py-0.5 rounded-md font-medium"
                >
                  <strong className="text-navy-primary dark:text-blue-pale">{item.label}:</strong> {item.value}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-[11px] text-muted dark:text-[#8FA4BA] leading-relaxed">
              Mengekspor seluruh data laporan sesuai kewenangan akun Anda tanpa pembatasan filter (maksimal 1.000 baris untuk PDF, 10.000 untuk Excel/CSV).
            </p>
          )}
        </div>

        {/* Feedback Messages */}
        {exportError && (
          <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 rounded-2xl p-3.5 flex items-start gap-2.5 text-xs text-rose-800 dark:text-rose-300">
            <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="flex-1 leading-relaxed">
              <strong className="block font-semibold">Gagal Mengunduh Berkas</strong>
              <span>{exportError}</span>
            </div>
          </div>
        )}

        {exportSuccess && (
          <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 rounded-2xl p-3.5 flex items-start gap-2.5 text-xs text-emerald-800 dark:text-emerald-300">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="flex-1 leading-relaxed">
              <strong className="block font-semibold">Unduhan Selesai</strong>
              <span>{exportSuccess}</span>
            </div>
          </div>
        )}

        {/* Actions Footer */}
        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-blue-pale/30 dark:border-white/10">
          <button
            type="button"
            onClick={onClose}
            disabled={isExporting}
            className="px-4 py-2 rounded-full text-xs font-semibold text-muted hover:text-navy-deepest dark:hover:text-white hover:bg-canvas dark:hover:bg-white/10 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Tutup
          </button>

          <button
            type="button"
            onClick={handleDownload}
            disabled={isExporting}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold bg-navy-primary hover:bg-navy-deepest text-white shadow-xs transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:scale-95"
          >
            {isExporting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                <span>Memproses Ekspor...</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {selectedFormat === 'pdf'
                    ? 'Unduh Dokumen PDF (.pdf)'
                    : selectedFormat === 'xlsx'
                      ? 'Unduh File Excel (.xlsx)'
                      : 'Unduh File CSV'}
                </span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ReportExportModal;
