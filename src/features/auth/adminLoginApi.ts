import { apiClient } from '@/services/api/client';
import { isAdminRole, webAdminOnlyMessage } from '@/lib/permissions';
import type { UserSummary } from '@/types/domain';

interface BackendLoginUser {
  id?: number;
  nama?: string;
  email?: string;
  role?: string;
  wilayah_id?: number;
  foto_profil?: string;
  profil_photo?: string;
}

interface BackendLoginPayload extends BackendLoginUser {
  token?: string;
  user?: BackendLoginUser;
  data?: { token?: string; user?: BackendLoginUser };
}

export async function loginAdmin(email: string, password: string): Promise<{ token: string; user: UserSummary }> {
  const response = await apiClient.post<BackendLoginPayload>('/login', { email, password }, { auth: false });
  const token = response?.token || response?.data?.token;
  if (typeof token !== 'string' || !token.trim()) {
    throw new Error('Peladen tidak memberikan token otentikasi yang valid.');
  }

  const rawUser = response.user || response.data?.user || response;
  if (!isAdminRole(rawUser.role)) {
    throw new Error(webAdminOnlyMessage);
  }

  return {
    token,
    user: {
      id: rawUser.id || 0,
      nama: rawUser.nama || email.split('@')[0] || 'Admin',
      email: rawUser.email || email,
      role: rawUser.role,
      wilayahId: rawUser.wilayah_id,
      profilePhoto: rawUser.foto_profil || rawUser.profil_photo,
    },
  };
}
