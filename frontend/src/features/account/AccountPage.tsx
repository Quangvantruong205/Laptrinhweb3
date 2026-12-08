import { useMutation } from '@tanstack/react-query'
import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { useAuth, type Address, type User } from '@/features/auth/AuthContext'
import { NAME_MAX_LENGTH, normalizePhone, PHONE_MESSAGE, PHONE_PATTERN } from '@/features/auth/validation'
import { listOrders, PAYMENT_LABELS, type Order } from '@/features/orders/ordersStore'
import { errorMessage, fieldErrors } from '@/shared/api/errors'
import { GridIcon, LogoutIcon, MapPinIcon, PackageIcon, UserCircleIcon } from '@/shared/components/icons'
import { EmptyState } from '@/shared/components/ui/EmptyState'
import { Field } from '@/shared/components/ui/Field'
import { BUTTON_SOLID, CARD, INPUT } from '@/shared/components/ui/styles'
import { PROVINCES } from '@/shared/config/provinces'
import { useCurrency } from '@/shared/context/CurrencyContext'
import { useToast } from '@/shared/context/ToastContext'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import { cn } from '@/shared/utils/cn'
import { ProductImage } from '@/shared/components/ui/ProductImage'

const TABS = [
  { key: 'profile', label: 'Thông tin tài khoản', icon: <UserCircleIcon className="size-5" /> },
  { key: 'orders', label: 'Đơn hàng của tôi', icon: <PackageIcon className="size-5" /> },
  { key: 'address', label: 'Sổ địa chỉ', icon: <MapPinIcon className="size-5" /> },
] as const
type TabKey = (typeof TABS)[number]['key']

export function AccountPage() {
  const { user, logout } = useAuth()
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const notify = useToast()
  const tab: TabKey = TABS.find((t) => t.key === params.get('tab'))?.key ?? 'profile'
  useDocumentTitle(TABS.find((t) => t.key === tab)?.label)

  // RequireAuth chỉ hiện trang này khi đã đăng nhập
  if (!user) return null

  const signOut = async () => {
    // Rời trang ngay (không chờ transition): nếu RequireAuth còn hiện, nó sẽ đưa người vừa đăng xuất sang trang đăng nhập
    await navigate('/', { flushSync: true })
    await logout()
    notify('Đã đăng xuất')
  }

  return (
    <main className="flex-1 bg-page">
      <div className="mx-auto flex max-w-[1280px] flex-col gap-6 px-4 py-6 md:px-6 lg:flex-row lg:items-start">
        <aside className={cn(CARD, 'lg:sticky lg:top-24 lg:w-[280px] lg:shrink-0')}>
          <div className="flex items-center gap-3">
            <span className="grid size-12 shrink-0 place-items-center rounded-full bg-[#434343] text-lg font-bold text-white uppercase">
              {user.name.charAt(0)}
            </span>
            <span className="min-w-0">
              <span className="block truncate font-semibold">{user.name}</span>
              <span className="block truncate text-xs text-[#707070]">{user.email}</span>
            </span>
          </div>
          <nav aria-label="Tài khoản" className="mt-5 flex gap-1 overflow-x-auto lg:flex-col">
            {TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                aria-current={t.key === tab ? 'page' : undefined}
                onClick={() => setParams({ tab: t.key })}
                className={cn(
                  'flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors',
                  t.key === tab ? 'bg-[#f6f6f6] font-semibold' : 'text-[#434343] hover:bg-black/4',
                )}
              >
                {t.icon}
                {t.label}
              </button>
            ))}
            {user.isAdmin && (
              <Link to="/admin" className="flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-[#434343] hover:bg-black/4">
                <GridIcon className="size-5" />
                Trang quản trị
              </Link>
            )}
            <button type="button" onClick={signOut} className="flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-[#434343] hover:bg-black/4">
              <LogoutIcon className="size-5" />
              Đăng xuất
            </button>
          </nav>
        </aside>

        <section className={cn(CARD, 'min-w-0 flex-1')}>
          {tab === 'profile' && <ProfileForm user={user} />}
          {tab === 'orders' && <OrderList />}
          {tab === 'address' && <AddressForm user={user} />}
        </section>
      </div>
    </main>
  )
}

