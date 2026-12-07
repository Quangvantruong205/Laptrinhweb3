import { Link } from 'react-router'
import { cn } from '@/shared/utils/cn'
import { useCategories } from '../api/queries'
import { categoryHref, findCategory } from '../categories'

export function CategoryNav({ categorySlug, subSlug }: { categorySlug?: string; subSlug?: string }) {
  const { data: categories = [] } = useCategories()
  const category = findCategory(categories, categorySlug)
  const tabs = [{ slug: undefined, name: 'Tất cả' }, ...categories]

  return (
    <section className="bg-white">
      <div className="mx-auto max-w-[1280px] px-4 md:px-6">
        <nav aria-label="Danh mục sản phẩm" className="no-scrollbar mt-4 overflow-x-auto border-b-[0.8px] border-black/18">
          <ul className="flex min-w-max justify-between gap-2">
            {tabs.map((tab) => {
              const active = tab.slug === category?.slug
              return (
                <li key={tab.slug ?? 'all'}>
                  <Link
                    to={categoryHref(tab.slug)}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'relative block p-4 text-base leading-5 uppercase transition-opacity hover:opacity-100',
                      active
                        ? 'font-bold after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-black'
                        : 'opacity-50',
                    )}
                  >
                    {tab.name}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>

        {category && category.children.length > 0 && (
          <ul aria-label={`Loại ${category.name}`} className="flex flex-wrap pt-4">
            {[{ slug: undefined, name: 'Tất cả' }, ...category.children].map((child) => {
              const active = child.slug === subSlug
              return (
                <li key={child.slug ?? 'all'} className="mr-2 mb-2">
                  <Link
                    to={categoryHref(category.slug, child.slug)}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex h-10 items-center rounded-[32px] border-[0.8px] border-black px-3 text-sm transition-opacity hover:opacity-100 md:h-12',
                      active ? 'font-bold' : 'opacity-40',
                    )}
                  >
                    {child.name}
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </section>
  )
}
