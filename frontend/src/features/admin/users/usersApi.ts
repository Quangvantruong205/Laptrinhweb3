import { api } from '@/shared/api/client'
import { queryString } from '@/shared/api/queryString'
import type { SessionUser } from '@/shared/api/session'
import type { Page } from '@/shared/types/product'

export type AdminUser = SessionUser
export type UserStatus = AdminUser['status']

export interface UserQuery {
  status?: UserStatus
  email?: string
  page?: number
  size?: number
}

export const usersKey = ['admin', 'users'] as const

export const listUsers = ({ status, email, page, size }: UserQuery, signal?: AbortSignal) =>
  api<Page<AdminUser>>(`/api/v1/admin/users${queryString({ status, email, page, size })}`, { signal })

export const changeUserStatus = (userId: string, status: UserStatus) =>
  api<AdminUser>(`/api/v1/admin/users/${userId}/status`, { method: 'PATCH', body: { status } })