function SectionTitle({ title, description }: { title: string; description: string }) {
  return (
    <div className="mb-6 border-b-[0.8px] border-[#e7e7e7] pb-4">
      <h1 className="text-xl font-bold">{title}</h1>
      <p className="mt-1 text-sm text-[#707070]">{description}</p>
    </div>
  )
}

function ProfileForm({ user }: { user: User }) {
  const { updateProfile, updateDetails } = useAuth()
  const notify = useToast()
  const [form, setForm] = useState({ name: user.name, phone: user.phone ?? '', birthday: user.birthday ?? '', gender: user.gender ?? 'female' })
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({})
  const save = useMutation({ mutationFn: ({ name, phone }: { name: string; phone: string }) => updateProfile(name, phone) })

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const name = form.name.trim()
    const phone = normalizePhone(form.phone)
    const found = { name: name ? undefined : 'Vui lòng nhập họ tên', phone: PHONE_PATTERN.test(phone) ? undefined : PHONE_MESSAGE }
    setErrors(found)
    if (found.name || found.phone) return
    try {
      await save.mutateAsync({ name, phone })
      updateDetails({ birthday: form.birthday || undefined, gender: form.gender })
      notify('Đã lưu thông tin tài khoản')
    } catch (error) {
      const fields = fieldErrors(error)
      setErrors({ name: fields.fullName, phone: fields.phone })
      if (!fields.fullName && !fields.phone) notify(errorMessage(error))
    }
  }

  return (
    <form onSubmit={submit} className="max-w-xl">
      <SectionTitle title="Thông tin tài khoản" description="Quản lý thông tin cá nhân để nhận ưu đãi phù hợp" />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Họ và tên" error={errors.name} className="sm:col-span-2">
          <input className={INPUT} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} aria-invalid={!!errors.name} maxLength={NAME_MAX_LENGTH} />
        </Field>
        <Field label="Email">
          <input className={cn(INPUT, 'bg-[#f6f6f6] text-[#707070]')} value={user.email} readOnly />
        </Field>
        <Field label="Số điện thoại" error={errors.phone}>
          <input className={INPUT} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} aria-invalid={!!errors.phone} inputMode="tel" />
        </Field>
        <Field label="Ngày sinh">
          <input className={INPUT} type="date" value={form.birthday} onChange={(e) => setForm({ ...form, birthday: e.target.value })} />
        </Field>
        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1.5 text-sm font-medium">Giới tính</legend>
          <div className="flex h-12 items-center gap-5">
            {([['female', 'Nữ'], ['male', 'Nam'], ['other', 'Khác']] as const).map(([value, label]) => (
              <label key={value} className="flex items-center gap-2 text-sm">
                <input type="radio" name="gender" checked={form.gender === value} onChange={() => setForm({ ...form, gender: value })} className="size-4 accent-[#434343]" />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
      </div>
      <button type="submit" disabled={save.isPending} className={cn(BUTTON_SOLID, 'mt-6 h-11 px-8')}>
        {save.isPending ? 'Đang lưu…' : 'Lưu thay đổi'}
      </button>
    </form>
  )
}

const EMPTY_ADDRESS: Address = { fullName: '', phone: '', province: '', district: '', ward: '', street: '' }

function AddressForm({ user }: { user: User }) {
  const { updateDetails } = useAuth()
  const notify = useToast()
  const [address, setAddress] = useState<Address>(user.address ?? { ...EMPTY_ADDRESS, fullName: user.name, phone: user.phone ?? '' })

  const fields: [keyof Address, string][] = [
    ['fullName', 'Họ và tên người nhận'],
    ['phone', 'Số điện thoại'],
    ['district', 'Quận / Huyện'],
    ['ward', 'Phường / Xã'],
    ['street', 'Số nhà, tên đường'],
  ]

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (Object.values(address).some((v) => !v.trim())) return notify('Vui lòng điền đầy đủ địa chỉ')
    updateDetails({ address })
    notify('Đã lưu địa chỉ mặc định')
  }

  return (
    <form onSubmit={submit} className="max-w-xl">
      <SectionTitle title="Sổ địa chỉ" description="Địa chỉ mặc định sẽ được điền sẵn khi thanh toán" />
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.slice(0, 2).map(([key, label]) => (
          <Field key={key} label={label}>
            <input className={INPUT} value={address[key]} onChange={(e) => setAddress({ ...address, [key]: e.target.value })} />
          </Field>
        ))}
        <Field label="Tỉnh / Thành phố">
          <select className={INPUT} value={address.province} onChange={(e) => setAddress({ ...address, province: e.target.value })}>
            <option value="">Chọn tỉnh / thành phố</option>
            {PROVINCES.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </Field>
        {fields.slice(2).map(([key, label]) => (
          <Field key={key} label={label}>
            <input className={INPUT} value={address[key]} onChange={(e) => setAddress({ ...address, [key]: e.target.value })} />
          </Field>
        ))}
      </div>
      <button type="submit" className={cn(BUTTON_SOLID, 'mt-6 h-11 px-8')}>
        Lưu địa chỉ
      </button>
    </form>
  )
}

