import { useState } from 'react'
import { Link } from 'react-router'
import { PhoneIcon, SearchIcon } from '@/shared/components/icons'
import { AccordionItem } from '@/shared/components/ui/Accordion'
import { INPUT } from '@/shared/components/ui/styles'
import { SITE, toTel } from '@/shared/config/site'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import { cn } from '@/shared/utils/cn'
import { normalizeText } from '@/shared/utils/text'
import { CHIP, chipState } from '../components/chip'
import { StaticPage } from '../components/StaticPage'

interface Faq {
  q: string
  a: string
  link?: { label: string; to: string }
}

const FAQ_GROUPS: { title: string; items: Faq[] }[] = [
  {
    title: 'Đặt hàng & thanh toán',
    items: [
      {
        q: 'Làm sao để đặt hàng trên website?',
        a: 'Chọn sản phẩm, màu và size rồi bấm “Thêm vào giỏ”. Tại giỏ hàng, chọn các sản phẩm muốn mua và bấm “Thanh toán”, điền thông tin nhận hàng, chọn hình thức giao hàng, phương thức thanh toán rồi xác nhận đặt hàng.',
      },
      {
        q: 'Tôi có cần tài khoản để đặt hàng không?',
        a: 'Không bắt buộc. Tuy nhiên khi đăng nhập, địa chỉ được điền sẵn, bạn theo dõi được đơn hàng và tích luỹ chi tiêu để nâng hạng thành viên.',
        link: { label: 'Đăng ký tài khoản', to: '/register' },
      },
      {
        q: 'Website hỗ trợ những phương thức thanh toán nào?',
        a: 'Thanh toán khi nhận hàng (COD), chuyển khoản ngân hàng và cổng thanh toán trực tuyến (bản demo chỉ giả lập, không trừ tiền thật).',
        link: { label: 'Phương thức thanh toán', to: '/policies/thanh-toan' },
      },
      {
        q: 'Một đơn hàng dùng được bao nhiêu mã giảm giá?',
        a: 'Mỗi đơn hàng áp dụng một mã giảm giá. Mã được kiểm tra điều kiện giá trị đơn tối thiểu ngay tại bước thanh toán.',
      },
    ],
  },
  {
    title: 'Vận chuyển',
    items: [
      {
        q: 'Phí vận chuyển là bao nhiêu?',
        a: 'Giao hàng tiêu chuẩn 30.000₫, miễn phí cho đơn từ 500.000₫. Giao hàng hoả tốc 50.000₫.',
        link: { label: 'Chính sách vận chuyển', to: '/policies/van-chuyen' },
      },
      {
        q: 'Bao lâu tôi nhận được hàng?',
        a: 'Giao tiêu chuẩn từ 2 – 4 ngày tuỳ khu vực. Giao hoả tốc nhận trong ngày với địa chỉ nội thành TP. Hồ Chí Minh và Hà Nội.',
      },
      {
        q: 'Có giao hàng ra nước ngoài không?',
        a: 'Có. Đơn quốc tế được báo phí và thời gian riêng theo từng quốc gia, vui lòng liên hệ bộ phận chăm sóc khách hàng để được hỗ trợ.',
        link: { label: 'Chính sách quốc tế', to: '/policies/quoc-te' },
      },
    ],
  },
  {
    title: 'Đổi trả & hoàn tiền',
    items: [
      {
        q: 'Tôi có thể đổi hàng trong bao lâu?',
        a: 'Trong vòng 7 ngày kể từ ngày nhận hàng (mua online) hoặc ngày mua (tại cửa hàng). Sản phẩm cần còn nguyên tem mác, chưa qua sử dụng hay giặt.',
        link: { label: 'Chính sách bán hàng', to: '/policies/ban-hang' },
      },
      {
        q: 'Sản phẩm giảm giá, Flash Sale có được đổi không?',
        a: 'Được đổi size một lần nếu còn hàng, không áp dụng hoàn tiền trừ trường hợp sản phẩm lỗi do nhà sản xuất.',
      },
      {
        q: 'Bao lâu tôi nhận được tiền hoàn?',
        a: 'Từ 3 – 7 ngày làm việc kể từ khi yêu cầu hoàn tiền được xác nhận, tuỳ phương thức thanh toán ban đầu.',
        link: { label: 'Chính sách hoàn tiền', to: '/policies/hoan-tien' },
      },
    ],
  },
  {
    title: 'Thành viên',
    items: [
      {
        q: 'Làm sao để trở thành thành viên?',
        a: 'Chỉ cần đăng ký tài khoản miễn phí trên website. Hạng thẻ sẽ tự động được nâng khi tổng chi tiêu trong 12 tháng đạt ngưỡng.',
        link: { label: 'Quyền lợi thành viên', to: '/membership' },
      },
      {
        q: 'Ưu đãi thành viên có dùng được tại cửa hàng không?',
        a: 'Có. Bạn chỉ cần cung cấp số điện thoại đã đăng ký khi thanh toán tại quầy.',
      },
    ],
  },
  {
    title: 'Flash Sale',
    items: [
      {
        q: 'Flash Sale diễn ra khi nào?',
        a: 'Mỗi ngày có hai khung giờ 12:00 – 14:00 và 20:00 – 22:00 với các mẫu bán chạy giảm giá đến 30%.',
        link: { label: 'Đến trang Sale', to: '/sale' },
      },
      {
        q: 'Vì sao tôi chỉ mua được tối đa 2 sản phẩm?',
        a: 'Số lượng Flash Sale có hạn nên mỗi khách được mua tối đa 2 sản phẩm cho một mẫu để nhiều người cùng có cơ hội.',
      },
      {
        q: 'Sản phẩm trong giỏ có được giữ suất Flash Sale không?',
        a: 'Không. Suất Flash Sale chỉ được tính khi bạn hoàn tất đặt hàng, vì vậy hãy thanh toán sớm khi chương trình đang diễn ra.',
      },
    ],
  },
  {
    title: 'Tài khoản',
    items: [
      {
        q: 'Tôi quên mật khẩu thì phải làm sao?',
        a: 'Tại trang Đăng nhập, chọn “Quên mật khẩu?” để nhận hướng dẫn đặt lại qua email (tính năng khả dụng khi hệ thống kết nối dịch vụ xác thực).',
        link: { label: 'Đăng nhập', to: '/login' },
      },
      {
        q: 'Làm sao cập nhật thông tin và địa chỉ giao hàng?',
        a: 'Vào Tài khoản, chọn “Thông tin tài khoản” để sửa thông tin cá nhân hoặc “Sổ địa chỉ” để lưu địa chỉ mặc định.',
        link: { label: 'Tài khoản của tôi', to: '/account' },
      },
    ],
  },
]

