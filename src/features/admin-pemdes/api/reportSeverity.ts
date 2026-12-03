import { z } from 'zod';
import { severityLevels, type Report, type ReportAI, type SeverityFilter, type UserSummary } from '@/types/domain';

const severitySchema = z.enum(severityLevels);
const verificationStatusSchema = z.enum(['pending', 'verified']);
const providerSchema = z.enum(['yolo', 'groq']);
const confidenceSchema = z.number().finite().min(0).max(1);

export const severityLabels = {
  ringan: 'Ringan',
  sedang: 'Sedang',
  berat: 'Berat',
  belum_dinilai: 'Menunggu Verifikasi',
} as const;

export const aiProviderLabels = { yolo: 'YOLO', groq: 'Groq' } as const;

export type OperationalPriorityKey =
  | 'tinggi'
  | 'perlu_penilaian'
  | 'sedang'
  | 'rendah'
  | 'tidak_aktif';

export interface DerivedOperationalPriority {
  key: OperationalPriorityKey;
  label: string;
  isIndicative: boolean;
  tooltip: string;
}

/**
 * Derives indicative operational priority strictly from official verified severity and report status.
 * Never uses AI estimates (`ai_severity_estimate`) as a substitute for official severity.
 */
export function deriveOperationalPriority(
  severity?: string | null,
  status?: string | null,
  verificationStatus?: string | null,
): DerivedOperationalPriority {
  const normStatus = (status || '').toLowerCase().trim();
  const normVerification = (verificationStatus || '').toLowerCase().trim();
  const normSev = (severity || '').toLowerCase().trim();

  if (normStatus === 'selesai' || normStatus === 'ditolak') {
    const statusLabel = normStatus === 'selesai' ? 'Selesai' : 'Ditolak';
    return {
      key: 'tidak_aktif',
      label: 'Tidak Aktif',
      isIndicative: false,
      tooltip: `Laporan berstatus ${statusLabel} tidak memerlukan penanganan aktif`,
    };
  }

  const officialSeverity =
    normVerification === 'pending'
      ? null
      : (severitySchema.safeParse(normSev).data ?? null);

  if (officialSeverity === 'berat') {
    return {
      key: 'tinggi',
      label: 'Tinggi',
      isIndicative: true,
      tooltip:
        'Prioritas indikatif (Tinggi): Diturunkan dari keparahan resmi Berat pada laporan aktif',
    };
  }

  if (officialSeverity === 'sedang') {
    return {
      key: 'sedang',
      label: 'Sedang',
      isIndicative: true,
      tooltip:
        'Prioritas indikatif (Sedang): Diturunkan dari keparahan resmi Sedang pada laporan aktif',
    };
  }

  if (officialSeverity === 'ringan') {
    return {
      key: 'rendah',
      label: 'Rendah',
      isIndicative: true,
      tooltip:
        'Prioritas indikatif (Rendah): Diturunkan dari keparahan resmi Ringan pada laporan aktif',
    };
  }

  return {
    key: 'perlu_penilaian',
    label: 'Menunggu Verifikasi',
    isIndicative: false,
    tooltip:
      'Menunggu Verifikasi: Prioritas penanganan ditentukan setelah admin memverifikasi keparahan resmi',
  };
}

export interface BackendReportSeverity {
  severity?: string | null;
  severity_verification_status?: string | null;
  severity_verified_by?: number | null;
  severity_verified_at?: string | null;
  severity_legacy?: string | null;
}

export interface BackendReportAI {
  ai_provider?: string | null;
  ai_model?: string | null;
  ai_damage_type?: string | null;
  ai_severity_estimate?: string | null;
  ai_confidence?: number | null;
  ai_confidence_type?: string | null;
  ai_requested_engine?: string | null;
  ai_fallback_used?: boolean | null;
  ai_fallback_reason?: string | null;
  ai_detections?: unknown;
}

export function normalizeReportSeverity(item: BackendReportSeverity) {
  const status = verificationStatusSchema.safeParse(item.severity_verification_status).data ?? null;
  return {
    severity: status === 'verified' ? (severitySchema.safeParse(item.severity).data ?? null) : null,
    severityVerificationStatus: status,
  };
}

const detectionSchema = z.object({
  class_name: z.string().trim().min(1),
  confidence: z.unknown().optional(),
});