function OrderList() {
  const [orders] = useState(listOrders)
  return (
    <div>
      <SectionTitle title="Đơn hàng của tôi" description="Đơn hàng đặt trên trình duyệt này (dữ liệu demo)" />
      {orders.length === 0 ? (
        <EmptyState
          icon={<PackageIcon className="size-10" />}
          title="Bạn chưa có đơn hàng nào"
          action={
            <Link to="/products" className={cn(BUTTON_SOLID, 'h-11 px-6')}>
              Mua sắm ngay
            </Link>
          }
        />
      ) : (
        <ul className="flex flex-col gap-4">
          {orders.map((order) => (
            <OrderCard key={order.code} order={order} />
          ))}
        </ul>
      )}
    </div>
  )
}

function OrderCard({ order }: { order: Order }) {
  const { format } = useCurrency()
  const date = new Date(order.createdAt).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })
  return (
    <li className="rounded-2xl border-[0.8px] border-[#e7e7e7] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-[0.8px] border-[#f0f0f0] pb-3">
        <p className="text-sm">
          <span className="font-semibold">#{order.code}</span>
          <span className="ml-2 text-xs text-[#707070]">{date}</span>
        </p>
        <span className="rounded-full bg-[#fff4e5] px-3 py-1 text-xs font-semibold text-[#b26a00]">Chờ xác nhận</span>
      </div>
      <ul className="flex flex-col gap-3 py-3">
        {order.lines.map((line) => (
          <li key={`${line.slug}-${line.color}-${line.size}`} className="flex items-center gap-3">
            <ProductImage url={line.image} width={100} className="size-14 shrink-0 rounded-lg bg-[#f5f5f5] object-cover" />
            <span className="min-w-0 flex-1">
              <Link to={`/products/${line.slug}`} className="line-clamp-1 text-sm">
                {line.name}
              </Link>
              <span className="text-xs text-[#707070]">
                {[line.color, line.size].filter(Boolean).join(' / ')} × {line.quantity}
              </span>
            </span>
            <span className="text-sm font-semibold">{format(line.price * line.quantity)}</span>
          </li>
        ))}
      </ul>
      <OrderFooter>
        <span className="text-xs text-[#707070]">{PAYMENT_LABELS[order.paymentMethod]}</span>
        <span className="text-sm">
          Tổng tiền: <b className="text-base">{format(order.total)}</b>
        </span>
      </OrderFooter>
    </li>
  )
}

const OrderFooter = ({ children }: { children: ReactNode }) => (
  <div className="flex flex-wrap items-center justify-between gap-2 border-t-[0.8px] border-[#f0f0f0] pt-3">{children}</div>
)
