import type { Product } from '@/shared/types/product'
import { cn } from '@/shared/utils/cn'
import { ProductCard } from './ProductCard'

interface ProductGridProps {
  products: Product[]
  className?: string
}

export function ProductGrid({ products, className = 'gap-2 md:gap-4' }: ProductGridProps) {
  return (
    <ul className={cn('grid grid-cols-2 lg:grid-cols-4', className)}>
      {products.map((product) => (
        <li key={product.id} className="min-w-0">
          <ProductCard product={product} />
        </li>
      ))}
    </ul>
  )
}
