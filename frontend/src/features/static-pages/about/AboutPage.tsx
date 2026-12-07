import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { useCategories } from '@/features/catalog/api/queries'
import { ArrowRightIcon, BoltIcon, CheckCircleIcon, HeartIcon, StoreIcon } from '@/shared/components/icons'
import { BUTTON_OUTLINE, BUTTON_SOLID } from '@/shared/components/ui/styles'
import { BRANCHES, SITE } from '@/shared/config/site'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import { cn } from '@/shared/utils/cn'
import { sizedImage, unsplash } from '@/shared/utils/image'
import { SectionHeading, StaticPage } from '../components/StaticPage'

const HERO_IMAGE = unsplash('1441984904996-e0b6ba687e04')
const STORY_IMAGE = unsplash('1490481651871-ab68de25d43d')
const OMNI_IMAGE = unsplash('1483985988355-763728e1935b')

const stats = (categoryCount?: number) => [
  { value: String(BRANCHES.length), label: 'chi nhánh trên toàn quốc' },
  { value: categoryCount === undefined ? '…' : String(categoryCount), label: 'nhóm sản phẩm thời trang nữ' },
  { value: '2', label: 'khung giờ Flash Sale mỗi ngày' },
  { value: '7', label: 'ngày đổi hàng linh hoạt' },
]

const VALUES: { icon: ReactNode; title: string; text: string }[] = [
  {
    icon: <HeartIcon className="size-6" />,
    title: 'Thiết kế dễ ứng dụng',
    text: 'Phom dáng tối giản, dễ phối, mặc đẹp từ công sở, dạo phố đến những buổi hẹn cuối tuần.',
  },
  {
    icon: <CheckCircleIcon checked className="size-6" />,
    title: 'Chất liệu chọn lọc',
    text: 'Ưu tiên vải thoáng mát, bền màu và được kiểm tra kỹ trước khi đến tay khách hàng.',
  },
  {
    icon: <BoltIcon className="size-6" />,
    title: 'Giá hợp lý',
    text: 'Ưu đãi thành viên, mã giảm giá và Flash Sale mỗi ngày để bạn làm mới tủ đồ thường xuyên.',
  },
  {
    icon: <StoreIcon className="size-6" />,
    title: 'Phục vụ tận tâm',
    text: 'Đội ngũ tư vấn hỗ trợ chọn size, đổi hàng nhanh chóng tại cửa hàng lẫn trên website.',
  },
]

export function AboutPage() {
  useDocumentTitle('Giới thiệu')
  const { data: categories } = useCategories()

  return (
    <StaticPage crumbs={[{ label: 'About us' }]} title={`Về ${SITE.brandName}`}>
      <section className="relative overflow-hidden rounded-2xl bg-[#e9e9e9]">
        <img src={sizedImage(HERO_IMAGE, 1600, 640)} alt="" className="aspect-[4/3] w-full object-cover md:aspect-[2.5/1]" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/35 to-transparent" />
        <div className="absolute inset-0 flex flex-col justify-end p-6 text-white md:justify-center md:p-14">
          <p className="text-xs font-semibold tracking-[0.3em] uppercase">About us</p>
          <h2 className="mt-3 max-w-[520px] text-2xl leading-9 font-bold md:text-[44px] md:leading-[54px]">
            Thời trang nữ trẻ trung, dễ mặc cho mọi ngày
          </h2>
          <p className="mt-3 max-w-[460px] text-sm leading-6 text-white/85 md:text-base">
            Mỗi thiết kế được tạo ra để bạn tự tin là chính mình – dù là ngày đi làm bận rộn hay chuyến đi chơi cuối tuần.
          </p>
        </div>
      </section>

      <ul className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-6">
        {stats(categories?.length).map((stat) => (
          <li key={stat.label} className="rounded-2xl bg-white p-5 text-center md:p-6">
            <p className="text-[32px] leading-10 font-bold md:text-[40px] md:leading-[48px]">{stat.value}</p>
            <p className="mt-1 text-sm text-[#707070]">{stat.label}</p>
          </li>
        ))}
      </ul>

      <section className="mt-12 grid items-center gap-8 md:grid-cols-2 md:gap-12">
        <div>
          <SectionHeading title="Câu chuyện của chúng tôi" />
          <div className="flex flex-col gap-4 text-[15px] leading-7 text-[#333]">
            <p>
              {SITE.brandName} bắt đầu từ một mong muốn giản dị: giúp cô gái hiện đại có những bộ trang phục vừa bắt kịp xu hướng,
              vừa thoải mái để mặc suốt cả ngày. Mỗi mẫu thiết kế đều trả lời câu hỏi – mặc nó đi làm, đi chơi hay hẹn hò có
              tự tin không?
            </p>
            <p>
              Chúng tôi chú trọng phom dáng phù hợp vóc người Việt, chất liệu thoáng mát hợp khí hậu nhiệt đới và mức giá dễ chịu.
              Bộ sưu tập mới được cập nhật đều đặn để tủ đồ của bạn luôn có điều bất ngờ.
            </p>
          </div>
        </div>
        <img src={sizedImage(STORY_IMAGE, 900, 700)} alt="" loading="lazy" className="aspect-[9/7] w-full rounded-2xl object-cover" />
      </section>

      <section className="mt-12">
        <SectionHeading title="Giá trị cốt lõi" description="Những điều chúng tôi theo đuổi trong từng sản phẩm và dịch vụ" />
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {VALUES.map((value) => (
            <li key={value.title} className="rounded-2xl bg-white p-6">
              <span className="grid size-12 place-items-center rounded-full bg-[#f6f6f6] text-[#434343]">{value.icon}</span>
              <h3 className="mt-4 text-base font-bold">{value.title}</h3>
              <p className="mt-2 text-sm leading-6 text-[#5c5c5c]">{value.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-12 grid overflow-hidden rounded-2xl bg-white md:grid-cols-2">
        <img src={sizedImage(OMNI_IMAGE, 900, 640)} alt="" loading="lazy" className="aspect-[4/3] size-full object-cover md:aspect-auto" />
        <div className="flex flex-col justify-center p-6 md:p-12">
          <h2 className="text-xl leading-8 font-bold md:text-[28px] md:leading-9">Mua sắm liền mạch, online lẫn tại cửa hàng</h2>
          <p className="mt-3 text-[15px] leading-7 text-[#333]">
            Đặt hàng trên website và nhận tận nơi, hoặc ghé {BRANCHES.length} cửa hàng để thử đồ trực tiếp. Đơn hàng, ưu đãi thành viên
            và chính sách đổi hàng được áp dụng thống nhất trên mọi kênh.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/products" className={cn(BUTTON_SOLID, 'h-11 px-6')}>
              Mua sắm ngay
            </Link>
            <Link to="/branches" className={cn(BUTTON_OUTLINE, 'h-11 px-6')}>
              Tìm cửa hàng
              <ArrowRightIcon className="size-5" />
            </Link>
          </div>
        </div>
      </section>
    </StaticPage>
  )
}
