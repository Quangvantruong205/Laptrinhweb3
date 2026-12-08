import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { useAuth } from '@/features/auth/AuthContext'
import { errorMessage } from '@/shared/api/errors'
import { LockIcon, SearchIcon } from '@/shared/components/icons'
import { Pagination } from '@/shared/components/ui/Pagination'
import { useToast } from '@/shared/context/ToastContext'
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import { cn } from '@/shared/utils/cn'
import { AdminPageHeader } from '../components/AdminPageHeader'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { LoadError, LoadingRows } from '../components/QueryState'
import { StatusBadge, type BadgeTone } from '../components/StatusBadge'
import { ADMIN_BUTTON_OUTLINE, ADMIN_CONTROL, ADMIN_INPUT, TABLE, TABLE_WRAP, TD, TH } from '../components/styles'
import { formatDateTime } from '../format'
import { changeUserStatus, listUsers, usersKey, type AdminUser, type UserStatus } from './usersApi'

const PAGE_SIZE = 20

const STATUS: Record<UserStatus, { label: string; tone: BadgeTone }> = {
  ACTIVE: { label: 'Hoạt động', tone: 'green' },
  LOCKED: { label: 'Đã khoá', tone: 'red' },
  DISABLED: { label: 'Vô hiệu hoá', tone: 'gray' },
}

const ROLE_LABELS: Record<string, string> = { ADMIN: 'Quản trị', USER: 'Khách hàng' }

const isStatus = (value: string | null): value is UserStatus => value !== null && value in STATUS

interface PendingChange {
  user: AdminUser
  status: UserStatus
}

