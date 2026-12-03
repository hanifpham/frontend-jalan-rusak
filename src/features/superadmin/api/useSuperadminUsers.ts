import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/features/auth/useAuth';
import { type UpdateUserPayload } from '@/types/superadmin';
import { createManagedUser, deleteManagedUser, listManagedUsers, updateManagedUser } from './superadminUsers';

export interface SuperadminUsersFilter {
  page?: number;
  limit?: number;
  role?: string;
  search?: string;
}

export function useSuperadminUsers(filters?: SuperadminUsersFilter) {
  const { user, role } = useAuth();
  return useQuery({
    queryKey: ['superadmin', 'users', { userId: user?.id, role }, filters],
    queryFn: async ({ signal }) => {
      const params: Record<string, string | number> = {};
      if (filters?.page) params.page = filters.page;
      if (filters?.limit) params.limit = filters.limit;
      if (filters?.role && filters.role !== 'all') params.role = filters.role;
      if (filters?.search && filters.search.trim()) params.search = filters.search.trim();

      return listManagedUsers({ params, signal });
    },
    enabled: Boolean(user?.id) && role === 'super_admin',
  });
}

export function useCreateUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createManagedUser,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['superadmin', 'users'] });
    },
  });
}

export function useUpdateUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateUserPayload }) => updateManagedUser(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['superadmin', 'users'] });
    },
  });
}

export function useDeleteUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteManagedUser,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['superadmin', 'users'] });
    },
  });
}
