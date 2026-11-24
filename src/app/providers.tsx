import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { isUnauthorizedError, isForbiddenError } from '@/services/api/errors';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 2, // 2 minutes
      retry: (failureCount, error) => {
        // Never retry on 401 Unauthorized or 403 Forbidden
        if (isUnauthorizedError(error) || isForbiddenError(error)) {
          return false;
        }
        return failureCount < 2;
      },
      refetchOnWindowFocus: false,
    },
  },
});

export interface AppProvidersProps {
  children: React.ReactNode;
}

export function AppProviders({ children }: AppProvidersProps) {
  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
}
