import { toChatItems, type ChatMessageEvent } from '@/components/messages/chatMessages';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/services/api/client';
import { useAuth } from '@/features/auth/useAuth';
import {
  type Report,
  type ReportStatus,
  type SeverityFilter,
  type RoadAuthority,
  type AdminMapReport,
  type BackendMapReportItem,
} from '@/types/domain';
import {
  matchesSeverityFilter,
  normalizeReportAI,
  normalizeReportSeverity,
  severityDecisionSchema,
  severityHistorySchema,
  severityUpdateResponseSchema,
  type BackendReportAI,
  type BackendReportSeverity,
  type SeverityDecisionPayload,
} from './reportSeverity';

export interface BackendTrendItem {
  name: string;
  count: number;
  month?: number;
  year?: number;
  is_current: boolean;
}

export interface BackendDashboardStatsResponse {
  status: string;
  message: string;
  data: {
    total_laporan: number;
    total_menunggu: number;
    total_proses: number;
    total_selesai: number;
    total_ditolak: number;
    tren_bulanan?: BackendTrendItem[];
    tren_mingguan?: BackendTrendItem[];
  };
}

export interface BackendLaporanItem extends BackendReportSeverity, BackendReportAI {
  ID: number;
  id?: number;
  CreatedAt: string;
  UpdatedAt: string;
  user_id: number;
  user?: {
    id: number;
    name: string;
    email: string;
  };
  wilayah_id: number;
  wilayah?: {
    id: number;
    nama: string;
    tipe: string;
  };
  jenis_jalan: string;
  judul: string;
  deskripsi: string;
  latitude: number;
  longitude: number;
  image_url: string;
  tipe_kerusakan: string;
  status: string;
  ditugaskan_ke: string;
  foto_bukti: string;
  catatan_admin: string;
}

export interface BackendLaporanResponse {
  status: string;
  message: string;
  data: BackendLaporanItem[];
  total: number;
}

/**
 * Normalizes backend LaporanKerusakan model into the frontend domain Report model.
 */
export function normalizeBackendReport(item: BackendLaporanItem): Report {
  const rawStatus = item.status ? String(item.status).toLowerCase() : 'menunggu';
  const normalizedStatus = (rawStatus as ReportStatus) || 'menunggu';
  const reportId = item.ID ?? item.id ?? 0;

  let roadAuthority: RoadAuthority = 'tidak_teridentifikasi';
  const jenisLower = (item.jenis_jalan || '').toLowerCase();
  if (jenisLower === 'desa') {
    roadAuthority = 'desa';
  } else if (jenisLower === 'kabupaten') {
    roadAuthority = 'kabupaten';
  } else if (jenisLower === 'provinsi') {
    roadAuthority = 'provinsi';
  } else if (jenisLower === 'nasional') {
    roadAuthority = 'nasional';
  }

  return {
    id: reportId,
    userId: item.user_id,
    wilayahId: item.wilayah_id,
    title: item.judul,
    description: item.deskripsi,
    latitude: item.latitude,
    longitude: item.longitude,
    imageUrl: item.image_url,
    status: normalizedStatus,
    createdAt: item.CreatedAt,
    updatedAt: item.UpdatedAt,
    roadAuthority,
    damageType: item.tipe_kerusakan,
    ...normalizeReportSeverity(item),
    severityVerifiedBy: item.severity_verified_by,
    severityVerifiedAt: item.severity_verified_at,
    severityLegacy: item.severity_legacy,
    roadName: item.wilayah?.nama ? `Desa ${item.wilayah.nama}` : undefined,
    handlingNote: item.catatan_admin,
    assignedTo: item.ditugaskan_ke,
    repairEvidenceUrl: item.foto_bukti,
    reporterName: item.user?.name,
    reporterEmail: item.user?.email,
    villageName: item.wilayah?.nama,
    ai: normalizeReportAI(item),
  };
}

/**
 * Hook to fetch verified KPI stats from GET /api/admin/dashboard
 */
export function useAdminDashboardStats() {
  const { user, role } = useAuth();
  return useQuery({
    queryKey: ['admin', 'dashboard', 'stats', { userId: user?.id, role, wilayahId: user?.wilayahId }],
    queryFn: async ({ signal }) => {
      const response = await apiClient.get<BackendDashboardStatsResponse>('/admin/dashboard', { signal });
      return response.data;
    },
    enabled: Boolean(user?.id),
  });
}

const severityBuckets = ['belum_dinilai', 'ringan', 'sedang', 'berat'] as const;

