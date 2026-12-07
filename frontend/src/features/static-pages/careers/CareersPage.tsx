import { useState, type FormEvent, type ReactNode } from 'react'
import { EMAIL_PATTERN } from '@/features/auth/AuthLayout'
import { BagIcon, BoltIcon, CheckCircleIcon, ClockIcon, MapPinIcon, StoreIcon } from '@/shared/components/icons'
import { AccordionItem } from '@/shared/components/ui/Accordion'
import { Field } from '@/shared/components/ui/Field'
import { Modal } from '@/shared/components/ui/Modal'
import { BUTTON_OUTLINE, BUTTON_SOLID, INPUT } from '@/shared/components/ui/styles'
import { SITE } from '@/shared/config/site'
import { useToast } from '@/shared/context/ToastContext'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import { cn } from '@/shared/utils/cn'
import { sizedImage, unsplash } from '@/shared/utils/image'
import { CHIP, chipState } from '../components/chip'
import { SectionHeading, StaticPage } from '../components/StaticPage'

interface Job {
  id: string
  title: string
  location: string
  type: 'Toàn thời gian' | 'Bán thời gian' | 'Thực tập'
  salary: string
  deadline: string
  duties: string[]
  requirements: string[]
}

const JOBS: Job[] = [
  {
    id: 'sales-hcm',
    title: 'Nhân viên bán hàng',
    location: 'TP. Hồ Chí Minh',
    type: 'Toàn thời gian',
    salary: '7 – 9 triệu + thưởng doanh số',
    deadline: '31/12/2026',
    duties: [
      'Tư vấn sản phẩm, hỗ trợ khách thử đồ và chọn size phù hợp',
      'Sắp xếp, trưng bày hàng hoá theo tiêu chuẩn cửa hàng',
      'Thanh toán, đổi hàng và chăm sóc khách hàng thành viên',
    ],
    requirements: ['Yêu thích thời trang, giao tiếp tốt, thân thiện', 'Có thể làm việc theo ca, kể cả cuối tuần', 'Ưu tiên ứng viên có kinh nghiệm bán lẻ'],
  },
  {
    id: 'sales-part-time-hn',
    title: 'Nhân viên bán hàng part-time',
    location: 'Hà Nội',
    type: 'Bán thời gian',
    salary: '25.000₫/giờ',
    deadline: '15/01/2027',
    duties: ['Hỗ trợ bán hàng vào khung giờ cao điểm', 'Kiểm đếm hàng hoá, giữ khu vực trưng bày gọn gàng'],
    requirements: ['Làm tối thiểu 4 ca mỗi tuần', 'Nhanh nhẹn, trung thực, có tinh thần đồng đội'],
  },
  {
    id: 'store-manager-dn',
    title: 'Cửa hàng trưởng',
    location: 'Đà Nẵng',
    type: 'Toàn thời gian',
    salary: '12 – 15 triệu',
    deadline: '31/12/2026',
    duties: ['Quản lý vận hành, doanh số và nhân sự cửa hàng', 'Lập kế hoạch bán hàng, triển khai chương trình khuyến mãi', 'Đào tạo và đánh giá nhân viên định kỳ'],
    requirements: ['Tối thiểu 2 năm kinh nghiệm quản lý cửa hàng thời trang', 'Kỹ năng lãnh đạo và phân tích số liệu bán hàng'],
  },
  {
    id: 'content-marketing',
    title: 'Chuyên viên Content Marketing',
    location: 'TP. Hồ Chí Minh',
    type: 'Toàn thời gian',
    salary: 'Thoả thuận',
    deadline: '20/01/2027',
    duties: [
      'Lên ý tưởng và viết nội dung cho website, blog, mạng xã hội',
      'Phối hợp với nhóm thiết kế triển khai chiến dịch ra mắt bộ sưu tập',
      'Theo dõi hiệu quả nội dung và đề xuất cải tiến',
    ],
    requirements: ['Có portfolio bài viết về thời trang hoặc lifestyle', 'Hiểu biết cơ bản về SEO và quảng cáo mạng xã hội'],
  },
  {
    id: 'warehouse-hcm',
    title: 'Nhân viên kho vận',
    location: 'TP. Hồ Chí Minh',
    type: 'Toàn thời gian',
    salary: '8 – 10 triệu',
    deadline: '31/12/2026',
    duties: ['Nhập, xuất và kiểm kê hàng hoá', 'Đóng gói đơn hàng online, bàn giao cho đơn vị vận chuyển'],
    requirements: ['Cẩn thận, sức khoẻ tốt', 'Biết sử dụng Excel cơ bản là lợi thế'],
  },
  {
    id: 'design-intern',
    title: 'Thực tập sinh Thiết kế thời trang',
    location: 'TP. Hồ Chí Minh',
    type: 'Thực tập',
    salary: 'Hỗ trợ 3 triệu/tháng',
    deadline: '10/01/2027',
    duties: ['Hỗ trợ nghiên cứu xu hướng, phác thảo mẫu thiết kế', 'Theo dõi quá trình may mẫu và chỉnh sửa rập'],
    requirements: ['Sinh viên năm 3, 4 chuyên ngành thiết kế thời trang', 'Sử dụng được Illustrator hoặc Photoshop'],
  },
  {
    id: 'customer-care-ct',
    title: 'Nhân viên chăm sóc khách hàng online',
    location: 'Cần Thơ',
    type: 'Toàn thời gian',
    salary: '7 – 8 triệu',
    deadline: '31/12/2026',
    duties: ['Trả lời tin nhắn, cuộc gọi của khách hàng trên các kênh online', 'Hỗ trợ xử lý đơn hàng, đổi trả và phản hồi'],
    requirements: ['Giọng nói rõ ràng, kỹ năng viết tốt', 'Kiên nhẫn, chủ động giải quyết vấn đề'],
  },
]

