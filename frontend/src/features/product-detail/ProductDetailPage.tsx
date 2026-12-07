import { useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { findVariant } from '@/features/cart/quantity'
import { useProduct, useRelatedProducts } from '@/features/catalog/api/queries'
import { categoryHref } from '@/features/catalog/categories'
import { ProductGrid } from '@/features/catalog/components/ProductGrid'
import { LoadError, ProductGridSkeleton } from '@/features/catalog/components/ProductResults'
import { useFlashSale } from '@/features/flash-sale/api/flashSaleApi'
import { NotFoundPage } from '@/features/static-pages/NotFoundPage'
import { ChevronDownIcon } from '@/shared/components/icons'
import { Breadcrumbs, type Crumb } from '@/shared/components/ui/Breadcrumbs'
import { BUTTON_OUTLINE } from '@/shared/components/ui/styles'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import type { ProductDetail } from '@/shared/types/product'
import { DetailTabs } from './components/DetailTabs'
import { ProductGallery } from './components/ProductGallery'
import { ProductInfo } from './components/ProductInfo'
import { StoreAvailability } from './components/StoreAvailability'

const RELATED_COUNT = 4

export function ProductDetailPage() {
  const { slug = '' } = useParams()
  const { data: product, isPending, error, refetch } = useProduct(slug)

  useDocumentTitle(product?.name)

  if (product === null) return <NotFoundPage />
  if (error && !product) {
    return (
      <main className="flex-1 bg-white px-4 py-16">
        <LoadError error={error} onRetry={() => refetch()} />
      </main>
    )
  }
  if (isPending || !product) return <DetailSkeleton />

  return <ProductDetailView key={product.slug} product={product} />
}

const colorImage = (product: ProductDetail, color?: string) => product.colors.find((c) => c.name === color)?.image

function ProductDetailView({ product }: { product: ProductDetail }) {
  const related = useRelatedProducts(product, RELATED_COUNT)
  const { data: campaign } = useFlashSale()
  const flashItem = campaign?.items.find((i) => i.product.slug === product.slug)
  const flash = campaign && flashItem ? { campaign, item: flashItem } : null

  const first = product.variants[0]
  const [color, setColor] = useState(product.colors.length > 0 ? first?.color : undefined)
  const [size, setSize] = useState(product.sizes.length > 0 ? first?.size : undefined)
  const [activeImage, setActiveImage] = useState(colorImage(product, color) ?? product.image)
  const storesRef = useRef<HTMLElement>(null)

  const images = [...new Set([...(product.gallery.length > 0 ? product.gallery : [product.image]), activeImage])]
  const [root, leaf] = product.categoryPath

  const crumbs: Crumb[] = [{ label: 'Trang chủ', to: '/' }]
  if (root) crumbs.push({ label: root.name, to: categoryHref(root.slug) })
  if (root && leaf) crumbs.push({ label: leaf.name, to: categoryHref(root.slug, leaf.slug) })
  crumbs.push({ label: product.name })

  const changeColor = (name: string) => {
    setColor(name)
    const image = colorImage(product, name)
    if (image) setActiveImage(image)
    if (product.sizes.length > 0 && !findVariant(product.variants, name, size)) {
      setSize(product.variants.find((v) => v.color === name)?.size ?? size)
    }
  }

  return (
    <main className="flex-1 bg-white">
      <div className="mx-auto max-w-[1280px] px-4 pb-16 md:px-6">
        <Breadcrumbs items={crumbs} />

        <div className="mt-4 flex flex-col gap-8 lg:flex-row">
          <ProductGallery name={product.name} images={images} activeImage={activeImage} onSelect={setActiveImage} />
          <ProductInfo
            product={product}
            color={color}
            size={size}
            onColorChange={changeColor}
            onSizeChange={setSize}
            flash={flash}
            onShowStores={() => storesRef.current?.scrollIntoView({ behavior: 'smooth' })}
          />
        </div>

        <DetailTabs product={product} />
        <StoreAvailability ref={storesRef} />

        <div className="mx-auto my-8 h-0.5 w-14 bg-black" aria-hidden="true" />
        <section aria-label="Sản phẩm liên quan">
          {related.isPending ? (
            <ProductGridSkeleton count={RELATED_COUNT} />
          ) : (
            <ProductGrid products={related.data ?? []} className="gap-3 md:gap-4" />
          )}
          <div className="mt-6 flex justify-center">
            <Link
              to={categoryHref(root?.slug, leaf?.slug)}
              className={`${BUTTON_OUTLINE} h-11 w-full max-w-[300px] font-normal text-[#262626]`}
            >
              Xem thêm
              <ChevronDownIcon className="-mr-1 ml-1 size-6 -rotate-90" />
            </Link>
          </div>
        </section>
      </div>
    </main>
  )
}

function DetailSkeleton() {
  return (
    <main className="flex-1 bg-white">
      <div className="mx-auto flex max-w-[1280px] animate-pulse flex-col gap-8 px-4 pt-16 pb-16 md:px-6 lg:flex-row">
        <div className="aspect-square w-full rounded-lg bg-[#f0f0f0] lg:size-[540px]" />
        <div className="flex flex-1 flex-col gap-4">
          <div className="h-7 w-3/4 rounded bg-[#f0f0f0]" />
          <div className="h-16 rounded bg-[#f0f0f0]" />
          <div className="h-7 w-1/3 rounded bg-[#f0f0f0]" />
          <div className="h-24 rounded bg-[#f0f0f0]" />
          <div className="h-12 w-2/3 rounded-2xl bg-[#f0f0f0]" />
        </div>
      </div>
    </main>
  )
}