export function useAdminSeverityStats() {
  const { user, role } = useAuth();
  const jenisJalan = role === 'admin_pu' ? 'kabupaten' : undefined;
  return useQuery({
    queryKey: ['admin', 'dashboard', 'severity', { userId: user?.id, role, wilayahId: user?.wilayahId }],
    queryFn: async ({ signal }) => {
      // Phase 02A persists official severity only for verified reports. The existing
      // list filter gives the full scoped count without downloading every page.
      return Promise.all(severityBuckets.map(async (severity) => {
        const params = { severity, limit: 1, ...(jenisJalan && { jenis_jalan: jenisJalan }) };
        const response = await apiClient.get<BackendLaporanResponse>('/admin/laporan', { params, signal });
        if (!Number.isSafeInteger(response.total) || response.total < 0 || !Array.isArray(response.data) ||
          response.data.length !== Math.min(response.total, 1) ||
          response.data.some((report) => !matchesSeverityFilter(normalizeReportSeverity(report), severity))) {
          throw new Error('Data statistik keparahan belum tersedia.');
        }
        return { severity, count: response.total };
      }));
    },
    enabled: Boolean(user?.id && role && role !== 'warga'),
  });
}

/**
 * Hook to fetch verified reports from GET /api/admin/laporan
 */
export function useAdminLaporan(options?: {
  status?: string;
  search?: string;
  limit?: number;
  page?: number;
  jenis_jalan?: string;
  severity?: SeverityFilter;
  wilayah_id?: number | string;
  start_date?: string;
  end_date?: string;
  sort_by?: 'newest' | 'oldest' | 'priority' | string;
}) {
  const { user, role } = useAuth();
  return useQuery({
    queryKey: ['admin', 'laporan', { userId: user?.id, role, wilayahId: user?.wilayahId }, options],
    queryFn: async ({ signal }) => {
      const params: Record<string, string | number> = {};
      if (options?.status) params['status'] = options.status;
      if (options?.search) params['search'] = options.search;
      if (options?.limit) params['limit'] = options.limit;
      if (options?.page) params['page'] = options.page;
      if (options?.jenis_jalan) params['jenis_jalan'] = options.jenis_jalan;
      if (options?.severity && options.severity !== 'all') params['severity'] = options.severity;
      if (options?.wilayah_id && options.wilayah_id !== 'all') params['wilayah_id'] = options.wilayah_id;
      if (options?.start_date) params['start_date'] = options.start_date;
      if (options?.end_date) params['end_date'] = options.end_date;
      if (options?.sort_by) params['sort_by'] = options.sort_by;

      const response = await apiClient.get<BackendLaporanResponse>('/admin/laporan', { params, signal });
      return {
        reports: (response.data || []).map(normalizeBackendReport),
        total: response.total || 0,
      };
    },
    enabled: Boolean(user?.id),
  });
}

export interface AdminWilayahItem {
  id: number;
  nama: string;
  tipe?: string;
}

export interface AdminWilayahResponse {
  status: string;
  data: AdminWilayahItem[];
}

/**
 * Hook to fetch active administrative regions from GET /api/admin/wilayah
 */
export function useAdminWilayah() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['admin', 'wilayah'],
    queryFn: async ({ signal }) => {
      const response = await apiClient.get<AdminWilayahResponse>('/admin/wilayah', { signal });
      return response.data || [];
    },
    staleTime: 5 * 60 * 1000,
    enabled: Boolean(user?.id),
  });
}

export interface BackendLaporanDetailResponse {
  status: string;
  message: string;
  data: BackendLaporanItem;
}

/**
 * Hook to fetch single report detail directly from verified GET /api/admin/laporan/:id
 */
export function useAdminReportDetail(id: number | string | undefined) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['admin', 'laporan', 'detail', String(id)],
    queryFn: async ({ signal }) => {
      if (!id) throw new Error('ID laporan tidak valid');
      const numId = Number(id);
      if (isNaN(numId) || numId <= 0) throw new Error('ID laporan tidak valid');

      // Request directly from verified endpoint: GET /api/admin/laporan/:id
      const response = await apiClient.get<BackendLaporanDetailResponse>(`/admin/laporan/${numId}`, { signal });
      if (!response.data) {
        throw new Error('Data laporan tidak ditemukan');
      }

      return {
        report: normalizeBackendReport(response.data),
        rawItem: response.data,
      };
    },
    enabled: Boolean(id) && Boolean(user?.id),
  });
}


export interface UpdateReportStatusPayload {
  id: number | string;
  status: ReportStatus;
  catatanAdmin?: string;
  ditugaskanKe?: string;
  fotoBukti?: File | null;
}

/**
 * Hook to update report status via PUT /api/admin/laporan/:id/status
 * Supports multipart/form-data for file upload of foto_bukti to Cloudinary.
 */