export function FaqPage() {
  const [group, setGroup] = useState<string>()
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState<string>()
  useDocumentTitle('FAQ')

  const keyword = normalizeText(query.trim())
  const groups = FAQ_GROUPS.filter((g) => !group || g.title === group)
    .map((g) => ({ ...g, items: keyword ? g.items.filter((item) => normalizeText(`${item.q} ${item.a}`).includes(keyword)) : g.items }))
    .filter((g) => g.items.length > 0)

  return (
    <StaticPage
      crumbs={[{ label: 'FAQ' }]}
      title="Câu hỏi thường gặp"
      description="Giải đáp nhanh những thắc mắc về đặt hàng, vận chuyển, đổi trả và quyền lợi thành viên."
      className="max-w-[960px]"
    >
      <label className="relative block">
        <span className="sr-only">Tìm câu hỏi</span>
        <SearchIcon className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-[#9e9e9e]" />
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Nhập từ khoá, ví dụ: đổi hàng, phí ship…" className={cn(INPUT, 'pl-11')} />
      </label>

      <ul aria-label="Chủ đề" className="no-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0">
        {[undefined, ...FAQ_GROUPS.map((g) => g.title)].map((value) => (
          <li key={value ?? 'all'}>
            <button type="button" aria-pressed={value === group} onClick={() => setGroup(value)} className={cn(CHIP, chipState(value === group))}>
              {value ?? 'Tất cả'}
            </button>
          </li>
        ))}
      </ul>

      <div className="mt-6 flex flex-col gap-4">
        {groups.map((g) => (
          <section key={g.title} className="rounded-2xl bg-white px-4 pt-4 md:px-6 md:pt-6">
            <h2 className="text-lg font-bold md:text-xl">{g.title}</h2>
            <div className="mt-2">
              {g.items.map((item) => (
                <AccordionItem key={item.q} title={item.q} open={open === item.q} onToggle={() => setOpen((q) => (q === item.q ? undefined : item.q))}>
                  <p>{item.a}</p>
                  {item.link && (
                    <Link to={item.link.to} className="mt-2 inline-block font-semibold underline">
                      {item.link.label}
                    </Link>
                  )}
                </AccordionItem>
              ))}
            </div>
          </section>
        ))}
        {groups.length === 0 && (
          <p className="rounded-2xl bg-white px-4 py-12 text-center text-sm text-[#707070]">Không tìm thấy câu hỏi phù hợp với “{query}”.</p>
        )}
      </div>

      <section className="mt-8 flex flex-col items-start justify-between gap-4 rounded-2xl bg-[#141414] p-6 text-white md:flex-row md:items-center md:p-8">
        <div>
          <h2 className="text-lg font-bold">Chưa tìm thấy câu trả lời?</h2>
          <p className="mt-1 text-sm text-white/75">Đội ngũ chăm sóc khách hàng luôn sẵn sàng hỗ trợ bạn từ 09:00 đến 22:00 mỗi ngày.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <a
            href={toTel(SITE.contact.customerCare)}
            className="inline-flex h-11 items-center gap-2 rounded-2xl bg-white px-5 text-sm font-semibold text-[#141414] transition-colors hover:bg-white/85"
          >
            <PhoneIcon className="size-4" />
            {SITE.contact.customerCare}
          </a>
          <a
            href={`mailto:${SITE.contact.email}`}
            className="inline-flex h-11 items-center rounded-2xl border-[0.8px] border-white/60 px-5 text-sm font-semibold transition-colors hover:bg-white/10"
          >
            Gửi email
          </a>
        </div>
      </section>
    </StaticPage>
  )
}
