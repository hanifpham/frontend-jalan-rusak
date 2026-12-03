import { z } from 'zod';
import { isAdminRole } from '@/lib/permissions';
import { apiClient, type RequestOptions } from '@/services/api/client';
import { type CreateUserPayload, type UpdateUserPayload } from '@/types/superadmin';

const userId = z.number().int().positive().max(0xFFFFFFFF);
const managedUser = z.object({
  id: userId.optional(),
  ID: userId.optional(),
  name: z.string(),
  email: z.string(),
  role: z.enum(['warga', 'admin_pemdes', 'admin_pu', 'super_admin']),
  wilayah_id: userId.nullish(),
  wilayah: z.object({ id: z.number().optional(), ID: z.number().optional(), nama: z.string(), tipe: z.string() })
    .transform(({ id, ID, ...data }) => {
      const parsed = userId.safeParse(id ?? ID);
      return parsed.success ? { ...data, id: parsed.data } : null;
    }).nullish(),
  profile_photo: z.string().nullish(),
  phone: z.string().nullish(),
  created_at: z.string().optional(),
  CreatedAt: z.string().optional(),
  updated_at: z.string().optional(),
  UpdatedAt: z.string().optional(),
}).refine(({ id, ID }) => (id ?? ID) !== undefined && (id === undefined || ID === undefined || id === ID), {
  message: 'ID pengguna dari server tidak valid',
}).transform(({ id, ID, created_at, CreatedAt, updated_at, UpdatedAt, ...data }) => ({
  ...data,
  id: userId.parse(id ?? ID),
  created_at: created_at ?? CreatedAt,
  updated_at: updated_at ?? UpdatedAt,
}));

const usersResponse = z.object({
  data: z.object({ users: z.array(managedUser), page: z.number(), limit: z.number(), total: z.number(), total_data: z.number().optional() }),
});
const userResponse = z.object({ data: managedUser });
const usersPath = '/superadmin/users';

export async function listManagedUsers(options?: RequestOptions) {
  return usersResponse.parse(await apiClient.get<unknown>(usersPath, options)).data;
}

export async function createManagedUser(payload: CreateUserPayload) {
  if (!isAdminRole(payload.role)) {
    throw new Error('Portal Web hanya dapat menambahkan akun administratif.');
  }
  return userResponse.parse(await apiClient.post<unknown>(usersPath, payload)).data;
}

export async function updateManagedUser(id: number, payload: UpdateUserPayload) {
  return userResponse.parse(await apiClient.put<unknown>(`${usersPath}/${userId.parse(id)}`, payload)).data;
}

export function deleteManagedUser(id: number) {
  return apiClient.delete<{ status: string; message: string }>(`${usersPath}/${userId.parse(id)}`);
}