export function useUpdateReportStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: UpdateReportStatusPayload) => {
      const formData = new FormData();
      formData.append('status', payload.status);
      if (payload.catatanAdmin !== undefined) {
        formData.append('catatan_admin', payload.catatanAdmin);
      }
      if (payload.ditugaskanKe !== undefined) {
        formData.append('ditugaskan_ke', payload.ditugaskanKe);
      }
      if (payload.fotoBukti) {
        formData.append('foto_bukti', payload.fotoBukti);
      }

      const response = await apiClient.put<{
        status: string;
        message: string;
        data: BackendLaporanItem;
      }>(`/admin/laporan/${payload.id}/status`, formData);

      return response;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'laporan'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'map'] });
      queryClient.invalidateQueries({
        queryKey: ['admin', 'laporan', 'detail', String(variables.id)],
      });
      queryClient.invalidateQueries({
        queryKey: ['admin', 'laporan', 'status-history', String(variables.id)],
      });
    },
  });
}

type UpdateReportSeverityPayload = SeverityDecisionPayload & { id: number };

/**
 * Hook to update official report severity via PUT /api/admin/laporan/:id/severity
 */
export function useUpdateReportSeverity() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...decision }: UpdateReportSeverityPayload) => {
      const request = severityDecisionSchema.parse(decision);
      const response = await apiClient.put<unknown>(`/admin/laporan/${id}/severity`, request);
      const result = severityUpdateResponseSchema.safeParse(response);
      if (!result.success || result.data.data.ID !== id) {
        throw new Error('Respons verifikasi tidak dapat dibaca. Periksa riwayat sebelum mencoba lagi.');
      }
      return result.data.data;
    },
    onSettled: async () => {
      // Refresh even after a network error because the server may have committed.
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin', 'laporan'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'map'] }),
      ]);
    },
  });
}

export function useAdminSeverityHistory(reportId: number) {
  const { user, role } = useAuth();
  return useQuery({
    queryKey: ['admin', 'laporan', 'severity-history', reportId, user?.id, role, user?.wilayahId],
    queryFn: async ({ signal }) => {
      const response = await apiClient.get<unknown>(`/admin/laporan/${reportId}/severity-history`, { signal });
      const parsed = severityHistorySchema.safeParse(response);
      if (!parsed.success || parsed.data.total !== parsed.data.data.length ||
        parsed.data.data.some((entry) => entry.laporan_id !== reportId)) {
        throw new Error('Respons riwayat verifikasi tidak dapat dibaca.');
      }
      return parsed.data.data;
    },
    enabled: Boolean(reportId > 0 && user?.id && role && role !== 'warga'),
  });
}

export interface BackendStatusHistoryItem {
  id: number;
  laporan_id: number;
  status_lama: string;
  status_baru: string;
  user_id?: number | null;
  user?: {
    id: number;
    name: string;
    email: string;
    role: string;
  } | null;
  role: string;
  catatan?: string;
  created_at: string;
}

export interface BackendStatusHistoryResponse {
  status: string;
  message: string;
  data: BackendStatusHistoryItem[];
  total: number;
}

/**
 * Hook to fetch official audit trail of report status transitions.
 */
export function useAdminReportStatusHistory(reportId?: number | string) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['admin', 'laporan', 'status-history', String(reportId)],
    queryFn: async ({ signal }) => {
      const response = await apiClient.get<BackendStatusHistoryResponse>(
        `/admin/laporan/${reportId}/status-history`,
        { signal }
      );
      return response.data || [];
    },
    enabled: Boolean(reportId) && Boolean(user?.id),
  });
}

export interface BackendChatItem {
  id: number;
  eventId?: string;
  isAdminMessage?: boolean;
  laporan_kerusakan_id: number;
  user_id: number;
  user: {
    id: number;
    name: string;
    email?: string;
  };
  pesan: string;
  waktu_kirim: string;
  admin_id?: number | null;
  admin?: {
    id: number;
    name: string;
    email?: string;
  } | null;
  balasan?: string | null;
  waktu_balas?: string;
  lampiran_balasan?: {
    url: string;
    nama?: string;
    mime_type?: string;
  } | null;
  lampiran_balasan_url?: string | null;
  lampiran_warga?: ChatMessageEvent['citizen_attachment'];
  menunggu_balasan_admin?: boolean;
}

export interface BackendChatResponse {
  status: string;
  message: string;
  data: BackendChatItem[];
  messages?: ChatMessageEvent[];
}

/**
 * Hook to fetch report chat history from GET /api/admin/laporan/:id/chat
 */
export function useReportChat(reportId: number | string | undefined) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['admin', 'chat', String(reportId)],
    queryFn: async ({ signal }) => {
      if (!reportId) return [];
      const response = await apiClient.get<BackendChatResponse>(
        `/admin/laporan/${reportId}/chat`,
        { signal }
      );
      return response.messages ? toChatItems(response.messages) : response.data || [];
    },
    enabled: Boolean(reportId) && Boolean(user?.id),
    refetchInterval: 5000,
  });
}