export function UsersPage() {
  useDocumentTitle('Người dùng')
  const { user: me } = useAuth()
  const notify = useToast()
  const queryClient = useQueryClient()
  const [params, setParams] = useSearchParams()
  const statusParam = params.get('status')
  const status = isStatus(statusParam) ? statusParam : undefined
  const page = Math.max(1, Number(params.get('page')) || 1)
  const [email, setEmail] = useState(params.get('email') ?? '')
  const emailFilter = useDebouncedValue(email.trim(), 400)
  const [pending, setPending] = useState<PendingChange | null>(null)

  useEffect(() => {
    setParams(
      (current) => {
        if ((current.get('email') ?? '') === emailFilter) return current
        const next = new URLSearchParams(current)
        if (emailFilter) next.set('email', emailFilter)
        else next.delete('email')
        next.delete('page')
        return next
      },
      { replace: true },
    )
  }, [emailFilter, setParams])

  const users = useQuery({
    queryKey: [...usersKey, { status, email: emailFilter, page }],
    queryFn: ({ signal }) => listUsers({ status, email: emailFilter || undefined, page: page - 1, size: PAGE_SIZE }, signal),
    placeholderData: keepPreviousData,
  })

  const change = useMutation({
    mutationFn: ({ user, status }: PendingChange) => changeUserStatus(user.id, status),
    onSuccess: (updated) => {
      notify(updated.status === 'ACTIVE' ? `Đã mở khoá ${updated.email}` : `Đã khoá ${updated.email}`)
      setPending(null)
      return queryClient.invalidateQueries({ queryKey: usersKey })
    },
    onError: (error) => notify(errorMessage(error)),
  })

  const update = (changes: Record<string, string | undefined>) =>
    setParams((current) => {
      const next = new URLSearchParams(current)
      for (const [key, value] of Object.entries(changes)) {
        if (value) next.set(key, value)
        else next.delete(key)
      }
      return next
    })

  const totalPages = users.data ? Math.ceil(users.data.totalElements / PAGE_SIZE) : 0

  return (
    <>
      <AdminPageHeader
        title="Người dùng"
        description="Khoá tài khoản thì người dùng không đăng nhập được nữa; phiên đang mở hết hiệu lực trong tối đa 15 phút."
      />

      <div className="mb-4 flex flex-wrap gap-3">
        <label className="relative w-full sm:w-80">
          <span className="sr-only">Tìm theo email</span>
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#9e9e9e]" />
          <input
            type="search"
            className={cn(ADMIN_INPUT, 'pl-9')}
            placeholder="Tìm theo email"
            value={email}
            maxLength={100}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <select
          aria-label="Lọc theo trạng thái"
          className={cn(ADMIN_CONTROL, 'min-w-44')}
          value={status ?? ''}
          onChange={(e) => update({ status: e.target.value || undefined, page: undefined })}
        >
          <option value="">Tất cả trạng thái</option>
          {Object.entries(STATUS).map(([value, { label }]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        {users.data && (
          <p className="ml-auto self-center text-sm text-[#707070]">{users.data.totalElements.toLocaleString('vi-VN')} tài khoản</p>
        )}
      </div>

      <div className={TABLE_WRAP}>
        {users.isPending ? (
          <LoadingRows />
        ) : users.isError ? (
          <LoadError error={users.error} onRetry={() => users.refetch()} />
        ) : users.data.items.length === 0 ? (
          <p className="py-16 text-center text-sm text-[#707070]">Không có tài khoản phù hợp</p>
        ) : (
          <table className={cn(TABLE, users.isPlaceholderData && 'opacity-60')}>
            <thead>
              <tr>
                <th className={TH}>Tài khoản</th>
                <th className={TH}>Số điện thoại</th>
                <th className={TH}>Vai trò</th>
                <th className={TH}>Trạng thái</th>
                <th className={TH}>Ngày tạo</th>
                <th className={cn(TH, 'text-right')}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {users.data.items.map((user) => {
                const self = user.id === me?.id
                const nextStatus: UserStatus = user.status === 'ACTIVE' ? 'LOCKED' : 'ACTIVE'
                return (
                  <tr key={user.id}>
                    <td className={TD}>
                      <div className="flex items-center gap-3">
                        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#f1f1f1] text-sm font-bold text-[#434343] uppercase">
                          {user.fullName.charAt(0)}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate font-semibold">
                            {user.fullName}
                            {self && <span className="ml-1 font-normal text-[#9e9e9e]">(bạn)</span>}
                          </span>
                          <span className="block truncate text-xs text-[#707070]">{user.email}</span>
                        </span>
                      </div>
                    </td>
                    <td className={cn(TD, 'whitespace-nowrap')}>{user.phone ?? '—'}</td>
                    <td className={TD}>
                      <div className="flex flex-wrap gap-1">
                        {user.roles.map((role) => (
                          <StatusBadge key={role} tone={role === 'ADMIN' ? 'blue' : 'gray'}>
                            {ROLE_LABELS[role] ?? role}
                          </StatusBadge>
                        ))}
                      </div>
                    </td>
                    <td className={TD}>
                      <StatusBadge tone={STATUS[user.status].tone}>{STATUS[user.status].label}</StatusBadge>
                    </td>
                    <td className={cn(TD, 'whitespace-nowrap text-[#707070]')}>{formatDateTime(user.createdAt)}</td>
                    <td className={cn(TD, 'text-right')}>
                      <button
                        type="button"
                        className={cn(ADMIN_BUTTON_OUTLINE, 'h-9 px-3')}
                        disabled={self}
                        title={self ? 'Không thể đổi trạng thái tài khoản của chính bạn' : undefined}
                        onClick={() => setPending({ user, status: nextStatus })}
                      >
                        <LockIcon open={nextStatus === 'ACTIVE'} className="size-4" />
                        {nextStatus === 'ACTIVE' ? 'Mở khoá' : 'Khoá'}
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      <Pagination page={page} totalPages={totalPages} onChange={(next) => update({ page: next > 1 ? String(next) : undefined })} />

      <ConfirmDialog
        open={pending !== null}
        title={pending?.status === 'ACTIVE' ? 'Mở khoá tài khoản' : 'Khoá tài khoản'}
        confirmLabel={pending?.status === 'ACTIVE' ? 'Mở khoá' : 'Khoá tài khoản'}
        danger={pending?.status !== 'ACTIVE'}
        pending={change.isPending}
        onConfirm={() => pending && change.mutate(pending)}
        onClose={() => setPending(null)}
      >
        {pending?.status === 'ACTIVE' ? (
          <p>
            Cho phép <strong>{pending.user.email}</strong> đăng nhập lại?
          </p>
        ) : (
          <p>
            Khoá <strong>{pending?.user.email}</strong>? Người dùng bị đăng xuất khỏi mọi thiết bị và không đăng nhập được cho tới khi được
            mở khoá.
          </p>
        )}
      </ConfirmDialog>
    </>
  )
}
