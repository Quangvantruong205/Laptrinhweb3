import { Link } from 'react-router'
import { useAuth } from '@/features/auth/AuthContext'
import { CheckIcon } from '@/shared/components/icons'
import { BUTTON_OUTLINE } from '@/shared/components/ui/styles'
import { SITE } from '@/shared/config/site'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import { cn } from '@/shared/utils/cn'
import { SectionHeading, StaticPage } from '../components/StaticPage'
import { thresholdLabel, TIER_BENEFITS, TIERS, type MembershipTier } from './tiers'

const STEPS = [
  { title: 'Đăng ký tài khoản', text: 'Miễn phí, chỉ mất một phút. Nhập mã FASHION50 để giảm 50.000₫ cho đơn từ 299.000₫.' },
  { title: 'Mua sắm & tích luỹ', text: 'Mỗi đơn hàng hoàn tất, online hay tại cửa hàng, đều được cộng vào tổng chi tiêu để xét hạng.' },
  { title: 'Nâng hạng & nhận quà', text: 'Hạng thẻ được nâng tự động khi đạt ngưỡng và duy trì trong 12 tháng kế tiếp.' },
]

export function MembershipPage() {
  const { user } = useAuth()
  useDocumentTitle('Membership')

  return (
    <StaticPage crumbs={[{ label: 'Membership' }]} title="Membership">
      <section className="grid gap-8 overflow-hidden rounded-2xl bg-[#141414] p-6 text-white md:grid-cols-[1fr_auto] md:items-center md:p-12">
        <div>
          <p className="text-xs font-semibold tracking-[0.3em] text-white/60 uppercase">{SITE.brandName} Club</p>
          <h2 className="mt-3 text-2xl leading-9 font-bold md:text-[40px] md:leading-[50px]">Mua sắm càng nhiều, ưu đãi càng lớn</h2>
          <p className="mt-3 max-w-xl text-sm leading-6 text-white/80 md:text-base">
            Trở thành thành viên để tích luỹ chi tiêu, nhận voucher sinh nhật và mở khoá quyền lợi riêng cho từng hạng thẻ.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to={user ? '/account' : '/register?redirect=%2Fmembership'}
              className="inline-flex h-11 items-center rounded-2xl bg-white px-6 text-sm font-semibold text-[#141414] transition-colors hover:bg-white/85"
            >
              {user ? 'Xem tài khoản của tôi' : 'Đăng ký thành viên'}
            </Link>
            <Link
              to="/policies/membership"
              className="inline-flex h-11 items-center rounded-2xl border-[0.8px] border-white/60 px-6 text-sm font-semibold transition-colors hover:bg-white/10"
            >
              Xem chính sách
            </Link>
          </div>
        </div>
        <MemberCard tier={TIERS[TIERS.length - 1]} holder={user?.name} className="mx-auto w-full max-w-[340px] md:w-[340px] md:rotate-[-4deg]" />
      </section>

      <section className="mt-12">
        <SectionHeading title="Cách thức hoạt động" />
        <ol className="grid gap-4 md:grid-cols-3">
          {STEPS.map((step, i) => (
            <li key={step.title} className="rounded-2xl bg-white p-6">
              <span className="grid size-10 place-items-center rounded-full bg-[#434343] text-sm font-bold text-white">{i + 1}</span>
              <h3 className="mt-4 text-base font-bold">{step.title}</h3>
              <p className="mt-2 text-sm leading-6 text-[#5c5c5c]">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-12">
        <SectionHeading title="Hạng thành viên" description="Hạng thẻ được xét theo tổng chi tiêu tích luỹ trong 12 tháng gần nhất" />
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {TIERS.map((tier) => (
            <li key={tier.key} className="flex flex-col rounded-2xl bg-white p-4">
              <MemberCard tier={tier} compact />
              <p className="mt-4 text-sm font-semibold">{thresholdLabel(tier)}</p>
              <ul className="mt-3 flex flex-col gap-2 text-sm text-[#434343]">
                {TIER_BENEFITS.slice(1)
                  .filter((benefit) => benefit.value(tier) !== '—')
                  .map((benefit) => (
                    <li key={benefit.label} className="flex gap-2">
                      <CheckIcon className="mt-0.5 size-4 shrink-0" />
                      <span>
                        {benefit.label}: <b>{benefit.value(tier)}</b>
                      </span>
                    </li>
                  ))}
              </ul>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-12">
        <SectionHeading title="So sánh quyền lợi" />
        <div className="overflow-x-auto rounded-2xl bg-white">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b-[0.8px] border-[#e7e7e7]">
                <th scope="col" className="p-4 font-semibold text-[#707070]">
                  Quyền lợi
                </th>
                {TIERS.map((tier) => (
                  <th key={tier.key} scope="col" className="p-4 text-center font-bold">
                    {tier.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {TIER_BENEFITS.map((benefit) => (
                <tr key={benefit.label} className="border-b-[0.8px] border-[#f0f0f0] last:border-b-0">
                  <th scope="row" className="p-4 font-medium">
                    {benefit.label}
                  </th>
                  {TIERS.map((tier) => (
                    <td key={tier.key} className="p-4 text-center text-[#434343]">
                      {benefit.value(tier)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-sm text-[#707070]">
          Quyền lợi có thể thay đổi theo từng thời kỳ và không áp dụng đồng thời với giá Flash Sale.{' '}
          <Link to="/policies/membership" className={cn(BUTTON_OUTLINE, 'ml-1 h-8 px-3 text-xs')}>
            Chi tiết chính sách
          </Link>
        </p>
      </section>
    </StaticPage>
  )
}

function MemberCard({ tier, holder, compact, className }: { tier: MembershipTier; holder?: string; compact?: boolean; className?: string }) {
  return (
    <div
      className={cn(
        'flex aspect-[1.6/1] flex-col justify-between rounded-2xl bg-gradient-to-br shadow-[0_12px_30px_rgba(0,0,0,0.18)]',
        compact ? 'p-4' : 'p-6',
        tier.card,
        tier.dark ? 'text-white' : 'text-[#141414]',
        className,
      )}
    >
      <div className="flex items-start justify-between">
        <span className="text-xs font-bold tracking-[0.2em] uppercase">{SITE.brandName}</span>
        <span className="text-xs font-semibold opacity-70">Membership</span>
      </div>
      <div>
        <p className={cn('font-bold', compact ? 'text-xl' : 'text-[28px] leading-9')}>{tier.name}</p>
        {!compact && <p className="mt-1 text-sm opacity-80">{holder ?? 'Tên của bạn'}</p>}
      </div>
    </div>
  )
}
