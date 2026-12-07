import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { useAuth, type Address } from '@/features/auth/AuthContext'
import { useCart } from '@/features/cart/CartContext'
import { newOrderCode, saveOrder, type PaymentMethod } from '@/features/orders/ordersStore'
import { ArrowLeftIcon } from '@/shared/components/icons'
import { EmptyState } from '@/shared/components/ui/EmptyState'
import { ChoiceCard, Field } from '@/shared/components/ui/Field'
import { BUTTON_OUTLINE, BUTTON_SOLID, CARD, INPUT } from '@/shared/components/ui/styles'
import { PROVINCES } from '@/shared/config/provinces'
import { useCurrency } from '@/shared/context/CurrencyContext'
import { useToast } from '@/shared/context/ToastContext'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import { cn } from '@/shared/utils/cn'
import { ProductImage } from '@/shared/components/ui/ProductImage'

const SHIPPING = {
  standard: { label: 'Giao hàng tiêu chuẩn', note: '2 – 4 ngày · Miễn phí cho đơn từ 500.000₫', fee: 30000 },
  express: { label: 'Giao hàng hoả tốc', note: 'Trong ngày tại nội thành TP. HCM và Hà Nội', fee: 50000 },
} as const
type ShippingKey = keyof typeof SHIPPING

const PAYMENTS: { key: PaymentMethod; title: string; description: string }[] = [
  { key: 'cod', title: 'Thanh toán khi nhận hàng (COD)', description: 'Kiểm tra hàng trước khi thanh toán' },
  { key: 'bank-transfer', title: 'Chuyển khoản ngân hàng', description: 'Thông tin chuyển khoản hiển thị sau khi đặt hàng' },
  { key: 'mock-gateway', title: 'Cổng thanh toán (giả lập)', description: 'Dùng cho môi trường demo, không trừ tiền thật' },
]

const FREE_SHIPPING_FROM = 500000
const VOUCHERS: Record<string, { label: string; minSubtotal: number; discount: (subtotal: number) => number }> = {
  FASHION50: { label: 'Giảm 50.000₫ cho đơn từ 299.000₫', minSubtotal: 299000, discount: () => 50000 },
  WELCOME10: { label: 'Giảm 10% tối đa 100.000₫', minSubtotal: 0, discount: (s) => Math.min(Math.round(s * 0.1), 100000) },
}

type FormState = Address & { email: string; note: string }
type Errors = Partial<Record<keyof FormState, string>>

function validate(form: FormState): Errors {
  const errors: Errors = {}
  if (!form.fullName.trim()) errors.fullName = 'Vui lòng nhập họ tên'
  if (!/^0\d{9}$/.test(form.phone.replace(/\s/g, ''))) errors.phone = 'Số điện thoại gồm 10 số, bắt đầu bằng 0'
  if (!/^\S+@\S+\.\S+$/.test(form.email)) errors.email = 'Email không hợp lệ'
  if (!form.province) errors.province = 'Chọn tỉnh/thành phố'
  if (!form.district.trim()) errors.district = 'Vui lòng nhập quận/huyện'
  if (!form.ward.trim()) errors.ward = 'Vui lòng nhập phường/xã'
  if (!form.street.trim()) errors.street = 'Vui lòng nhập số nhà, tên đường'
  return errors
}

