import type { BlogPost } from '@/shared/types/product'
import { unsplash } from '@/shared/utils/image'

export const BLOG_POSTS: BlogPost[] = [
  {
    id: 'b1',
    slug: 'bi-quyet-phoi-do-cong-so-mua-thu-dong',
    title: 'Bí quyết phối đồ công sở thanh lịch cho mùa thu đông',
    excerpt:
      'Chỉ với vài item cơ bản như blazer, chân váy midi và áo len mỏng, nàng đã có thể biến hoá nhiều set đồ đi làm vừa ấm áp vừa thời thượng. Cùng tham khảo những gợi ý phối đồ dễ áp dụng nhất cho cả tuần.',
    image: unsplash('1490481651871-ab68de25d43d'),
    date: '02/12/2026',
    likes: 0,
  },
  {
    id: 'b2',
    slug: '5-item-co-ban-trong-tu-do',
    title: '5 item cơ bản nàng nào cũng nên có trong tủ đồ',
    excerpt:
      'Áo sơ mi trắng, quần jeans ống suông, đầm đen basic… là những món đồ cứu cánh cho mọi hoàn cảnh. Bài viết tổng hợp cách chọn chất liệu và phom dáng phù hợp với từng vóc dáng để mặc bền, đẹp lâu.',
    image: unsplash('1556905055-8f358a7a47b2'),
    date: '25/11/2026',
    likes: 0,
  },
  {
    id: 'b3',
    slug: 'chon-dam-du-tiec-theo-dang-nguoi',
    title: 'Cách chọn đầm dự tiệc phù hợp với từng dáng người',
    excerpt:
      'Mùa tiệc cuối năm đã đến! Từ dáng quả lê, quả táo đến đồng hồ cát, mỗi vóc dáng đều có kiểu đầm tôn lên ưu điểm riêng. Lưu ngay những mẹo chọn đầm để luôn tự tin toả sáng trong mọi bữa tiệc.',
    image: unsplash('1441984904996-e0b6ba687e04'),
    date: '18/11/2026',
    likes: 0,
  },
]
