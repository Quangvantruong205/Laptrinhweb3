import { api } from '@/shared/api/client'
import { getSession, type AuthResponse, type SessionUser } from '@/shared/api/session'

const LOGOUT_TIMEOUT_MS = 5_000

export interface RegisterRequest {
  email: string
  password: string
  fullName: string
  phone?: string
}

export const login = (email: string, password: string) =>
  api<AuthResponse>('/api/v1/auth/login', { method: 'POST', body: { email, password }, auth: false })

export const register = (request: RegisterRequest) =>
  api<AuthResponse>('/api/v1/auth/register', { method: 'POST', body: request, auth: false })

export const getProfile = (signal?: AbortSignal) => api<SessionUser>('/api/v1/users/me', { signal })

export const updateProfile = (fullName: string, phone: string) =>
  api<SessionUser>('/api/v1/users/me', { method: 'PUT', body: { fullName, phone } })

export async function logout() {
  const session = getSession()
  if (!session) return
  await api<void>('/api/v1/auth/logout', {
    method: 'POST',
    body: { refreshToken: session.refreshToken },
    signal: AbortSignal.timeout(LOGOUT_TIMEOUT_MS),
  })
}
