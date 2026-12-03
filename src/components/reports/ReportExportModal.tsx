import { useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileText,
  Loader2,
  FileSpreadsheet,
  Table2,
  X,
} from 'lucide-react';
import { apiClient } from '@/services/api/client';
import { severityLabels } from '@/features/admin-pemdes/api/reportSeverity';

const formats = {
  pdf: {
    label: 'PDF',
    description: 'Dokumen siap cetak',
    icon: FileText,
    iconColor: 'text-red-700 dark:text-red-400',
    accept: 'application/pdf, application/json',
    limit: '1.000',
  },
  xlsx: {
    label: 'Excel',
    description: 'Lembar kerja (.xlsx)',
    icon: FileSpreadsheet,
    iconColor: 'text-emerald-700 dark:text-emerald-400',
    accept: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/json',
    limit: '10.000',
  },
  csv: {
    label: 'CSV',
    description: 'Data untuk impor',
    icon: Table2,
    iconColor: 'text-blue-700 dark:text-blue-400',
    accept: 'text/csv, text/plain, */*',
    limit: '10.000',
  },
} as const;

type ExportFormat = keyof typeof formats;
const formatOptions = Object.keys(formats) as ExportFormat[];

export interface ReportExportModalProps {
  onClose: () => void;
  filters?: Record<string, string | number | boolean | undefined | null>;
}