const LOCATIONS = [...new Set(JOBS.map((job) => job.location))]

const PERKS: { icon: ReactNode; title: string; text: string }[] = [
  { icon: <BoltIcon className="size-6" />, title: 'Thu nhập cạnh tranh', text: 'Lương, thưởng doanh số và phụ cấp rõ ràng, xét tăng lương hằng năm.' },
  { icon: <BagIcon className="size-6" />, title: 'Ưu đãi mua sắm', text: 'Giảm giá dành riêng cho nhân viên khi mua sản phẩm của thương hiệu.' },
  { icon: <CheckCircleIcon checked className="size-6" />, title: 'Đào tạo bài bản', text: 'Khoá học kỹ năng bán hàng, phối đồ và quản lý cửa hàng.' },
  { icon: <StoreIcon className="size-6" />, title: 'Lộ trình thăng tiến', text: 'Cơ hội phát triển lên trưởng ca, cửa hàng trưởng, quản lý khu vực.' },
]

const PROCESS = [
  { title: 'Nộp hồ sơ', text: 'Ứng tuyển trực tuyến hoặc gửi CV qua email.' },
  { title: 'Phỏng vấn', text: 'Trao đổi với quản lý trực tiếp trong 3 – 5 ngày làm việc.' },
  { title: 'Nhận kết quả', text: 'Thông báo kết quả qua điện thoại và email.' },
  { title: 'Onboarding', text: 'Tham gia đào tạo hội nhập và bắt đầu công việc.' },
]

