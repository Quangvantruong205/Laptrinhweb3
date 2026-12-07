import { formatVND } from '@/shared/utils/format'

export interface MembershipTier {
  key: string
  name: string
  threshold: number
  discount: number
  birthdayVoucher: number
  freeShipping: string
  earlyAccess?: string
  gift: boolean
  card: string
  dark?: boolean
}

export const TIERS: MembershipTier[] = [
  { key: 'member', name: 'Member', threshold: 0, discount: 0, birthdayVoucher: 50000, freeShipping: 'Đơn từ 500K', gift: false, card: 'from-[#f4f4f4] to-[#d6d6d6]' },
  { key: 'silver', name: 'Silver', threshold: 2_000_000, discount: 3, birthdayVoucher: 100000, freeShipping: 'Đơn từ 300K', gift: false, card: 'from-[#eef1f4] to-[#a7b1ba]' },
  {
    key: 'gold',
    name: 'Gold',
    threshold: 5_000_000,
    discount: 5,
    birthdayVoucher: 200000,
    freeShipping: 'Mọi đơn hàng',
    earlyAccess: 'Trước 15 phút',
    gift: true,
    card: 'from-[#f8e7c0] to-[#c69a48]',
  },
  {
    key: 'diamond',
    name: 'Diamond',
    threshold: 10_000_000,
    discount: 8,
    birthdayVoucher: 300000,
    freeShipping: 'Mọi đơn hàng',
    earlyAccess: 'Trước 30 phút',
    gift: true,
    card: 'from-[#4a4a58] to-[#141414]',
    dark: true,
  },
]

export const thresholdLabel = (tier: MembershipTier) => (tier.threshold === 0 ? 'Khi đăng ký tài khoản' : `Từ ${formatVND(tier.threshold)}`)

export const TIER_BENEFITS: { label: string; value: (tier: MembershipTier) => string }[] = [
  { label: 'Chi tiêu tích luỹ 12 tháng', value: thresholdLabel },
  { label: 'Giảm giá mỗi đơn hàng', value: (t) => (t.discount ? `${t.discount}%` : '—') },
  { label: 'Voucher sinh nhật', value: (t) => formatVND(t.birthdayVoucher) },
  { label: 'Miễn phí vận chuyển', value: (t) => t.freeShipping },
  { label: 'Mua sớm Flash Sale', value: (t) => t.earlyAccess ?? '—' },
  { label: 'Quà tặng dịp đặc biệt', value: (t) => (t.gift ? 'Có' : '—') },
]
