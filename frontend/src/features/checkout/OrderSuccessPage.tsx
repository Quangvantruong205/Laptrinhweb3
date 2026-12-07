import { Link, useParams } from 'react-router'
import { findOrder, PAYMENT_LABELS } from '@/features/orders/ordersStore'
import { NotFoundPage } from '@/features/static-pages/NotFoundPage'
import { CheckIcon } from '@/shared/components/icons'
import { BUTTON_OUTLINE, BUTTON_SOLID, CARD } from '@/shared/components/ui/styles'
import { useCurrency } from '@/shared/context/CurrencyContext'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import { cn } from '@/shared/utils/cn'

export function OrderSuccessPage() {
  const { code = '' } = useParams()
  const order = findOrder(code)
  const { format } = useCurrency()
  useDocumentTitle('Đặt hàng thành công')

  if (!order) return <NotFoundPage />

  const { address } = order

  return (
    <main className="flex-1 bg-page px-4 py-10">
      <div className={cn(CARD, 'mx-auto max-w-2xl text-center md:p-10')}>
        <span className="mx-auto grid size-16 place-items-center rounded-full bg-[#e8f6ec] text-[#1f8a3b]">
          <CheckIcon className="size-8" />
        </span>
        <h1 className="mt-5 text-2xl font-bold">Đặt hàng thành công!</h1>
        <p className="mt-2 text-sm text-[#434343]">
          Cảm ơn bạn đã mua sắm. Mã đơn hàng của bạn là <strong>{order.code}</strong>. Chúng tôi sẽ liên hệ để xác nhận trong thời gian sớm nhất.
        </p>

        <dl className="mt-8 grid gap-3 rounded-2xl bg-[#f6f6f6] p-5 text-left text-sm sm:grid-cols-2">
          <Info label="Người nhận" value={`${address.fullName} · ${address.phone}`} />
          <Info label="Thanh toán" value={PAYMENT_LABELS[order.paymentMethod]} />
          <Info label="Địa chỉ" value={[address.street, address.ward, address.district, address.province].join(', ')} wide />
          <Info label="Vận chuyển" value={order.shippingLabel} />
          <Info label="Tổng tiền" value={format(order.total)} />
        </dl>

        {order.paymentMethod === 'bank-transfer' && (
          <p className="mt-4 rounded-2xl border-[0.8px] border-dashed border-[#bdbdbd] p-4 text-left text-xs leading-5 text-[#434343]">
            Chuyển khoản tới <b>Ngân hàng Demo</b> · STK <b>0000 1111 2222</b> · Chủ tài khoản <b>FASHION SHOP DEMO</b>, nội dung <b>{order.code}</b>.
            Đây là thông tin giả lập phục vụ demo.
          </p>
        )}

        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link to="/account?tab=orders" className={cn(BUTTON_OUTLINE, 'h-11 px-6')}>
            Xem đơn hàng
          </Link>
          <Link to="/products" className={cn(BUTTON_SOLID, 'h-11 px-6')}>
            Tiếp tục mua sắm
          </Link>
        </div>
      </div>
    </main>
  )
}

function Info({ label, value, wide = false }: { label: string; value: string; wide?: boolean }) {
  return (
    <div className={wide ? 'sm:col-span-2' : undefined}>
      <dt className="text-xs text-[#707070]">{label}</dt>
      <dd className="mt-0.5 font-medium">{value}</dd>
    </div>
  )
}
