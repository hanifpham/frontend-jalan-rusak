import React from 'react';
import { cn } from '@/lib/utils';
import { type ReportStatus, type Severity, type SeverityVerificationStatus } from '@/types/domain';
import {
  deriveOperationalPriority,
  severityLabels,
  type OperationalPriorityKey,
} from '@/features/admin-pemdes/api/reportSeverity';

export type StatusType = ReportStatus | 'menunggu' | 'proses' | 'selesai' | 'ditolak';
export type SeverityType = Severity | 'belum_dinilai';
export type OperationalPriority = OperationalPriorityKey;

export interface PriorityInfo {
  key: OperationalPriority;
  label: string;
  isIndicative: boolean;
  tooltip: string;
  bg: string;
  text: string;
  dot: string;
}

export interface StatusBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  status: StatusType;
}

export interface SeverityBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  severity?: Severity | null;
  verificationStatus?: SeverityVerificationStatus | null;
}

export interface PriorityBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  severity?: SeverityType | string | null;
  status?: StatusType | string | null;
  verificationStatus?: SeverityVerificationStatus | null;
  variant?: 'compact' | 'detail';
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
  SeverityType,
  { label: string; bg: string; text: string; dot: string }
> = {
  ringan: {
    label: severityLabels.ringan,
    bg: 'bg-severity-ringan/15',
    text: 'text-emerald-800 dark:text-emerald-200',
    dot: 'bg-severity-ringan',
  },
  sedang: {
    label: severityLabels.sedang,
    bg: 'bg-severity-sedang/15',
    text: 'text-amber-800 dark:text-amber-200',
    dot: 'bg-severity-sedang',
  },
  berat: {
    label: severityLabels.berat,
    bg: 'bg-severity-berat/15',
    text: 'text-red-800 dark:text-red-200',
    dot: 'bg-severity-berat',
  },
  belum_dinilai: {
    label: severityLabels.belum_dinilai,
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

export function SeverityBadge({ severity, verificationStatus, className, ...props }: SeverityBadgeProps) {
  const level = verificationStatus === 'pending' || verificationStatus === null ? null : severity;
  const config = severityConfig[level ?? 'belum_dinilai'];
  const label = !level && (verificationStatus === null || verificationStatus === 'verified') ? 'Keparahan belum tersedia' : config.label;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold select-none border border-transparent',
        config.bg,
        config.text,
        className
      )}
      {...props}
    >
      <span className={cn('w-1.5 h-1.5 rounded-full', config.dot)} aria-hidden="true" />
      {label}
    </span>
  );
}

const priorityColorStyles: Record<
  OperationalPriority,
  { bg: string; text: string; dot: string }
> = {
  tinggi: {
    bg: 'bg-red-500/15 border-red-500/25',
    text: 'text-red-700 dark:text-red-300',
    dot: 'bg-severity-berat',
  },
  sedang: {
    bg: 'bg-amber-500/15 border-amber-500/25',
    text: 'text-amber-800 dark:text-amber-300',
    dot: 'bg-amber-500',
  },
  rendah: {
    bg: 'bg-emerald-500/15 border-emerald-500/25',
    text: 'text-emerald-800 dark:text-emerald-300',
    dot: 'bg-emerald-500',
  },
  perlu_penilaian: {
    bg: 'bg-blue-500/12 border-blue-500/25',
    text: 'text-blue-700 dark:text-blue-300',
    dot: 'bg-blue-500',
  },
  tidak_aktif: {
    bg: 'bg-slate-100 border-slate-200/80 dark:bg-white/10 dark:border-white/10',
    text: 'text-slate-600 dark:text-slate-300',
    dot: 'bg-slate-400',
  },
};

/**
 * Shared logic to derive operational priority from official verified severity and status.
 * Contract:
 * - berat + menunggu/proses => Prioritas Tinggi (Merah, indikatif)
 * - sedang + menunggu/proses => Prioritas Sedang (Kuning/Oranye, indikatif)
 * - ringan + menunggu/proses => Prioritas Rendah (Hijau, indikatif)
 * - belum diverifikasi + menunggu/proses => Menunggu verifikasi (Biru)
 * - All severity + selesai/ditolak => Tidak Aktif (Abu-abu)
 */
export function getOperationalPriority(
  severity?: SeverityType | string | null,
  status?: StatusType | string | null,
  verificationStatus?: SeverityVerificationStatus | null
): PriorityInfo {
  const derived = deriveOperationalPriority(severity, status, verificationStatus);
  const colors = priorityColorStyles[derived.key];
  return {
    ...derived,
    ...colors,
  };
}

export function PriorityBadge({
  severity,
  status,
  verificationStatus,
  variant = 'compact',
  className,
  ...props
}: PriorityBadgeProps) {
  const prio = getOperationalPriority(severity, status, verificationStatus);

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border font-semibold select-none whitespace-nowrap',
        variant === 'detail'
          ? 'px-2.5 py-0.5 text-xs'
          : 'px-3 py-1 text-xs',
        prio.bg,
        prio.text,
        className
      )}
      title={prio.tooltip}
      {...props}
    >
      <span className={cn('w-1.5 h-1.5 rounded-full shrink-0', prio.dot)} aria-hidden="true" />
      <span>{prio.label}</span>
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
