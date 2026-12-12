import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/services/api/client';
import { useAuth } from '@/features/auth/useAuth';
import {
  type SuperadminWilayah,
  type SuperadminWilayahResponse,
  type CreateWilayahPayload,
  type UpdateWilayahPayload,
} from '@/types/superadmin';

function normalizeWilayah(w: SuperadminWilayah): SuperadminWilayah {
  return {
    ...w,
    id: w.id ?? w.ID ?? 0,
  };
}

export function useSuperadminWilayah() {
  const { user, role } = useAuth();
  return useQuery({
    queryKey: ['superadmin', 'wilayah', { userId: user?.id, role }],
    queryFn: async ({ signal }) => {
      const response = await apiClient.get<SuperadminWilayahResponse>('/superadmin/wilayah', { signal });
      return (response.data || []).map(normalizeWilayah);
    },
    enabled: Boolean(user?.id) && role === 'super_admin',
  });
}

export function useCreateWilayah() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateWilayahPayload) => {
      const response = await apiClient.post<{
        status: string;
        message: string;
        data: SuperadminWilayah;
      }>('/superadmin/wilayah', payload);
      return normalizeWilayah(response.data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['superadmin', 'wilayah'] });
    },
  });
}

export function useUpdateWilayah() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, payload }: { id: number; payload: UpdateWilayahPayload }) => {
      const response = await apiClient.put<{
        status: string;
        message: string;
        data: SuperadminWilayah;
      }>(`/superadmin/wilayah/${id}`, payload);
      return normalizeWilayah(response.data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['superadmin', 'wilayah'] });
    },
  });
}

export function useDeleteWilayah() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: number) => {
      const response = await apiClient.delete<{
        status: string;
        message: string;
      }>(`/superadmin/wilayah/${id}`);
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['superadmin', 'wilayah'] });
    },
  });
}
