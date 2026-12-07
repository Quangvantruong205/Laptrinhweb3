import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { NotFoundPage } from '@/features/static-pages/NotFoundPage'
import { HeartIcon, LinkIcon } from '@/shared/components/icons'
import { Breadcrumbs } from '@/shared/components/ui/Breadcrumbs'
import { useToast } from '@/shared/context/ToastContext'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import type { Collection } from '@/shared/types/product'
import { cn } from '@/shared/utils/cn'
import { responsiveImage } from '@/shared/utils/image'
import { useCollection, useCollections } from '../api/queries'
import { ProductGrid } from '../components/ProductGrid'
import { LoadError, ProductGridSkeleton } from '../components/ProductResults'

const OTHER_COLLECTIONS = 4

export function CollectionDetailPage() {
  const { slug = '' } = useParams()
  const { data, isPending, error, refetch } = useCollection(slug)
  const { data: lookbooks } = useCollections('MANUAL')
  const collection = data?.collection
  const others = (lookbooks ?? []).filter((c) => c.slug !== slug).slice(0, OTHER_COLLECTIONS)

  useDocumentTitle(collection?.name ?? 'Collection')

  if (data === null) return <NotFoundPage />

  const cover = collection?.cover ? responsiveImage(collection.cover, 1200) : undefined

  return (
    <main className="flex-1 bg-white">
      <div className="mx-auto max-w-[1280px] px-4">
        <Breadcrumbs
          items={[{ label: 'Trang chủ', to: '/' }, { label: 'Collections', to: '/collections' }, { label: collection?.name ?? '…' }]}
        />
      </div>

      <div className="mx-auto max-w-[1056px] px-4 pt-6 pb-16">
        <div className="relative aspect-[2.33/1] overflow-hidden rounded-3xl bg-[#f5f5f5]">
          {cover && (
            <img src={cover.src} srcSet={cover.srcSet} sizes="(min-width: 1056px) 1024px, 100vw" alt={collection?.name} className="absolute inset-0 size-full object-cover" />
          )}
        </div>

        {error && !data && (
          <LoadError title="Chưa tải được bộ sưu tập" error={error} onRetry={() => refetch()} />
        )}

        {isPending && (
          <div className="mt-12 md:px-4">
            <ProductGridSkeleton count={4} />
          </div>
        )}

        {collection && data && (
          <div className="mt-12 flex flex-col gap-12 md:px-4">
            <div>
              <h1 className="mb-8 text-4xl leading-tight font-bold uppercase md:mb-12 md:text-5xl md:leading-[58px]">{collection.name}</h1>
              <ShareRow />
            </div>

            {collection.description.length > 0 && (
              <div className="flex flex-col gap-6">
                <h2 className="text-2xl font-bold md:text-[30px] md:leading-[38px]">Giới thiệu</h2>
                {collection.description.map((paragraph) => (
                  <p key={paragraph} className="max-w-3xl text-sm leading-6 text-[#434343]">
                    {paragraph}
                  </p>
                ))}
              </div>
            )}

            <section>
              <h2 className="mb-2 text-2xl font-bold md:text-[30px] md:leading-9">Sản phẩm trong bộ sưu tập:</h2>
              {data.products.items.length > 0 ? (
                <ProductGrid products={data.products.items} className="mt-4 gap-3 md:gap-4" />
              ) : (
                <p className="py-8 text-sm text-[#707070]">Sản phẩm của bộ sưu tập đang được cập nhật.</p>
              )}
            </section>

            {others.length > 0 && (
              <section>
                <h2 className="mb-2 text-2xl font-bold md:text-[30px] md:leading-9">Bộ sưu tập khác:</h2>
                <ul className="-mx-2 mt-2 grid grid-cols-1 sm:grid-cols-2">
                  {others.map((other) => (
                    <li key={other.slug} className="p-2">
                      <OtherCollectionCard collection={other} />
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}
      </div>
    </main>
  )
}

function ShareRow() {
  const notify = useToast()
  const [liked, setLiked] = useState(false)

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      notify('Đã sao chép liên kết')
    } catch {
      notify('Không sao chép được liên kết')
    }
  }

  return (
    <div className="flex items-center gap-4">
      <button type="button" onClick={copyLink} className="flex h-8 items-center gap-2 rounded-2xl px-2 text-sm font-semibold text-[#434343] hover:bg-black/4">
        <LinkIcon className="size-5" />
        Copy link
      </button>
      <button
        type="button"
        aria-pressed={liked}
        aria-label="Yêu thích bộ sưu tập"
        onClick={() => setLiked((v) => !v)}
        className={cn('flex items-center gap-2 text-sm', liked ? 'text-sale' : 'text-[#434343]')}
      >
        <HeartIcon filled={liked} className="size-5" />
      </button>
    </div>
  )
}

function OtherCollectionCard({ collection }: { collection: Collection }) {
  const image = collection.cover ? responsiveImage(collection.cover, 640) : undefined
  const href = `/collections/${collection.slug}`
  return (
    <article className="flex flex-col rounded-2xl bg-[#f6f6f6] p-4">
      <Link to={href} className="zoom-in block aspect-[4/3] rounded-2xl bg-[#f5f5f5]">
        {image && (
          <img src={image.src} srcSet={image.srcSet} sizes="(min-width: 640px) 452px, 100vw" alt={collection.name} loading="lazy" className="size-full rounded-2xl object-cover" />
        )}
      </Link>
      <h3 className="my-4 text-sm leading-8 font-bold uppercase">
        <Link to={href}>{collection.name}</Link>
      </h3>
      <p className="text-xs leading-[18px]">{collection.date}</p>
    </article>
  )
}
