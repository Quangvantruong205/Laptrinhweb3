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

// 'reference' chỉ để đối chiếu nội bộ; trước khi công khai hoặc triển khai chuyển về 'demo' và nạp infrastructure/seed/sql/product_db.demo.sql.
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
  // useNavItems thêm bộ sưu tập và danh mục từ API vào sau mục "Tất cả"
  { key: 'collections', label: 'Collections', children: [{ label: 'Tất cả', href: '/collections' }] },
  { key: 'products', label: 'Sản phẩm', children: [{ label: 'Tất cả', href: '/products' }] },
  { key: 'sale', label: 'Sale', href: '/sale', tone: 'sale' },
  { key: 'about', label: 'Giới thiệu', children: ABOUT_LINKS },
]

export interface Branch {
  id: string
  name: string
  area: string
  address: string
  phone: string
  hours: string
}

const branch = (id: string, name: string, area: string, ward: string, phone: string, houseNumber: number): Branch => ({
  id,
  name,
  area,
  address: `Số ${houseNumber} Đường Mẫu, ${ward}, ${area}`,
  phone,
  hours: '09:00 - 22:00',
})

export const BRANCHES: Branch[] = [
  branch('q1', 'Chi nhánh Quận 1', 'TP. Hồ Chí Minh', 'Phường Bến Nghé, Quận 1', '0123 456 701', 12),
  branch('q3', 'Chi nhánh Quận 3', 'TP. Hồ Chí Minh', 'Phường Võ Thị Sáu, Quận 3', '0123 456 702', 45),
  branch('thu-duc', 'Chi nhánh Thủ Đức', 'TP. Hồ Chí Minh', 'Phường Linh Trung, TP. Thủ Đức', '0123 456 703', 88),
  branch('go-vap', 'Chi nhánh Gò Vấp', 'TP. Hồ Chí Minh', 'Phường 10, Quận Gò Vấp', '0123 456 704', 27),
  branch('cau-giay', 'Chi nhánh Cầu Giấy', 'Hà Nội', 'Phường Dịch Vọng, Quận Cầu Giấy', '0123 456 705', 106),
  branch('hoan-kiem', 'Chi nhánh Hoàn Kiếm', 'Hà Nội', 'Phường Hàng Bài, Quận Hoàn Kiếm', '0123 456 706', 9),
  branch('hai-chau', 'Chi nhánh Hải Châu', 'Đà Nẵng', 'Phường Thạch Thang, Quận Hải Châu', '0123 456 707', 63),
  branch('ninh-kieu', 'Chi nhánh Ninh Kiều', 'Cần Thơ', 'Phường Tân An, Quận Ninh Kiều', '0123 456 708', 31),
]

export const BRANCH_LINKS: FooterLink[] = BRANCHES.map((b) => ({ label: `${b.name} – ${b.area}`, href: `/branches#${b.id}` }))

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
