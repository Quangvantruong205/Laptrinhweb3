import type { Address } from '@/features/auth/AuthContext'
import { readJSON, writeJSON } from '@/shared/utils/storage'

export interface OrderLine {
  slug: string
  name: string
  image: string
  color?: string
  size?: string
  price: number
  quantity: number
}

export type PaymentMethod = 'cod' | 'bank-transfer' | 'mock-gateway'

export interface Order {
  code: string
  createdAt: string
  status: 'PENDING_CONFIRMATION'
  paymentMethod: PaymentMethod
  shippingLabel: string
  shippingFee: number
  discount: number
  subtotal: number
  total: number
  address: Address
  email: string
  note?: string
  lines: OrderLine[]
}

const STORAGE_KEY = 'fs-orders'

export const listOrders = (): Order[] => readJSON<Order[]>(STORAGE_KEY, [])

export const findOrder = (code: string) => listOrders().find((o) => o.code === code)

export function saveOrder(order: Order) {
  writeJSON(STORAGE_KEY, [order, ...listOrders()])
}

export const newOrderCode = () => `FS${Date.now().toString(36).toUpperCase()}`

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  cod: 'Thanh toán khi nhận hàng (COD)',
  'bank-transfer': 'Chuyển khoản ngân hàng',
  'mock-gateway': 'Cổng thanh toán (giả lập)',
}
