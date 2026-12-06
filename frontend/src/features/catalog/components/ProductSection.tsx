import type { Product } from '@/shared/types/product'
import { ProductGrid } from './ProductGrid'

interface ProductSectionProps {
  title?: string
  products: Product[]
}

export function ProductSection({ title, products }: ProductSectionProps) {
  return (
    <section className="p-4 md:px-10 md:py-6">
      {title && <h2 className="mb-4 text-xl leading-5 font-bold md:text-[28px]">{title}</h2>}
      <ProductGrid products={products} />
    </section>
  )
}
