/**
 * ROADIS Core Domain Types & Enums
 * Source of Truth: docs/00-project-context.md, docs/05-api-contract.md, docs/06-data-model.md
 */

export const adminRoles = ['admin_pemdes', 'admin_pu', 'super_admin'] as const;
export type AdminRole = (typeof adminRoles)[number];
export type Role = 'warga' | AdminRole;

export type ReportStatus = 'menunggu' | 'proses' | 'selesai' | 'ditolak';

export const severityLevels = ['ringan', 'sedang', 'berat'] as const;
export type Severity = (typeof severityLevels)[number];
export type SeverityFilter = Severity | 'belum_dinilai' | 'all';
export type SeverityVerificationStatus = 'pending' | 'verified';

export type RoadAuthority =
  | 'desa'
  | 'kabupaten'
  | 'provinsi'
  | 'nasional'
  | 'tidak_teridentifikasi';

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface UserSummary {
  id: number;
  nama: string;
  email: string;
  role: Role;
  wilayahId?: number;
  profilePhoto?: string;
  phone?: string | null;
  avatar_url?: string | null;
}

export interface Detection {
  id?: number;
  className: string;
  confidence: number;
  bbox?: BoundingBox;
  severity?: Severity;
  severityScore?: number;
  modelVersion?: string;
}

export type AIProvider = 'yolo' | 'groq';

export interface ReportAI {
  provider?: AIProvider;
  model?: string;
  damageType?: string;
  severityEstimate?: Severity;
  confidence?: number;
  confidenceType?: 'model_score' | 'self_reported';
  requestedEngine?: AIProvider;
  fallbackUsed?: boolean;
  fallbackReason?: string;
  detections: { className: string; confidence?: number }[];
}

/**
 * LEGACY Backend Report Fields
 * Verified fields from the existing Go/Gin GORM backend audit.
 */
export interface LegacyBackendReportFields {
  id: number;
  user_id?: number;
  wilayah_id?: number;
  jenis_jalan?: string;
  judul: string;
  deskripsi?: string;
  latitude: number;
  longitude: number;
  image_url?: string;
  tipe_kerusakan?: string; // Singular string in current backend
  status: ReportStatus;
  ditugaskan_ke?: string;
  foto_bukti?: string;
  catatan_admin?: string;
}

/**
 * TARGET Report Model
 * Structured domain representation for the dashboard frontend.
 * Separates verified properties from target fields documented as backend gaps.
 */
export interface Report {
  id: number;
  userId?: number;
  wilayahId?: number;
  title: string;
  description?: string;
  latitude: number;
  longitude: number;
  imageUrl?: string;
  status: ReportStatus;
  createdAt: string;
  updatedAt?: string;

  /* Target fields (Documented in docs/06-data-model.md) */
  roadName?: string;
  roadAuthority?: RoadAuthority;
  damageType?: string;
  severity: Severity | null;
  severityVerificationStatus: SeverityVerificationStatus | null;
  severityVerifiedBy?: number | null;
  severityVerifiedAt?: string | null;
  severityLegacy?: string | null;
  severityScore?: number;
  priorityScore?: number;
  ai?: ReportAI;
  assignedTo?: string;
  handlingNote?: string;
  repairEvidenceUrl?: string;

  /* Verified preloaded properties */
  reporterName?: string;
  reporterEmail?: string;
  villageName?: string;
}

/**
 * Verified Backend Map Item from GET /api/admin/map/laporan
 */
export interface BackendMapReportItem {
  id: number;
  judul: string;
  latitude: number;
  longitude: number;
  status: string;
  severity?: string | null;
  severity_verification_status?: string | null;
  tipe_kerusakan: string;
  jenis_jalan: string;
  image_url?: string;
  foto_bukti?: string;
  catatan_admin?: string;
  name?: string;
  wilayah_id: number;
  wilayah_nama?: string;
  created_at?: string;
}

/**
 * Normalized Admin Pemdes Map Report Domain Model
 * Strictly derived from verified properties of GET /api/admin/map/laporan
 */
export interface AdminMapReport {
  id: number;
  judul: string;
  latitude: number;
  longitude: number;
  status: ReportStatus;
  tipeKerusakan: string;
  jenisJalan: string;
  severity: Severity | null;
  severityVerificationStatus: SeverityVerificationStatus | null;
  createdAt?: string;
  imageUrl?: string;
  fotoBukti?: string;
  catatanAdmin?: string;
  reporterName?: string;
  wilayahId: number;
  wilayahNama?: string;
  villageName?: string;
}

