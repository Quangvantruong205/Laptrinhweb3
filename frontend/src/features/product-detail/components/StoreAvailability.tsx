import { forwardRef } from 'react'
import { BRANCHES, SITE, toTel } from '@/shared/config/site'

// Tồn kho theo chi nhánh chờ API của inventory-service (INV-07); đến lúc đó khách gọi chi nhánh để hỏi
export const StoreAvailability = forwardRef<HTMLElement>(function StoreAvailability(_props, ref) {
  return (
    <section ref={ref} aria-labelledby="store-availability" className="scroll-mt-24">
      <h3 id="store-availability" className="my-8 text-center text-2xl font-bold md:text-[40px] md:leading-[48px]">
        Cửa hàng {SITE.brandName}
      </h3>
      <ul>
        {BRANCHES.map((branch) => (
          <li key={branch.id} className="flex items-center justify-between gap-4 border-t-[0.8px] border-black py-5 md:py-8">
            <div className="min-w-0">
              <h4 className="text-base font-semibold md:text-[25px] md:leading-[30px]">
                {SITE.brandName} {branch.name.replace('Chi nhánh ', '')}
              </h4>
              <p className="mt-1 text-xs text-[#707070] md:text-sm">{branch.address}</p>
            </div>
            <a
              href={toTel(branch.phone)}
              aria-label={`Gọi ${branch.name}: ${branch.phone}`}
              className="shrink-0 rounded-[32px] border-[0.8px] border-black px-3 py-1.5 text-xs font-semibold md:px-5 md:py-3 md:text-[21px] md:leading-6"
            >
              Liên hệ
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
})
