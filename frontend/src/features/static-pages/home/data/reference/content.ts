import type { BlogPost } from '@/shared/types/product'

export interface ReferenceBanner {
  id: string
  label: string
  desktop: string
  mobile: string
  href?: string
}

const banner = (id: string, label: string, desktop: string, mobile: string, href?: string): ReferenceBanner => ({
  id,
  label,
  desktop,
  mobile,
  href,
})

export const BANNERS = {
  hero: [
    banner('hero-bloom-me', 'Bộ sưu tập Bloom Me', 'Hk3LDFJPMOJY4UCNL1wa60O4q2jbvqsE3O0JhcOT.jpg', 'Hk3LDFJPMOJY4UCNL1wa60O4q2jbvqsE3O0JhcOT.jpg', '/collections/bloom-me'),
    banner('hero-voucher', 'Voucher 50K khi đăng kí thành viên', 'jI7hD6yTs2KY4XBUg3loG9ZuomwSaF3jZ3YjnQkB.jpg', 'sjvwRkZQDsmop023fThrSOtNSoSxLrZAKsiF49Xh.jpg'),
    banner('hero-freeship', 'Hỗ trợ freeship 1 chiều khi đổi hàng', '4O824LKARQh9xZnlVhova6iYuE9D4pfydbkf7J4e.jpg', '1fJDGdwphKjd5SKj6U01jLlmVevuOkIKS34rWlTC.jpg'),
  ],
  collection: [
    banner('collection-bloom-me', 'Bộ sưu tập Bloom Me', 'ErHb20dSq9he4d1XyIaRpbvKkU0odK872HVmI9py.jpg', 'bIhD9HtDITUAfeH0gNbcQ66do5WGpFbNnzNcXR6n.jpg', '/collections/bloom-me'),
  ],
  membership: banner('online-exclusive', 'Sản phẩm độc quyền online', 'Qte7NVpzhiwEUxoDqNFJFJwxrDU86rTmYGw0Jl2i.jpg', 'lFD4360kDU9ZbsyXIiMORLJdtkAv1f4RNv4gzObP.png', '/collections/doc-quyen-online'),
  bestSeller: [
    banner('best-seller', 'Sản phẩm bán chạy nhất', 'TizqKUBPKzP8rnOAfiTHpnJKElxQbw8NGVHKjPOP.jpg', 'NTrMFyTxaEKeiBdQfHQbIU2T3tYncVqh7Uj4owFF.jpg', '/products?sort=best-seller'),
  ],
  category: [
    banner('category-dam', 'Danh mục đầm nữ', 'KPDbSUKOscbwzIsGR7dJaSpZ0gvBkQWLjDgelK7Q.jpg', 'MpFrxu9Skb0K6FHtuVCFxRU8yymosMRGibceJOXD.jpg', '/products?category=dam'),
  ],
  popup: banner('popup-bloom-me', 'Bộ sưu tập Bloom Me', '8iyoPPaIzR4shCOysjhVb4TVg9tUQHx6F0zllevv.png', '8iyoPPaIzR4shCOysjhVb4TVg9tUQHx6F0zllevv.png', '/collections/bloom-me'),
}

export const BLOG_POSTS: BlogPost[] = [
  {
    id: 'voucher-100k-cua-hang-moi',
    slug: 'tang-voucher-100k-mung-cua-hang-moi',
    title: 'Tặng voucher 100K mừng hai cửa hàng mới',
    excerpt:
      'Nhận voucher 100.000đ cho hoá đơn từ 799.000đ khi ghé hai cửa hàng vừa khai trương. Xem địa chỉ và thời gian áp dụng trong bài viết.',
    image: 'https://blog2024.theciu.vn/wp-content/uploads/2026/12/Artboard-1-1400x788.png',
    date: '01/12/2026',
    likes: 0,
  },
  {
    id: 'black-friday',
    slug: 'black-friday-mua-san-deal-cuoi-nam',
    title: 'Black Friday: mùa săn deal lớn nhất năm đã đến',
    excerpt:
      'Tổng hợp các ưu đãi Black Friday: thời gian diễn ra, mức giảm giá và vài lưu ý nhỏ để săn được món đồ ưng ý với giá tốt nhất.',
    image: 'https://blog2024.theciu.vn/wp-content/uploads/2026/11/POP-UP.png',
    date: '10/11/2026',
    likes: 0,
  },
  {
    id: 'chon-shop-ao-vest-nu',
    slug: 'tieu-chi-chon-shop-ao-vest-nu-phong-cach-han-quoc',
    title: 'Tiêu chí chọn shop áo vest nữ phong cách Hàn Quốc',
    excerpt:
      'Áo vest nữ phong cách Hàn Quốc ngày càng được ưa chuộng. Bài viết gợi ý vài tiêu chí giúp bạn chọn nơi mua uy tín, đúng phom dáng và chất liệu.',
    image: 'https://blog2024.theciu.vn/wp-content/uploads/2025/04/Thiet-ke-chua-co-ten-30.png',
    date: '12/04/2025',
    likes: 0,
  },
]

export const SALE_EMPTY_IMAGE = 'https://theciu.vn/assets/images/empty-sale.png'