export function CheckoutPage() {
  const { items, removeSelected } = useCart()
  const { user, updateDetails } = useAuth()
  const { format } = useCurrency()
  const notify = useToast()
  const navigate = useNavigate()
  useDocumentTitle('Thanh toán')

  const [form, setForm] = useState<FormState>(() => ({
    fullName: user?.address?.fullName ?? user?.name ?? '',
    phone: user?.address?.phone ?? user?.phone ?? '',
    email: user?.email ?? '',
    province: user?.address?.province ?? '',
    district: user?.address?.district ?? '',
    ward: user?.address?.ward ?? '',
    street: user?.address?.street ?? '',
    note: '',
  }))
  const [errors, setErrors] = useState<Errors>({})
  const [shipping, setShipping] = useState<ShippingKey>('standard')
  const [payment, setPayment] = useState<PaymentMethod>('cod')
  const [voucherInput, setVoucherInput] = useState('')
  const [voucher, setVoucher] = useState<string>()

  const lines = items.filter((i) => i.selected)
  const subtotal = lines.reduce((sum, i) => sum + i.price * i.quantity, 0)
  const shippingFee = shipping === 'standard' && subtotal >= FREE_SHIPPING_FROM ? 0 : SHIPPING[shipping].fee
  const discount = voucher ? VOUCHERS[voucher].discount(subtotal) : 0
  const total = Math.max(subtotal + shippingFee - discount, 0)

  const set = (key: keyof FormState) => (value: string) => {
    setForm((f) => ({ ...f, [key]: value }))
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }))
  }

  const applyVoucher = () => {
    const code = voucherInput.trim().toUpperCase()
    const found = VOUCHERS[code]
    if (!found) return notify('Mã giảm giá không tồn tại')
    if (subtotal < found.minSubtotal) return notify(`Đơn hàng chưa đủ ${format(found.minSubtotal)} để dùng mã này`)
    setVoucher(code)
    notify(`Đã áp dụng mã ${code}`)
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const found = validate(form)
    setErrors(found)
    if (Object.keys(found).length > 0) {
      notify('Vui lòng kiểm tra lại thông tin giao hàng')
      return
    }
    const { email, note, ...address } = form
    const code = newOrderCode()
    saveOrder({
      code,
      createdAt: new Date().toISOString(),
      status: 'PENDING_CONFIRMATION',
      paymentMethod: payment,
      shippingLabel: SHIPPING[shipping].label,
      shippingFee,
      discount,
      subtotal,
      total,
      address,
      email,
      note: note.trim() || undefined,
      lines: lines.map(({ slug, name, image, color, size, price, quantity }) => ({ slug, name, image, color, size, price, quantity })),
    })
    if (user && !user.address) updateDetails({ address })
    removeSelected()
    navigate(`/order-success/${code}`, { replace: true })
  }

  if (lines.length === 0) {
    return (
      <main className="flex-1 bg-page px-4 py-10">
        <div className={cn(CARD, 'mx-auto max-w-2xl')}>
          <EmptyState
            title="Chưa có sản phẩm để thanh toán"
            description="Hãy chọn sản phẩm trong giỏ hàng trước khi thanh toán."
            action={
              <Link to="/cart" className={cn(BUTTON_SOLID, 'h-11 px-6')}>
                Về giỏ hàng
              </Link>
            }
          />
        </div>
      </main>
    )
  }

  return (
    <main className="flex-1 bg-page">
      <form onSubmit={submit} noValidate className="mx-auto max-w-[1280px] px-4 py-6 md:px-6">
        <Link to="/cart" className={cn(BUTTON_OUTLINE, 'mb-6 h-10 px-3 text-xs font-normal')}>
          <ArrowLeftIcon className="-ml-1 size-5" />
          Quay lại giỏ hàng
        </Link>
        <h1 className="mb-6 text-2xl font-bold">Thanh toán</h1>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_420px]">
          <div className="flex flex-col gap-6">
            <section className={CARD}>
              <h2 className="mb-5 text-lg font-bold">Thông tin giao hàng</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Họ và tên" error={errors.fullName}>
                  <input className={INPUT} value={form.fullName} onChange={(e) => set('fullName')(e.target.value)} aria-invalid={!!errors.fullName} autoComplete="name" />
                </Field>
                <Field label="Số điện thoại" error={errors.phone}>
                  <input className={INPUT} value={form.phone} onChange={(e) => set('phone')(e.target.value)} aria-invalid={!!errors.phone} inputMode="tel" autoComplete="tel" />
                </Field>
                <Field label="Email" error={errors.email} className="sm:col-span-2">
                  <input className={INPUT} type="email" value={form.email} onChange={(e) => set('email')(e.target.value)} aria-invalid={!!errors.email} autoComplete="email" />
                </Field>
                <Field label="Tỉnh / Thành phố" error={errors.province}>
                  <select className={INPUT} value={form.province} onChange={(e) => set('province')(e.target.value)} aria-invalid={!!errors.province}>
                    <option value="">Chọn tỉnh / thành phố</option>
                    {PROVINCES.map((p) => (
                      <option key={p}>{p}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Quận / Huyện" error={errors.district}>
                  <input className={INPUT} value={form.district} onChange={(e) => set('district')(e.target.value)} aria-invalid={!!errors.district} />
                </Field>
                <Field label="Phường / Xã" error={errors.ward}>
                  <input className={INPUT} value={form.ward} onChange={(e) => set('ward')(e.target.value)} aria-invalid={!!errors.ward} />
                </Field>
                <Field label="Số nhà, tên đường" error={errors.street}>
                  <input className={INPUT} value={form.street} onChange={(e) => set('street')(e.target.value)} aria-invalid={!!errors.street} autoComplete="street-address" />
                </Field>
                <Field label="Ghi chú (không bắt buộc)" className="sm:col-span-2">
                  <textarea className={cn(INPUT, 'h-24 resize-none py-3')} value={form.note} onChange={(e) => set('note')(e.target.value)} />
                </Field>
              </div>
            </section>

            <section className={CARD}>
              <h2 className="mb-4 text-lg font-bold">Phương thức vận chuyển</h2>
              <div className="flex flex-col gap-3">
                {(Object.keys(SHIPPING) as ShippingKey[]).map((key) => {
                  const fee = key === 'standard' && subtotal >= FREE_SHIPPING_FROM ? 0 : SHIPPING[key].fee
                  return (
                    <ChoiceCard
                      key={key}
                      name="shipping"
                      checked={shipping === key}
                      onChange={() => setShipping(key)}
                      title={SHIPPING[key].label}
                      description={SHIPPING[key].note}
                      aside={fee === 0 ? 'Miễn phí' : format(fee)}
                    />
                  )
                })}
              </div>
            </section>

            <section className={CARD}>
              <h2 className="mb-4 text-lg font-bold">Phương thức thanh toán</h2>
              <div className="flex flex-col gap-3">
                {PAYMENTS.map((p) => (
                  <ChoiceCard key={p.key} name="payment" checked={payment === p.key} onChange={() => setPayment(p.key)} title={p.title} description={p.description} />
                ))}
              </div>
            </section>
          </div>

          <aside className={cn(CARD, 'lg:sticky lg:top-24')}>
            <h2 className="text-lg font-bold">Đơn hàng ({lines.reduce((n, i) => n + i.quantity, 0)} sản phẩm)</h2>
            <ul className="mt-4 flex max-h-[320px] flex-col gap-4 overflow-y-auto pr-1">
              {lines.map((line) => (
                <li key={line.key} className="flex gap-3">
                  <span className="relative size-16 shrink-0">
                    <ProductImage url={line.image} width={100} className="size-full rounded-lg bg-[#f5f5f5] object-cover" />
                    <span className="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full bg-[#434343] text-[10px] font-semibold text-white">
                      {line.quantity}
                    </span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 text-xs font-semibold">{line.name}</span>
                    <span className="mt-1 block text-xs text-[#707070]">{[line.color, line.size].filter(Boolean).join(' / ')}</span>
                  </span>
                  <span className="shrink-0 text-sm font-semibold">{format(line.price * line.quantity)}</span>
                </li>
              ))}
            </ul>

            <div className="mt-5 flex gap-2">
              <input
                className={cn(INPUT, 'h-10')}
                value={voucherInput}
                onChange={(e) => setVoucherInput(e.target.value)}
                placeholder="Mã giảm giá (VD: FASHION50)"
                aria-label="Mã giảm giá"
              />
              <button type="button" onClick={applyVoucher} className={cn(BUTTON_OUTLINE, 'h-10 shrink-0 px-4')}>
                Áp dụng
              </button>
            </div>
            {voucher && (
              <p className="mt-2 flex items-center justify-between text-xs text-[#1f8a3b]">
                {voucher}: {VOUCHERS[voucher].label}
                <button type="button" onClick={() => setVoucher(undefined)} className="text-[#707070] underline">
                  Bỏ mã
                </button>
              </p>
            )}

            <dl className="mt-5 flex flex-col gap-2 border-t-[0.8px] border-[#e7e7e7] pt-4 text-sm">
              <SummaryRow label="Tạm tính" value={format(subtotal)} />
              <SummaryRow label="Phí vận chuyển" value={shippingFee === 0 ? 'Miễn phí' : format(shippingFee)} />
              {discount > 0 && <SummaryRow label="Giảm giá" value={`−${format(discount)}`} />}
              <div className="mt-2 flex items-baseline justify-between border-t-[0.8px] border-[#e7e7e7] pt-3">
                <dt className="font-semibold">Tổng cộng</dt>
                <dd className="text-xl font-bold">{format(total)}</dd>
              </div>
            </dl>

            <button type="submit" className={cn(BUTTON_SOLID, 'mt-5 h-12 w-full text-base')}>
              Đặt hàng
            </button>
            <p className="mt-3 text-center text-xs text-[#707070]">
              Bằng việc đặt hàng, bạn đồng ý với{' '}
              <Link to="/policies/ban-hang" className="underline">
                chính sách bán hàng
              </Link>
              .
            </p>
          </aside>
        </div>
      </form>
    </main>
  )
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <dt className="text-[#707070]">{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}
