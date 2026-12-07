import { networkError, toApiError } from './errors'
import { getSession, reloadSession, setSession, startSession, type AuthResponse, type Session } from './session'

const BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? (import.meta.env.DEV ? 'http://localhost:8080' : '')).replace(/\/+$/, '')
const REFRESH_PATH = '/api/v1/auth/refresh'
// Refresh sớm một chút để token không hết hạn khi request đang đi qua gateway
const EXPIRY_MARGIN_MS = 30_000

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
  /** Gửi access token khi đã đăng nhập; mặc định true. */
  auth?: boolean
  headers?: Record<string, string>
  signal?: AbortSignal
}

/** Gọi gateway; ném ApiError khi phản hồi không phải 2xx hoặc khi lỗi mạng. */
export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  let token = options.auth === false ? undefined : await accessToken()
  let response = await send(path, options, token)
  if (response.status === 401 && token) {
    // Bị từ chối dù chưa hết hạn (ví dụ đồng hồ server chạy nhanh): refresh một lần rồi gửi lại, hết phiên thì gửi không kèm token
    token = (await refreshSession(token))?.accessToken
    response = await send(path, options, token)
  }
  if (!response.ok) throw await toApiError(response)
  const body = await response.text()
  return (body ? JSON.parse(body) : undefined) as T
}

async function send(path: string, { method = 'GET', body, headers, signal }: RequestOptions, token: string | undefined) {
  const all = new Headers(headers)
  all.set('Accept', 'application/json')
  if (body !== undefined) all.set('Content-Type', 'application/json')
  if (token) all.set('Authorization', `Bearer ${token}`)
  try {
    return await fetch(BASE_URL + path, { method, headers: all, body: body === undefined ? undefined : JSON.stringify(body), signal })
  } catch (error) {
    // Bên gọi tự huỷ (TanStack Query, quá thời gian chờ): không phải lỗi kết nối
    if (signal?.aborted) throw error
    throw networkError()
  }
}

const expiring = (session: Session) => session.accessTokenExpiresAt - EXPIRY_MARGIN_MS <= Date.now()

async function accessToken(): Promise<string | undefined> {
  const session = getSession()
  if (!session) return undefined
  if (!expiring(session)) return session.accessToken
  return (await refreshSession(session.accessToken))?.accessToken
}

let refreshing: Promise<Session | null> | undefined

/**
 * Trả về phiên mới thay cho phiên có access token `stale`, hoặc null khi phiên đã kết thúc.
 * Mỗi lúc chỉ refresh một lần, kể cả giữa các tab: server coi lần refresh thứ hai cùng token là dùng lại và kết thúc phiên.
 */
function refreshSession(stale: string): Promise<Session | null> {
  refreshing ??= withRefreshLock(() => refresh(stale)).finally(() => {
    refreshing = undefined
  })
  return refreshing
}

async function withRefreshLock<T>(task: () => Promise<T>): Promise<T> {
  // navigator.locks chỉ có trên https hoặc localhost
  if (!navigator.locks) return task()
  let result: T | undefined
  await navigator.locks.request('fs-session-refresh', async () => {
    result = await task()
  })
  return result as T
}

async function refresh(stale: string): Promise<Session | null> {
  const session = reloadSession()
  if (!session) return null
  // Tab hoặc request khác đã refresh trong lúc chờ khoá
  if (session.accessToken !== stale && !expiring(session)) return session
  const response = await send(REFRESH_PATH, { method: 'POST', body: { refreshToken: session.refreshToken } }, undefined)
  if (response.ok) {
    startSession((await response.json()) as AuthResponse)
    return getSession()
  }
  if (response.status === 400 || response.status === 401) {
    // Hết hạn, bị thu hồi hoặc bị dùng lại; giữ nguyên phiên mà tab khác vừa tạo trong lúc đó
    if (reloadSession()?.refreshToken === session.refreshToken) setSession(null)
    return null
  }
  throw await toApiError(response)
}
