import React from 'react';
import { cn } from '@/lib/utils';
import { type ReportStatus, type Severity } from '@/types/domain';

export type StatusType = ReportStatus | 'menunggu' | 'proses' | 'selesai' | 'ditolak';
export type SeverityType = Severity | 'ringan' | 'sedang' | 'berat' | 'belum_dinilai';
export type OperationalPriority =
  | 'tinggi'
  | 'perlu_penilaian'
  | 'sedang'
  | 'rendah'
  | 'tidak_aktif';

export interface PriorityInfo {
  key: OperationalPriority;
  label: string;
  tooltip: string;
  bg: string;
  text: string;
  dot: string;
}

export interface StatusBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  status: StatusType;
}

export interface SeverityBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  severity?: SeverityType | string | null;
}

export interface PriorityBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  severity?: SeverityType | string | null;
  status?: StatusType | string | null;
}

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'outline' | 'neutral';
}

const statusConfig: Record<
  ReportStatus,
  { label: string; bg: string; text: string; dot: string }
> = {
  menunggu: {
    label: 'MENUNGGU',
    bg: 'bg-status-menunggu/15',
    text: 'text-status-menunggu',
    dot: 'bg-status-menunggu',
  },
  proses: {
    label: 'PROSES',
    bg: 'bg-status-proses/15',
    text: 'text-status-proses',
    dot: 'bg-status-proses',
  },
  selesai: {
    label: 'SELESAI',
    bg: 'bg-status-selesai/15',
    text: 'text-status-selesai',
    dot: 'bg-status-selesai',
  },
  ditolak: {
    label: 'DITOLAK',
    bg: 'bg-severity-berat/15',
    text: 'text-severity-berat',
    dot: 'bg-severity-berat',
  },
};

const severityConfig: Record<
  Severity,
  { label: string; bg: string; text: string; dot: string }
> = {
  ringan: {
    label: 'RINGAN',
    bg: 'bg-severity-ringan/15',
    text: 'text-severity-ringan',
    dot: 'bg-severity-ringan',
  },
  sedang: {
    label: 'SEDANG',
    bg: 'bg-severity-sedang/15',
    text: 'text-severity-sedang',
    dot: 'bg-severity-sedang',
  },
  berat: {
    label: 'BERAT',
    bg: 'bg-severity-berat/15',
    text: 'text-severity-berat',
    dot: 'bg-severity-berat',
  },
  belum_dinilai: {
    label: 'BELUM DINILAI',
    bg: 'bg-slate-100 dark:bg-white/10',
    text: 'text-slate-600 dark:text-slate-300',
    dot: 'bg-slate-400',
  },
};

export function StatusBadge({ status, className, ...props }: StatusBadgeProps) {
  const normalizedKey = status.toLowerCase() as ReportStatus;
  const config = statusConfig[normalizedKey] || statusConfig.menunggu;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider select-none border border-transparent',
        config.bg,
        config.text,
        className
      )}
      {...props}
    >
      <span className={cn('w-1.5 h-1.5 rounded-full', config.dot)} aria-hidden="true" />
      {config.label}
    </span>
  );
}

export function SeverityBadge({ severity, className, ...props }: SeverityBadgeProps) {
  const normalizedKey = (severity?.toLowerCase() || 'belum_dinilai') as Severity;
  const config = severityConfig[normalizedKey] || severityConfig.belum_dinilai;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider select-none border border-transparent',
        config.bg,
        config.text,
        className
      )}
      {...props}
    >
      <span className={cn('w-1.5 h-1.5 rounded-full', config.dot)} aria-hidden="true" />
      {config.label}
    </span>
  );
}

/**
 * Shared logic to derive operational priority from official severity and status.
 * Contract:
 * - berat + menunggu/proses => Tinggi (Merah)
 * - belum_dinilai + menunggu/proses => Perlu Penilaian (Biru)
 * - sedang + menunggu/proses => Sedang (Kuning/Oranye)
 * - ringan + menunggu/proses => Rendah (Hijau)
 * - All severity + selesai/ditolak => Tidak Aktif (Abu-abu)
 */
export function getOperationalPriority(
  severity?: SeverityType | string | null,
  status?: StatusType | string | null
): PriorityInfo {
  const normStatus = (status || '').toLowerCase().trim();
  const normSev = (severity || 'belum_dinilai').toLowerCase().trim();

  // Closed reports => Tidak Aktif
  if (normStatus === 'selesai' || normStatus === 'ditolak') {
    return {
      key: 'tidak_aktif',
      label: 'Tidak Aktif',
      tooltip: `Laporan berstatus ${normStatus === 'selesai' ? 'Selesai' : 'Ditolak'} tidak memerlukan penanganan aktif`,
      bg: 'bg-slate-100 dark:bg-white/10',
      text: 'text-slate-600 dark:text-slate-400',
      dot: 'bg-slate-400',
    };
  }

  // Active reports (menunggu / proses / default non-closed)
  if (normSev === 'berat') {
    return {
      key: 'tinggi',
      label: 'Tinggi',
      tooltip: 'Prioritas Tinggi: Kerusakan berat pada laporan aktif memerlukan penanganan darurat',
      bg: 'bg-red-500/15 text-severity-berat',
      text: 'text-severity-berat',
      dot: 'bg-severity-berat',
    };
  }

  if (normSev === 'belum_dinilai') {
    return {
      key: 'perlu_penilaian',
      label: 'Perlu Penilaian',
      tooltip: 'Prioritas Perlu Penilaian: Laporan aktif belum diverifikasi tingkat keparahannya',
      bg: 'bg-blue-500/15 text-blue-600 dark:text-blue-400',
      text: 'text-blue-600 dark:text-blue-400',
      dot: 'bg-blue-500',
    };
  }

  if (normSev === 'sedang') {
    return {
      key: 'sedang',
      label: 'Sedang',
      tooltip: 'Prioritas Sedang: Kerusakan sedang pada laporan aktif untuk penanganan berkala',
      bg: 'bg-amber-500/15 text-amber-700 dark:text-amber-400',
      text: 'text-amber-700 dark:text-amber-400',
      dot: 'bg-amber-500',
    };
  }

  // ringan or fallback
  return {
    key: 'rendah',
    label: 'Rendah',
    tooltip: 'Prioritas Rendah: Kerusakan ringan pada laporan aktif untuk pemeliharaan rutin',
    bg: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400',
    text: 'text-emerald-700 dark:text-emerald-400',
    dot: 'bg-emerald-500',
  };
}

export function PriorityBadge({
  severity,
  status,
  className,
  ...props
}: PriorityBadgeProps) {
  const prio = getOperationalPriority(severity, status);

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider select-none border border-transparent',
        prio.bg,
        prio.text,
        className
      )}
      title={prio.tooltip}
      {...props}
    >
      <span className={cn('w-1.5 h-1.5 rounded-full', prio.dot)} aria-hidden="true" />
      {prio.label}
    </span>
  );
}

export function Badge({
  variant = 'default',
  className,
  children,
  ...props
}: BadgeProps) {
  const variantStyles = {
    default: 'bg-blue-pale/30 text-navy-primary border-transparent',
    outline: 'bg-transparent text-navy-deepest border-blue-pale',
    neutral: 'bg-gray-100 text-muted border-transparent',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold select-none border',
        variantStyles[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}

export { AuthorityBadge, type AuthorityBadgeProps } from './AuthorityBadge';
