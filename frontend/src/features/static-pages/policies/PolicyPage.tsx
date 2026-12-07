import { Link, useParams } from 'react-router'
import { EmptyState } from '@/shared/components/ui/EmptyState'
import { BUTTON_SOLID } from '@/shared/components/ui/styles'
import { SITE, toTel } from '@/shared/config/site'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import { cn } from '@/shared/utils/cn'
import { CHIP, chipState } from '../components/chip'
import { StaticPage } from '../components/StaticPage'
import { findPolicy, POLICIES, POLICY_UPDATED_AT, type PolicySection } from './policies'

export function PolicyPage() {
  const { slug } = useParams()
  const policy = findPolicy(slug)
  useDocumentTitle(policy?.title ?? 'Chính sách')

  return (
    <StaticPage crumbs={[{ label: 'Chính sách & Điều khoản' }, { label: policy?.title ?? 'Không tìm thấy' }]} title={policy?.title ?? 'Chính sách & Điều khoản'}>
      <div className="grid gap-6 lg:grid-cols-[280px_1fr] lg:items-start">
        <nav aria-label="Chính sách" className="lg:sticky lg:top-24">
          <ul className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 lg:hidden">
            {POLICIES.map((p) => (
              <li key={p.slug}>
                <Link to={`/policies/${p.slug}`} aria-current={p.slug === slug ? 'page' : undefined} className={cn(CHIP, chipState(p.slug === slug))}>
                  {p.title}
                </Link>
              </li>
            ))}
          </ul>
          <ul className="hidden flex-col gap-1 rounded-2xl bg-white p-3 lg:flex">
            {POLICIES.map((p) => (
              <li key={p.slug}>
                <Link
                  to={`/policies/${p.slug}`}
                  aria-current={p.slug === slug ? 'page' : undefined}
                  className={cn(
                    'block rounded-xl px-3 py-2.5 text-sm transition-colors',
                    p.slug === slug ? 'bg-[#f6f6f6] font-semibold' : 'text-[#434343] hover:bg-black/4',
                  )}
                >
                  {p.title}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {policy ? (
          <article className="min-w-0 rounded-2xl bg-white p-4 md:p-10">
            <p className="text-xs text-[#707070]">Cập nhật lần cuối: {POLICY_UPDATED_AT}</p>
            <p className="mt-3 text-[15px] leading-7 font-semibold">{policy.summary}</p>
            {policy.sections.map((section, i) => (
              <PolicyBlock key={section.heading} index={i + 1} section={section} />
            ))}
            <p className="mt-10 border-t-[0.8px] border-[#e7e7e7] pt-6 text-sm text-[#5c5c5c]">
              Cần hỗ trợ thêm? Gọi{' '}
              <a href={toTel(SITE.contact.customerCare)} className="font-semibold underline">
                {SITE.contact.customerCare}
              </a>{' '}
              hoặc email{' '}
              <a href={`mailto:${SITE.contact.email}`} className="font-semibold underline">
                {SITE.contact.email}
              </a>
              .
            </p>
          </article>
        ) : (
          <div className="rounded-2xl bg-white">
            <EmptyState
              title="Không tìm thấy chính sách"
              description="Vui lòng chọn một chính sách trong danh sách."
              action={
                <Link to={`/policies/${POLICIES[0].slug}`} className={cn(BUTTON_SOLID, 'h-11 px-6')}>
                  {POLICIES[0].title}
                </Link>
              }
            />
          </div>
        )}
      </div>
    </StaticPage>
  )
}

function PolicyBlock({ index, section }: { index: number; section: PolicySection }) {
  return (
    <section className="mt-8">
      <h2 className="text-lg leading-7 font-bold">
        {index}. {section.heading}
      </h2>
      {section.paragraphs?.map((paragraph) => (
        <p key={paragraph} className="mt-3 text-[15px] leading-7 text-[#333]">
          {paragraph}
        </p>
      ))}
      {section.bullets && (
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[15px] leading-7 text-[#333]">
          {section.bullets.map((bullet) => (
            <li key={bullet}>{bullet}</li>
          ))}
        </ul>
      )}
      {section.table && (
        <div className="mt-4 overflow-x-auto rounded-xl border-[0.8px] border-[#e7e7e7]">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="bg-[#f6f6f6]">
              <tr>
                {section.table.head.map((cell) => (
                  <th key={cell} scope="col" className="p-3 font-semibold">
                    {cell}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {section.table.rows.map((row) => (
                <tr key={row[0]} className="border-t-[0.8px] border-[#e7e7e7]">
                  {row.map((cell, i) =>
                    i === 0 ? (
                      <th key={i} scope="row" className="p-3 font-medium">
                        {cell}
                      </th>
                    ) : (
                      <td key={i} className="p-3 text-[#434343]">
                        {cell}
                      </td>
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
