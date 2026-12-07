import { readJSON, writeJSON } from '@/shared/utils/storage'

export interface SessionUser {
  id: string
  email: string
  fullName: string
  phone: string | null
  status: 'ACTIVE' | 'LOCKED' | 'DISABLED'
  roles: string[]
  createdAt: string
}

export interface AuthResponse {
  accessToken: string
  tokenType: 'Bearer'
  /** Tính bằng giây. */
  expiresIn: number
  refreshToken: string
  refreshExpiresIn: number
  user: SessionUser
}

export interface Session {
  accessToken: string
  /** Thời điểm hết hạn (mili giây) theo đồng hồ của trình duyệt. */
  accessTokenExpiresAt: number
  refreshToken: string
  user: SessionUser
}

const STORAGE_KEY = 'fs-session'
const listeners = new Set<() => void>()
let current: Session | null | undefined

function load(): Session | null {
  const value = readJSON<Partial<Session> | null>(STORAGE_KEY, null)
  const valid =
    typeof value?.accessToken === 'string' &&
    typeof value.refreshToken === 'string' &&
    typeof value.accessTokenExpiresAt === 'number' &&
    typeof value.user?.id === 'string' &&
    Array.isArray(value.user.roles)
  return valid ? (value as Session) : null
}

const emit = () => listeners.forEach((listener) => listener())
const same = (a: Session | null, b: Session | null) => JSON.stringify(a) === JSON.stringify(b)

export function getSession(): Session | null {
  if (current === undefined) current = load()
  return current
}

export function setSession(next: Session | null) {
  current = next
  writeJSON(STORAGE_KEY, next)
  emit()
}

export function startSession(response: AuthResponse) {
  setSession({
    accessToken: response.accessToken,
    accessTokenExpiresAt: Date.now() + response.expiresIn * 1000,
    refreshToken: response.refreshToken,
    user: response.user,
  })
}

export function updateSessionUser(user: SessionUser) {
  const session = getSession()
  if (session?.user.id === user.id && JSON.stringify(session.user) !== JSON.stringify(user)) setSession({ ...session, user })
}

/** Đọc lại storage: tab khác có thể đã refresh token trước khi sự kiện storage tới tab này. */
export function reloadSession(): Session | null {
  const stored = load()
  if (current === undefined || !same(current, stored)) {
    current = stored
    emit()
  }
  return current
}

export function subscribeSession(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

window.addEventListener('storage', (event) => {
  if (event.key === STORAGE_KEY || event.key === null) reloadSession()
})
