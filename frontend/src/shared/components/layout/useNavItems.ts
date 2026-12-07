import { useMemo } from 'react'
import { useCategories, useCollections } from '@/features/catalog/api/queries'
import { categoryHref } from '@/features/catalog/categories'
import { NAV_ITEMS, type NavItem, type NavLink } from '@/shared/config/site'

const MENU_COLLECTIONS = 6

/** Menu chính: bộ sưu tập (lookbook) và danh mục gốc lấy từ API, nối sau mục "Tất cả". */
export function useNavItems(): NavItem[] {
  const { data: categories } = useCategories()
  const { data: collections } = useCollections('MANUAL')

  return useMemo(() => {
    const extra: Record<string, NavLink[] | undefined> = {
      collections: collections
        ?.slice(0, MENU_COLLECTIONS)
        .map((c) => ({ label: c.name, href: `/collections/${c.slug}` })),
      products: categories?.map((c) => ({ label: c.name.toLocaleUpperCase('vi-VN'), href: categoryHref(c.slug) })),
    }
    return NAV_ITEMS.map((item) => {
      const links = extra[item.key]
      return links ? { ...item, children: [...(item.children ?? []), ...links] } : item
    })
  }, [categories, collections])
}