export function CareersPage() {
  const [location, setLocation] = useState<string>()
  const [openId, setOpenId] = useState<string>()
  const [applying, setApplying] = useState<Job>()
  useDocumentTitle('Tuyển dụng')

  const jobs = location ? JOBS.filter((job) => job.location === location) : JOBS

  return (
    <StaticPage crumbs={[{ label: 'Tuyển dụng' }]} title="Tuyển dụng">
      <section className="grid overflow-hidden rounded-2xl bg-white md:grid-cols-2">
        <div className="flex flex-col justify-center p-6 md:p-12">
          <p className="text-xs font-semibold tracking-[0.3em] text-[#707070] uppercase">Join our team</p>
          <h2 className="mt-3 text-2xl leading-9 font-bold md:text-[36px] md:leading-[46px]">Cùng {SITE.brandName} lan toả niềm vui mặc đẹp</h2>
          <p className="mt-3 text-[15px] leading-7 text-[#333]">
            Chúng tôi tìm kiếm những người trẻ yêu thời trang, thích kết nối và muốn phát triển trong môi trường bán lẻ năng động.
          </p>
          <a href="#vi-tri" className={cn(BUTTON_SOLID, 'mt-6 h-11 self-start px-6')}>
            Xem vị trí đang tuyển
          </a>
        </div>
        <img src={sizedImage(unsplash('1556905055-8f358a7a47b2'), 900, 640)} alt="" className="aspect-[4/3] size-full object-cover md:aspect-auto" />
      </section>

      <section className="mt-12">
        <SectionHeading title="Vì sao nên gia nhập?" />
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PERKS.map((perk) => (
            <li key={perk.title} className="rounded-2xl bg-white p-6">
              <span className="grid size-12 place-items-center rounded-full bg-[#f6f6f6] text-[#434343]">{perk.icon}</span>
              <h3 className="mt-4 text-base font-bold">{perk.title}</h3>
              <p className="mt-2 text-sm leading-6 text-[#5c5c5c]">{perk.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="vi-tri" className="mt-12 scroll-mt-28">
        <SectionHeading title="Vị trí đang tuyển" description={`${JOBS.length} vị trí tại ${LOCATIONS.length} tỉnh thành`} />
        <ul aria-label="Khu vực" className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0">
          {[undefined, ...LOCATIONS].map((value) => (
            <li key={value ?? 'all'}>
              <button type="button" aria-pressed={value === location} onClick={() => setLocation(value)} className={cn(CHIP, chipState(value === location))}>
                {value ?? 'Tất cả'}
              </button>
            </li>
          ))}
        </ul>
        <div className="rounded-2xl bg-white px-4 md:px-6">
          {jobs.map((job) => (
            <AccordionItem
              key={job.id}
              open={openId === job.id}
              onToggle={() => setOpenId((id) => (id === job.id ? undefined : job.id))}
              title={
                <span className="flex flex-col gap-1 md:flex-row md:items-center md:gap-4">
                  <span>{job.title}</span>
                  <span className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-normal text-[#707070] md:text-sm">
                    <span className="flex items-center gap-1">
                      <MapPinIcon className="size-4" />
                      {job.location}
                    </span>
                    <span className="flex items-center gap-1">
                      <ClockIcon className="size-4" />
                      {job.type}
                    </span>
                    <span>{job.salary}</span>
                  </span>
                </span>
              }
            >
              <div className="grid gap-6 md:grid-cols-2">
                <JobList title="Mô tả công việc" items={job.duties} />
                <JobList title="Yêu cầu" items={job.requirements} />
              </div>
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-[#707070]">Hạn nộp hồ sơ: {job.deadline}</span>
                <button type="button" onClick={() => setApplying(job)} className={cn(BUTTON_SOLID, 'h-10 px-5')}>
                  Ứng tuyển ngay
                </button>
              </div>
            </AccordionItem>
          ))}
        </div>
      </section>

      <section className="mt-12">
        <SectionHeading title="Quy trình tuyển dụng" />
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PROCESS.map((step, i) => (
            <li key={step.title} className="rounded-2xl bg-white p-6">
              <span className="text-[32px] leading-10 font-bold text-[#d6d6d6]">0{i + 1}</span>
              <h3 className="mt-2 text-base font-bold">{step.title}</h3>
              <p className="mt-2 text-sm leading-6 text-[#5c5c5c]">{step.text}</p>
            </li>
          ))}
        </ol>
        <p className="mt-6 text-sm text-[#5c5c5c]">
          Không tìm thấy vị trí phù hợp? Gửi CV về{' '}
          <a href={`mailto:${SITE.contact.email}`} className="font-semibold underline">
            {SITE.contact.email}
          </a>{' '}
          với tiêu đề “Vị trí ứng tuyển – Họ tên”.
        </p>
      </section>

      <ApplyModal job={applying} onClose={() => setApplying(undefined)} />
    </StaticPage>
  )
}

function JobList({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <p className="font-semibold text-[#141414]">{title}</p>
      <ul className="mt-2 list-disc space-y-1 pl-5">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  )
}

interface Application {
  name: string
  phone: string
  email: string
  cv: string
  message: string
}

const EMPTY_APPLICATION: Application = { name: '', phone: '', email: '', cv: '', message: '' }

function ApplyModal({ job, onClose }: { job?: Job; onClose: () => void }) {
  const notify = useToast()
  const [form, setForm] = useState(EMPTY_APPLICATION)
  const [errors, setErrors] = useState<Partial<Record<keyof Application, string>>>({})

  const close = () => {
    setForm(EMPTY_APPLICATION)
    setErrors({})
    onClose()
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const found = {
      name: form.name.trim().length < 2 ? 'Vui lòng nhập họ tên' : undefined,
      phone: /^0\d{9}$/.test(form.phone.replace(/\s/g, '')) ? undefined : 'Số điện thoại gồm 10 số, bắt đầu bằng 0',
      email: EMAIL_PATTERN.test(form.email) ? undefined : 'Email không hợp lệ',
    }
    setErrors(found)
    if (found.name || found.phone || found.email) return
    notify(`Đã gửi hồ sơ ứng tuyển “${job?.title}” (demo). Chúng tôi sẽ liên hệ trong 3 – 5 ngày làm việc.`)
    close()
  }

  const set = (key: keyof Application) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }))

  return (
    <Modal open={!!job} title="Ứng tuyển" onClose={close} className="max-w-lg">
      <p className="-mt-2 text-sm text-[#707070]">
        {job?.title} · {job?.location}
      </p>
      <form onSubmit={submit} noValidate className="mt-6 flex flex-col gap-4">
        <Field label="Họ và tên" error={errors.name}>
          <input className={INPUT} value={form.name} onChange={set('name')} aria-invalid={!!errors.name} autoComplete="name" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Số điện thoại" error={errors.phone}>
            <input className={INPUT} value={form.phone} onChange={set('phone')} aria-invalid={!!errors.phone} inputMode="tel" autoComplete="tel" />
          </Field>
          <Field label="Email" error={errors.email}>
            <input className={INPUT} type="email" value={form.email} onChange={set('email')} aria-invalid={!!errors.email} autoComplete="email" />
          </Field>
        </div>
        <Field label="Liên kết CV (không bắt buộc)">
          <input className={INPUT} type="url" value={form.cv} onChange={set('cv')} placeholder="https://" />
        </Field>
        <Field label="Giới thiệu ngắn (không bắt buộc)">
          <textarea className={cn(INPUT, 'h-28 resize-none py-3')} value={form.message} onChange={set('message')} />
        </Field>
        <div className="mt-2 flex justify-end gap-3">
          <button type="button" onClick={close} className={cn(BUTTON_OUTLINE, 'h-11 px-5')}>
            Huỷ
          </button>
          <button type="submit" className={cn(BUTTON_SOLID, 'h-11 px-6')}>
            Gửi hồ sơ
          </button>
        </div>
      </form>
    </Modal>
  )
}