export function ReportExportModal({ onClose, filters }: ReportExportModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const radioName = useId();
  const [selectedFormat, setSelectedFormat] = useState<ExportFormat>('pdf');
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [downloadStarted, setDownloadStarted] = useState(false);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  function dismiss() {
    if (!isExporting) onClose();
  }

  const format = formats[selectedFormat];
  const params: Record<string, string | number> = {};
  for (const [key, value] of Object.entries(filters ?? {})) {
    if (value == null || value === '' || value === 'all' || value === 'default') continue;
    params[key] = typeof value === 'boolean' ? String(value) : value;
  }

  const filterSummary = [
    params.status && `Status ${String(params.status).replaceAll('_', ' ')}`,
    params.severity && `Keparahan ${Object.entries(severityLabels).find(([value]) => value === params.severity)?.[1] ?? params.severity}`,
    params.jenis_jalan && `Jalan ${params.jenis_jalan}`,
    params.wilayah_id && `Wilayah #${params.wilayah_id}`,
    params.start_date || params.end_date
      ? `${params.start_date ?? 'Awal'} – ${params.end_date ?? 'Sekarang'}`
      : null,
    params.search && `“${params.search}”`,
    params.sort_by === 'newest' && 'Urutan terbaru',
    params.sort_by === 'oldest' && 'Urutan terlama',
  ].filter(Boolean).join(' · ');

  async function handleDownload() {
    if (isExporting) return;
    setIsExporting(true);
    setExportError(null);
    setDownloadStarted(false);

    try {
      const response = await apiClient.get<Blob | string>(
        `/admin/laporan/export/${selectedFormat}`,
        {
          params,
          responseType: selectedFormat === 'csv' ? 'text' : 'blob',
          headers: { Accept: format.accept },
        },
      );

      const file = typeof response === 'string' && selectedFormat === 'csv' && response.trim()
        ? new Blob([response], { type: 'text/csv;charset=utf-8;' })
        : response;

      if (!(file instanceof Blob) || !file.size) {
        throw new Error(`Berkas ${format.label} kosong.`);
      }

      const downloadUrl = URL.createObjectURL(file);
      const link = document.createElement('a');
      const dateStamp = new Date().toISOString().slice(0, 10);
      link.href = downloadUrl;
      link.download = `laporan-jalan-rusak-${dateStamp}.${selectedFormat}`;
      dialogRef.current?.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 0);
      setDownloadStarted(true);
    } catch (error) {
      setExportError(error instanceof Error ? error.message : 'Berkas gagal diunduh.');
    } finally {
      setIsExporting(false);
    }
  }

  return createPortal(
    <dialog
      ref={dialogRef}
      className="report-export-dialog fixed inset-0 m-auto max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] max-w-md overflow-y-auto overscroll-contain rounded-card border border-gray-200 bg-white text-navy-deepest shadow-2xl backdrop:bg-slate-950/55"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        dismiss();
      }}
    >
      <header className="flex items-center justify-between gap-4 px-5 pt-5 sm:px-6 sm:pt-6">
        <h2 id={titleId} className="text-xl font-semibold tracking-tight">
          Ekspor laporan
        </h2>
        <button
          type="button"
          aria-label="Tutup ekspor"
          onClick={dismiss}
          disabled={isExporting}
          className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full text-muted transition-colors hover:bg-canvas hover:text-navy-deepest focus-visible:outline-2 focus-visible:outline-blue-medium disabled:cursor-not-allowed disabled:opacity-50"
        >
          <X className="size-5" aria-hidden="true" />
        </button>
      </header>

      <div className="px-5 pb-5 pt-4 sm:px-6">
        <fieldset disabled={isExporting} className="min-w-0">
          <legend className="mb-2.5 text-sm font-medium">Format berkas</legend>
          <div className="grid gap-2">
            {formatOptions.map((value) => {
              const { label, description, icon: Icon, iconColor } = formats[value];
              const descriptionId = `${radioName}-${value}`;
              return (
                <label
                  key={value}
                  className="flex min-h-15 cursor-pointer items-center gap-3 rounded-control border border-gray-200 px-3 py-2 transition-colors hover:bg-canvas has-checked:border-blue-medium has-checked:bg-blue-pale/20 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-blue-medium dark:has-checked:border-blue-supporting dark:has-checked:bg-white/10"
                >
                  <Icon className={`size-5 shrink-0 ${iconColor}`} aria-hidden="true" />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="text-sm font-semibold">{label}</span>
                    <span id={descriptionId} className="text-xs text-muted">{description}</span>
                  </span>
                  <input
                    type="radio"
                    name={radioName}
                    value={value}
                    aria-label={label}
                    aria-describedby={descriptionId}
                    checked={selectedFormat === value}
                    onChange={() => {
                      setSelectedFormat(value);
                      setExportError(null);
                      setDownloadStarted(false);
                    }}
                    className="size-4 shrink-0 accent-navy-primary dark:accent-blue-pale"
                  />
                </label>
              );
            })}
          </div>
        </fieldset>

        <p className="mt-4 text-xs leading-5 text-muted [overflow-wrap:anywhere]">
          {filterSummary || 'Laporan sesuai akses akun'} · Maks. {format.limit} laporan
        </p>
        {exportError && (
          <p role="alert" className="mt-3 flex items-start gap-2 text-sm text-red-700 dark:text-red-300">
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            {exportError}
          </p>
        )}
        <p role="status" className="flex items-center gap-2 text-sm text-emerald-700 not-empty:mt-3 dark:text-emerald-300">
          {downloadStarted && (
            <>
              <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
              Unduhan dimulai.
            </>
          )}
        </p>
      </div>

      <footer className="sticky bottom-0 flex justify-end border-t border-gray-200 bg-white px-5 py-3.5 sm:px-6">
        <button
          type="button"
          onClick={handleDownload}
          aria-disabled={isExporting}
          className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full bg-navy-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-[#09366D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-medium aria-disabled:cursor-wait aria-disabled:opacity-70 dark:bg-blue-pale dark:text-[#021024] dark:hover:bg-[#D8F0FF]"
        >
          {isExporting ? (
            <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
          ) : (
            <Download className="size-4" aria-hidden="true" />
          )}
          {isExporting ? 'Menyiapkan berkas…' : `Unduh ${format.label}`}
        </button>
      </footer>
    </dialog>,
    document.body,
  );
}
