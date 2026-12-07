import { HOME_CONTENT } from '@/features/static-pages/home/data'
import type { BlogPost } from '@/shared/types/product'
import { unsplash } from '@/shared/utils/image'

export const BLOG_TAGS = ['Bản tin', 'Blogs', 'BST mới', 'Phong cách'] as const
export type BlogTag = (typeof BLOG_TAGS)[number]

export interface BlogSectionContent {
  heading: string
  paragraphs: string[]
}

export interface BlogArticle extends BlogPost {
  tag: BlogTag
  sections: BlogSectionContent[]
}

const homeImage = (slug: string, fallback: string) =>
  HOME_CONTENT.blogPosts.find((post) => post.slug === slug)?.image ?? unsplash(fallback)

const article = (
  slug: string,
  title: string,
  tag: BlogTag,
  date: string,
  image: string,
  excerpt: string,
  sections: BlogSectionContent[],
): BlogArticle => ({ id: slug, slug, title, tag, date, image, excerpt, sections, likes: 0 })

const toTime = (date: string) => {
  const [day, month, year] = date.split('/').map(Number)
  return new Date(year, month - 1, day).getTime()
}

export const BLOG_POSTS: BlogArticle[] = [
  article(
    'tang-voucher-100k-mung-cua-hang-moi',
    'Tặng voucher 100K mừng hai cửa hàng mới',
    'Bản tin',
    '01/12/2026',
    homeImage('tang-voucher-100k-mung-cua-hang-moi', '1441984904996-e0b6ba687e04'),
    'Nhận voucher 100.000₫ cho hoá đơn từ 799.000₫ khi ghé hai cửa hàng vừa khai trương trong tháng này.',
    [
      {
        heading: 'Chương trình áp dụng thế nào?',
        paragraphs: [
          'Trong 14 ngày đầu khai trương, mỗi hoá đơn từ 799.000₫ tại hai cửa hàng mới được giảm trực tiếp 100.000₫. Ưu đãi áp dụng cho mọi sản phẩm nguyên giá và không giới hạn số lần mua.',
          'Mỗi khách hàng có thể kết hợp voucher với điểm thành viên tích luỹ để tiết kiệm nhiều hơn.',
        ],
      },
      {
        heading: 'Lưu ý khi sử dụng',
        paragraphs: [
          'Voucher không quy đổi thành tiền mặt và không áp dụng đồng thời với chương trình Flash Sale. Vui lòng xuất trình mã thành viên tại quầy để được hỗ trợ nhanh nhất.',
        ],
      },
    ],
  ),
  article(
    'black-friday-mua-san-deal-cuoi-nam',
    'Black Friday: mùa săn deal lớn nhất năm đã đến',
    'Bản tin',
    '10/11/2026',
    homeImage('black-friday-mua-san-deal-cuoi-nam', '1483985988355-763728e1935b'),
    'Tổng hợp thời gian diễn ra, mức giảm giá và vài mẹo nhỏ để săn được món đồ ưng ý trong dịp Black Friday.',
    [
      {
        heading: 'Lịch Flash Sale mỗi ngày',
        paragraphs: [
          'Hai khung giờ 12:00 – 14:00 và 20:00 – 22:00 mỗi ngày sẽ mở bán các mẫu bán chạy với giá giảm đến 30%. Số lượng có hạn và mỗi khách mua tối đa 2 sản phẩm cho một mẫu.',
        ],
      },
      {
        heading: 'Mẹo săn deal hiệu quả',
        paragraphs: [
          'Đăng nhập trước giờ mở bán, lưu sẵn địa chỉ giao hàng và thêm sản phẩm yêu thích vào giỏ để thanh toán nhanh hơn.',
          'Theo dõi trang Sale để nhận thông báo khi chương trình sắp bắt đầu.',
        ],
      },
    ],
  ),
  article(
    'tieu-chi-chon-shop-ao-vest-nu-phong-cach-han-quoc',
    'Tiêu chí chọn shop áo vest nữ phong cách Hàn Quốc',
    'Blogs',
    '12/04/2025',
    homeImage('tieu-chi-chon-shop-ao-vest-nu-phong-cach-han-quoc', '1485462537746-965f33f7f6a7'),
    'Áo vest nữ phong cách Hàn Quốc ngày càng được ưa chuộng. Vài tiêu chí giúp bạn chọn đúng phom dáng và chất liệu.',
    [
      {
        heading: 'Phom dáng là ưu tiên số một',
        paragraphs: [
          'Vest dáng suông hơi rộng giúp che khuyết điểm và dễ phối, trong khi dáng ôm nhẹ phù hợp môi trường công sở. Hãy thử vest với áo bên trong bạn hay mặc để chọn size chính xác.',
        ],
      },
      {
        heading: 'Chất liệu và màu sắc',
        paragraphs: [
          'Vải tweed, dạ mỏng hoặc linen pha mang lại vẻ thanh lịch. Các gam trung tính như be, xám, đen dễ phối nhất, còn pastel giúp tổng thể trẻ trung hơn.',
        ],
      },
    ],
  ),
  article(
    'bi-quyet-phoi-do-cong-so-mua-thu-dong',
    'Bí quyết phối đồ công sở thanh lịch cho mùa thu đông',
    'Phong cách',
    '02/12/2026',
    unsplash('1490481651871-ab68de25d43d'),
    'Blazer, chân váy midi và áo len mỏng là bộ ba giúp bạn có nhiều set đồ đi làm vừa ấm vừa thời thượng.',
    [
      {
        heading: 'Layer thông minh',
        paragraphs: [
          'Phối áo len mỏng bên trong blazer giúp giữ ấm mà không làm tổng thể nặng nề. Chọn hai tông màu cùng họ để set đồ trông liền mạch.',
        ],
      },
      {
        heading: 'Điểm nhấn từ phụ kiện',
        paragraphs: ['Một chiếc thắt lưng da nhỏ hoặc túi xách cấu trúc sẽ nâng tầm bộ trang phục đơn giản.'],
      },
    ],
  ),
  article(
    '5-item-co-ban-trong-tu-do',
    '5 item cơ bản nàng nào cũng nên có trong tủ đồ',
    'Phong cách',
    '25/11/2026',
    unsplash('1556905055-8f358a7a47b2'),
    'Áo sơ mi trắng, quần jeans ống suông, đầm đen basic… là những món đồ cứu cánh cho mọi hoàn cảnh.',
    [
      {
        heading: 'Danh sách gợi ý',
        paragraphs: [
          'Áo sơ mi trắng, quần jeans ống suông, đầm đen dáng suông, áo thun cotton trơn và một chiếc blazer trung tính. Năm món này có thể phối ra hàng chục set đồ khác nhau.',
        ],
      },
      {
        heading: 'Chọn chất liệu bền đẹp',
        paragraphs: ['Ưu tiên cotton, linen hoặc denim có độ dày vừa phải để mặc thoải mái và giữ phom lâu.'],
      },
    ],
  ),
  article(
    'chon-dam-du-tiec-theo-dang-nguoi',
    'Cách chọn đầm dự tiệc phù hợp với từng dáng người',
    'Blogs',
    '18/11/2026',
    unsplash('1441984904996-e0b6ba687e04'),
    'Từ dáng quả lê, quả táo đến đồng hồ cát, mỗi vóc dáng đều có kiểu đầm tôn lên ưu điểm riêng.',
    [
      {
        heading: 'Dáng quả lê và quả táo',
        paragraphs: [
          'Dáng quả lê hợp đầm chữ A, phần thân trên có chi tiết bèo hoặc cổ vuông. Dáng quả táo nên chọn đầm cạp cao, chất liệu rủ để tạo cảm giác thon gọn.',
        ],
      },
      {
        heading: 'Dáng đồng hồ cát',
        paragraphs: ['Đầm ôm nhẹ, có thắt eo sẽ tôn lên đường cong tự nhiên của cơ thể.'],
      },
    ],
  ),
  article(
    'ra-mat-bo-suu-tap-moi-cuoi-nam',
    'Ra mắt bộ sưu tập mới cho mùa lễ hội cuối năm',
    'BST mới',
    '28/11/2026',
    unsplash('1612336307429-8a898d10e223'),
    'Những thiết kế mang tinh thần lễ hội với chất liệu ánh nhũ, gam đỏ rượu vang và kem sữa.',
    [
      {
        heading: 'Cảm hứng thiết kế',
        paragraphs: [
          'Bộ sưu tập lấy cảm hứng từ những buổi tiệc ấm cúng cuối năm, kết hợp phom dáng hiện đại với chi tiết thắt nơ, xếp ly tinh tế.',
        ],
      },
    ],
  ),
  article(
    'bao-quan-quan-ao-mua-mua',
    'Mẹo bảo quản quần áo luôn thơm tho trong mùa mưa',
    'Blogs',
    '05/10/2026',
    unsplash('1529139574466-a303027c1d8b'),
    'Độ ẩm cao dễ khiến quần áo có mùi và ẩm mốc. Áp dụng ngay vài mẹo nhỏ dưới đây để tủ đồ luôn khô thoáng.',
    [
      {
        heading: 'Giặt và phơi đúng cách',
        paragraphs: [
          'Không để quần áo ướt trong lồng giặt quá lâu, phơi nơi thoáng gió và dùng máy sấy ở nhiệt độ thấp cho vải mỏng.',
          'Đặt gói hút ẩm hoặc than hoạt tính trong tủ để giảm độ ẩm.',
        ],
      },
    ],
  ),
].sort((a, b) => toTime(b.date) - toTime(a.date))

export const readingMinutes = (post: BlogArticle) => {
  const words = [post.excerpt, ...post.sections.flatMap((s) => [s.heading, ...s.paragraphs])].join(' ').split(/\s+/).length
  return Math.max(1, Math.round(words / 200))
}

export const findPost = (slug?: string) => BLOG_POSTS.find((p) => p.slug === slug)
