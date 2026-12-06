export interface NavLink {
  label: string
  href?: string
  children?: NavLink[]
}

export interface NavItem {
  key: string
  label: string
  href?: string
  tone?: 'sale'
  children?: NavLink[]
}

export interface FooterLink {
  label: string
  href: string
}

// 'reference' chỉ để đối chiếu nội bộ; chuyển về 'demo' trước khi công khai hoặc triển khai (docs/business/ARCHITECTURE.md).
export type ImageSource = 'reference' | 'demo'
export const IMAGE_SOURCE = 'reference' as ImageSource
export const USE_REFERENCE_IMAGES = IMAGE_SOURCE === 'reference'

const IMAGE_CREDIT = USE_REFERENCE_IMAGES
  ? 'Ảnh và dữ liệu sản phẩm: theciu.vn – chỉ dùng để đối chiếu giao diện.'
  : 'Ảnh minh hoạ: Unsplash · Dữ liệu sản phẩm là dữ liệu demo.'

export const SITE = {
  brandName: 'FASHION SHOP',
  demoNotice: `Bản mô phỏng giao diện phục vụ học tập – Chuyên đề Lập trình Web 2 · Nhóm 8. ${IMAGE_CREDIT}`,
  imageCredit: IMAGE_CREDIT,
  contact: {
    address: '123 Đường Mẫu, Phường Demo, TP. Hồ Chí Minh',
    email: 'hotro@fashionshop.example',
    customerCare: '0123 456 789',
    sales: '0123 456 790',
  },
} as const

export const toTel = (phone: string) => `tel:${phone.replace(/\s+/g, '')}`

export const COLLECTION_LINKS: NavLink[] = [
  { label: 'Tất cả', href: '/collections' },
  { label: 'Thu Đông 2026', href: '/collections/thu-dong-2026' },
  { label: 'Xuân Hè 2026', href: '/collections/xuan-he-2026' },
  { label: 'Weekend Vibes', href: '/collections/weekend-vibes' },
  { label: 'Office Chic', href: '/collections/office-chic' },
  { label: 'Holiday Party', href: '/collections/holiday-party' },
  { label: 'Basic Daily', href: '/collections/basic-daily' },
]

export const CATEGORY_LINKS: NavLink[] = [
  { label: 'Tất cả', href: '/products' },
  { label: 'ÁO', href: '/products?category=ao' },
  { label: 'ÁO KHOÁC', href: '/products?category=ao-khoac' },
  { label: 'BỘ', href: '/products?category=bo' },
  { label: 'CHÂN VÁY', href: '/products?category=chan-vay' },
  { label: 'ĐẦM', href: '/products?category=dam' },
  { label: 'PHỤ KIỆN', href: '/products?category=phu-kien' },
  { label: 'QUẦN', href: '/products?category=quan' },
  { label: 'YẾM', href: '/products?category=yem' },
]

export const POLICY_LINKS: FooterLink[] = [
  { label: 'Chính sách bán hàng', href: '/policies/ban-hang' },
  { label: 'Chính sách bảo mật', href: '/policies/bao-mat' },
  { label: 'Chính sách Membership', href: '/policies/membership' },
  { label: 'Chính sách quốc tế', href: '/policies/quoc-te' },
  { label: 'Chính sách hoàn tiền', href: '/policies/hoan-tien' },
  { label: 'Chính sách vận chuyển và giao nhận', href: '/policies/van-chuyen' },
  { label: 'Phương thức thanh toán', href: '/policies/thanh-toan' },
]

export const ABOUT_LINKS: NavLink[] = [
  { label: 'About us', href: '/about-us' },
  { label: 'Chính sách & Điều khoản', children: POLICY_LINKS },
  { label: 'Membership', href: '/membership' },
  { label: 'Chi nhánh', href: '/branches' },
  { label: 'Tuyển dụng', href: '/careers' },
  { label: 'FAQ', href: '/faq' },
]

export const NAV_ITEMS: NavItem[] = [
  { key: 'home', label: 'Trang chủ', href: '/' },
  { key: 'collections', label: 'Collections', children: COLLECTION_LINKS },
  { key: 'products', label: 'Sản phẩm', children: CATEGORY_LINKS },
  { key: 'sale', label: 'Sale', href: '/sale', tone: 'sale' },
  { key: 'about', label: 'Giới thiệu', children: ABOUT_LINKS },
]

export const BRANCH_LINKS: FooterLink[] = [
  { label: 'Chi nhánh Quận 1 – TP. Hồ Chí Minh', href: '/branches#q1' },
  { label: 'Chi nhánh Quận 3 – TP. Hồ Chí Minh', href: '/branches#q3' },
  { label: 'Chi nhánh Thủ Đức – TP. Hồ Chí Minh', href: '/branches#thu-duc' },
  { label: 'Chi nhánh Gò Vấp – TP. Hồ Chí Minh', href: '/branches#go-vap' },
  { label: 'Chi nhánh Cầu Giấy – Hà Nội', href: '/branches#cau-giay' },
  { label: 'Chi nhánh Hoàn Kiếm – Hà Nội', href: '/branches#hoan-kiem' },
  { label: 'Chi nhánh Hải Châu – Đà Nẵng', href: '/branches#hai-chau' },
  { label: 'Chi nhánh Ninh Kiều – Cần Thơ', href: '/branches#ninh-kieu' },
]

export const FOOTER_COLUMNS: { title: string; links: FooterLink[] }[] = [
  {
    title: `Về ${SITE.brandName}`,
    links: [
      { label: 'Giới thiệu', href: '/about-us' },
      { label: 'Tuyển dụng & việc làm', href: '/careers' },
      { label: 'Blog', href: '/blog' },
      { label: 'FAQ', href: '/faq' },
    ],
  },
  { title: 'Chính sách khách hàng', links: POLICY_LINKS },
  { title: 'Hệ thống chi nhánh', links: BRANCH_LINKS },
]

export const SOCIAL_LINKS = [
  { key: 'facebook', label: 'Facebook', href: '#' },
  { key: 'instagram', label: 'Instagram', href: '#' },
  { key: 'tiktok', label: 'TikTok', href: '#' },
  { key: 'shop', label: 'Gian hàng online', href: '#' },
] as const

export const REFERENCE_PAYMENT_ICONS = [
  { label: 'Thẻ ATM nội địa', src: 'https://theciu.vn/assets/images/payments/atm.svg' },
  { label: 'Thẻ Mastercard', src: 'https://theciu.vn/assets/images/payments/mastercard.svg' },
  { label: 'Thẻ Visa', src: 'https://theciu.vn/assets/images/payments/visa.svg' },
] as const
