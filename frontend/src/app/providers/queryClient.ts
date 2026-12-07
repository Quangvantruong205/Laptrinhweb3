import { QueryClient } from '@tanstack/react-query'
import { ApiError } from '@/shared/api/errors'

const MAX_RETRIES = 2

// Lỗi 4xx thử lại vẫn vậy; chỉ thử lại khi mất kết nối hoặc lỗi server
const retryable = (error: unknown) => !(error instanceof ApiError) || error.status === 0 || error.status >= 500

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (failureCount, error) => failureCount < MAX_RETRIES && retryable(error),
    },
  },
})
