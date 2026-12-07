import type { Product } from '@/shared/types/product'
import { ProductGrid } from './ProductGrid'
import { ProductGridSkeleton } from './ProductResults'

interface ProductSectionProps {
  title?: string
  products: Product[]
  loading?: boolean
}

export function ProductSection({ title, products, loading = false }: ProductSectionProps) {
  if (products.length === 0 && !loading) return null
  return (
    <section className="p-4 md:px-10 md:py-6">
      {title && <h2 className="mb-4 text-xl leading-5 font-bold md:text-[28px]">{title}</h2>}
      {products.length > 0 ? <ProductGrid products={products} /> : <ProductGridSkeleton count={4} />}
    </section>
  )
}
