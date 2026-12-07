import { useQuery, useQueryClient } from '@tanstack/react-query'
import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore, type ReactNode } from 'react'
import {
  getSession,
  setSession,
  startSession,
  subscribeSession,
  updateSessionUser,
  type AuthResponse,
  type SessionUser,
} from '@/shared/api/session'
import { readJSON, writeJSON } from '@/shared/utils/storage'
import * as authApi from './authApi'

export interface Address {
  fullName: string
  phone: string
  province: string
  district: string
  ward: string
  street: string
}

export interface User {
  id: string
  email: string
  name: string
  phone?: string
  roles: string[]
  isAdmin: boolean
  birthday?: string
  gender?: 'female' | 'male' | 'other'
  address?: Address
}

/** Lưu trên trình duyệt theo từng tài khoản vì Auth API chưa có các trường này; địa chỉ sẽ chuyển sang Order Service (FE-08). */
export type LocalDetails = Pick<User, 'birthday' | 'gender' | 'address'>

export interface RegisterInput {
  name: string
  email: string
  phone: string
  password: string
}

interface AuthContextValue {
  user: User | null
  login: (email: string, password: string) => Promise<User>
  register: (input: RegisterInput) => Promise<User>
  logout: () => Promise<void>
  updateProfile: (name: string, phone: string) => Promise<void>
  updateDetails: (patch: LocalDetails) => void
}

const profileKey = (userId: string | undefined) => ['auth', 'profile', userId] as const

const detailsKey = (userId: string) => `fs-profile:${userId}`
const detailsCache = new Map<string, LocalDetails>()
const detailsListeners = new Set<() => void>()
const NO_DETAILS: LocalDetails = {}

function getDetails(userId: string): LocalDetails {
  let details = detailsCache.get(userId)
  if (!details) {
    details = readJSON<LocalDetails>(detailsKey(userId), {})
    detailsCache.set(userId, details)
  }
  return details
}

function saveDetails(userId: string, patch: LocalDetails) {
  const next = { ...getDetails(userId), ...patch }
  detailsCache.set(userId, next)
  writeJSON(detailsKey(userId), next)
  detailsListeners.forEach((listener) => listener())
}

function subscribeDetails(listener: () => void) {
  detailsListeners.add(listener)
  return () => {
    detailsListeners.delete(listener)
  }
}

const toUser = (account: SessionUser, details: LocalDetails): User => ({
  ...details,
  id: account.id,
  email: account.email,
  name: account.fullName,
  phone: account.phone ?? undefined,
  roles: account.roles,
  isAdmin: account.roles.includes('ADMIN'),
})

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const account = useSyncExternalStore(subscribeSession, getSession)?.user ?? null
  const accountId = account?.id
  const details = useSyncExternalStore(subscribeDetails, () => (accountId ? getDetails(accountId) : NO_DETAILS))

  // Lấy tên, quyền mới nếu bị đổi ở nơi khác, và kết thúc phiên mà server không còn chấp nhận
  const { data: profile } = useQuery({
    queryKey: profileKey(accountId),
    queryFn: ({ signal }) => authApi.getProfile(signal),
    enabled: accountId !== undefined,
    staleTime: 5 * 60_000,
  })
  useEffect(() => {
    if (profile) updateSessionUser(profile)
  }, [profile])

  const begin = useCallback(
    (response: AuthResponse) => {
      queryClient.setQueryData(profileKey(response.user.id), response.user)
      startSession(response)
      return toUser(response.user, getDetails(response.user.id))
    },
    [queryClient],
  )

  const login = useCallback(async (email: string, password: string) => begin(await authApi.login(email, password)), [begin])

  const register = useCallback(
    async ({ name, email, phone, password }: RegisterInput) =>
      begin(await authApi.register({ email, password, fullName: name, phone: phone || undefined })),
    [begin],
  )

  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } catch {
      // Đăng xuất trên máy này không phụ thuộc server; refresh token sẽ tự hết hạn
    }
    setSession(null)
    queryClient.clear()
  }, [queryClient])

  const updateProfile = useCallback(
    async (name: string, phone: string) => {
      const updated = await authApi.updateProfile(name, phone)
      queryClient.setQueryData(profileKey(updated.id), updated)
      updateSessionUser(updated)
    },
    [queryClient],
  )

  const updateDetails = useCallback((patch: LocalDetails) => {
    const userId = getSession()?.user.id
    if (userId) saveDetails(userId, patch)
  }, [])

  const user = useMemo(() => (account ? toUser(account, details) : null), [account, details])
  const value = useMemo(
    () => ({ user, login, register, logout, updateProfile, updateDetails }),
    [user, login, register, logout, updateProfile, updateDetails],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth phải được dùng bên trong <AuthProvider>')
  return context
}