export interface BackendAdminInboxItem {
  laporan_id: number;
  judul_laporan: string;
  jenis_jalan: string;
  status_laporan: string;
  wilayah_id: number;
  nama_wilayah: string;
  user_id: number;
  nama_warga: string;
  profile_photo?: string;
  isi_pesan_terakhir: string;
  waktu_pesan_terakhir: string;
  menunggu_balasan_admin: boolean;
  jumlah_pesan_menunggu_balasan?: number;
  total_pesan: number;
}

export interface BackendAdminInboxResponse {
  status: string;
  message: string;
  data: BackendAdminInboxItem[];
}

/**
 * Hook to fetch verified admin chat inbox conversations from GET /api/admin/chat
 */
export function useAdminChatInbox() {
  const { user, role } = useAuth();
  return useQuery({
    queryKey: ['admin', 'chat', 'inbox', { userId: user?.id, role, wilayahId: user?.wilayahId }],
    queryFn: async ({ signal }) => {
      const response = await apiClient.get<BackendAdminInboxResponse>('/admin/chat', { signal });
      return response.data || [];
    },
    enabled: Boolean(user?.id),
    refetchInterval: 5000,
  });
}

/**
 * Hook to reply to citizen chat message via PUT /api/admin/chat/:chat_id
 */
export interface ReplyChatPayload {
  chatId: number;
  balasan?: string;
  lampiran?: File | null;
}

/**
 * Hook to reply to citizen chat message via PUT /api/admin/chat/:chat_id
 */
export function useReplyChat(reportId: number | string | undefined) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ chatId, balasan, lampiran }: ReplyChatPayload) => {
      let body: unknown;
      if (lampiran) {
        const formData = new FormData();
        if (balasan !== undefined && balasan !== null && balasan !== '') {
          formData.append('balasan', balasan);
        }
        formData.append('lampiran', lampiran);
        body = formData;
      } else {
        body = { balasan: balasan || '' };
      }

      const response = await apiClient.put<{
        status: string;
        message: string;
        data: BackendChatItem;
      }>(`/admin/chat/${chatId}`, body);
      return response;
    },
    onSuccess: async () => {
      await Promise.all([
        reportId && queryClient.invalidateQueries({ queryKey: ['admin', 'chat', String(reportId)] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'chat', 'inbox'] }),
      ]);
    },
  });
}

export interface BackendMapReportsResponse {
  status: string;
  data: BackendMapReportItem[];
  total: number;
}

/**
 * Normalizes backend map item strictly according to verified GET /api/admin/map/laporan response
 */
export function normalizeBackendMapReport(item: BackendMapReportItem): AdminMapReport {
  const normalizedStatus = (item.status?.toLowerCase() as ReportStatus) || 'menunggu';

  return {
    id: item.id,
    judul: item.judul,
    latitude: item.latitude,
    longitude: item.longitude,
    status: normalizedStatus,
    tipeKerusakan: item.tipe_kerusakan || 'Kerusakan Jalan',
    jenisJalan: item.jenis_jalan || 'desa',
    ...normalizeReportSeverity(item),
    createdAt: item.created_at,
    imageUrl: item.image_url,
    fotoBukti: item.foto_bukti,
    catatanAdmin: item.catatan_admin,
    reporterName: item.name,
    wilayahId: item.wilayah_id,
    wilayahNama: item.wilayah_nama,
    villageName: item.wilayah_nama,
  };
}

/**
 * Hook to fetch verified reports for GIS Map from GET /api/admin/map/laporan
 */
export function useAdminMapReports(params?: {
  jenis_jalan?: string;
  status?: string;
  severity?: string;
  wilayah_id?: string | number;
}) {
  const { user, role } = useAuth();
  return useQuery({
    queryKey: ['admin', 'map', 'laporan', { userId: user?.id, role, wilayahId: user?.wilayahId }, params],
    queryFn: async ({ signal }) => {
      const queryParams: Record<string, string> = {};
      if (params?.jenis_jalan && params.jenis_jalan !== 'all') {
        queryParams['jenis_jalan'] = params.jenis_jalan;
      }
      if (params?.status && params.status !== 'all') {
        queryParams['status'] = params.status;
      }
      if (params?.severity && params.severity !== 'all') {
        queryParams['severity'] = params.severity;
      }
      if (params?.wilayah_id && params.wilayah_id !== 'all') {
        queryParams['wilayah_id'] = String(params.wilayah_id);
      }

      const response = await apiClient.get<BackendMapReportsResponse>('/admin/map/laporan', {
        params: Object.keys(queryParams).length > 0 ? queryParams : undefined,
        signal,
      });
      const rawList = response.data || [];
      return {
        reports: rawList.map(normalizeBackendMapReport),
        total: response.total ?? rawList.length,
      };
    },
    enabled: Boolean(user?.id),
  });
}

export type { AdminMapReport, BackendMapReportItem };