function normalizeText(value: string | null | undefined) {
  return z.string().trim().min(1).safeParse(value).data;
}

export function normalizeReportAI(item: BackendReportAI): ReportAI | undefined {
  const entries = z.array(z.unknown()).safeParse(item.ai_detections).data ?? [];
  const ai: ReportAI = {
    provider: providerSchema.safeParse(item.ai_provider).data,
    model: normalizeText(item.ai_model),
    damageType: normalizeText(item.ai_damage_type),
    severityEstimate: severitySchema.safeParse(item.ai_severity_estimate).data,
    confidence: confidenceSchema.safeParse(item.ai_confidence).data,
    confidenceType: z.enum(['model_score', 'self_reported']).safeParse(item.ai_confidence_type).data,
    requestedEngine: providerSchema.safeParse(item.ai_requested_engine).data,
    fallbackUsed: z.boolean().safeParse(item.ai_fallback_used).data,
    fallbackReason: normalizeText(item.ai_fallback_reason),
    // Backend stores raw detection objects. The coordinate convention is unspecified.
    detections: entries.flatMap((entry) => {
      const detection = detectionSchema.safeParse(entry).data;
      return detection ? [{
        className: detection.class_name,
        confidence: confidenceSchema.safeParse(detection.confidence).data,
      }] : [];
    }),
  };
  const { detections, ...metadata } = ai;
  return detections.length > 0 || Object.values(metadata).some((value) => value !== undefined) ? ai : undefined;
}

export function canVerifyReportSeverity(
  user: Pick<UserSummary, 'role' | 'wilayahId'> | null | undefined,
  report: Pick<Report, 'roadAuthority' | 'wilayahId'>,
): boolean {
  switch (user?.role) {
    case 'admin_pemdes':
      return report.roadAuthority === 'desa' && Boolean(user.wilayahId) && user.wilayahId === report.wilayahId;
    case 'admin_pu':
      return report.roadAuthority === 'kabupaten';
    case 'super_admin':
      return true;
    default:
      return false;
  }
}

export function matchesSeverityFilter(
  report: Pick<Report, 'severity' | 'severityVerificationStatus'>,
  filter: SeverityFilter,
): boolean {
  if (filter === 'all') return true;
  if (filter === 'belum_dinilai') return report.severityVerificationStatus === 'pending';
  return report.severityVerificationStatus === 'verified' && report.severity === filter;
}

export const severityDecisionLabels = {
  confirm_ai: 'Konfirmasi AI',
  correct_ai: 'Koreksi AI',
  manual_assessment: 'Penilaian manual',
} as const;

export type SeverityDecision = keyof typeof severityDecisionLabels;

const requiredNote = z.string().trim().min(1, 'Catatan wajib diisi.');

export const severityDecisionSchema = z.discriminatedUnion('decision', [
  z.object({ decision: z.literal('confirm_ai'), note: z.string().trim() }),
  z.object({ decision: z.literal('correct_ai'), severity: severitySchema, note: requiredNote }),
  z.object({ decision: z.literal('manual_assessment'), severity: severitySchema, note: requiredNote }),
]);

export type SeverityDecisionPayload = z.infer<typeof severityDecisionSchema>;

export const severityHistorySchema = z.object({
  status: z.literal('success'),
  data: z.array(z.object({
    id: z.number().int().positive(),
    laporan_id: z.number().int().positive(),
    previous_severity: severitySchema.nullable(),
    new_severity: severitySchema,
    ai_severity_estimate: severitySchema.nullable(),
    decision: z.enum(['confirm_ai', 'correct_ai', 'manual_assessment']),
    admin_id: z.number().int().positive(),
    admin_name: z.string(),
    admin_role: z.enum(['admin_pemdes', 'admin_pu', 'super_admin']),
    note: z.string(),
    verified_at: z.string().datetime({ offset: true }),
  })),
  total: z.number().int().nonnegative(),
});

export const severityUpdateResponseSchema = z.object({
  status: z.literal('success'),
  data: z.object({
    ID: z.number().int().positive(),
    severity: severitySchema,
    severity_verification_status: z.literal('verified'),
    severity_verified_by: z.number().int().positive(),
    severity_verified_at: z.string().datetime({ offset: true }),
  }),
});
