import { Link } from 'react-router'
import { ArrowRightIcon } from '@/shared/components/icons'
import { Breadcrumbs } from '@/shared/components/ui/Breadcrumbs'
import { BUTTON_OUTLINE } from '@/shared/components/ui/styles'
import { SITE } from '@/shared/config/site'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import { responsiveImage } from '@/shared/utils/image'
import { useCollections } from '../api/queries'
import { LoadError } from '../components/ProductResults'

export function CollectionsPage() {
  const { data: collections, isPending: loading, error, refetch } = useCollections('MANUAL')
  useDocumentTitle('Collection')

  return (
    <main className="flex-1 bg-[#f5f5f5]">
      <div className="mx-auto max-w-[1280px] px-4">
        <Breadcrumbs items={[{ label: 'Trang chủ', to: '/' }, { label: 'Collection' }]} />
      </div>

      <section className="mx-auto max-w-[1000px] px-4 pt-8 pb-16">
        <h1 className="text-center text-4xl font-bold md:text-5xl md:leading-[58px]">Collection</h1>
        <p className="mt-3 text-center text-sm font-semibold">
          Cùng khám phá những bộ sưu tập độc đáo mang đậm phong cách {SITE.brandName}!
        </p>

        <ul className="mt-8 flex flex-col gap-6">
          {loading &&
            Array.from({ length: 2 }, (_, i) => (
              <li key={i} className="animate-pulse rounded-2xl bg-white p-4">
                <div className="aspect-[2.33/1] rounded-2xl bg-[#f0f0f0]" />
                <div className="mt-4 h-5 w-1/3 rounded bg-[#f0f0f0]" />
              </li>
            ))}
          {error && !collections && (
            <li>
              <LoadError title="Chưa tải được bộ sưu tập" error={error} onRetry={() => refetch()} />
            </li>
          )}
          {collections?.map((collection, i) => {
            const cover = collection.cover ? responsiveImage(collection.cover, 1200) : undefined
            const href = `/collections/${collection.slug}`
            return (
              <li key={collection.slug}>
                <article className="rounded-2xl bg-white p-3 md:p-4">
                  <Link to={href} className="zoom-in block aspect-[2.33/1] rounded-2xl bg-[#f5f5f5]">
                    {cover && (
                      <img
                        src={cover.src}
                        srcSet={cover.srcSet}
                        sizes="(min-width: 1000px) 936px, 100vw"
                        alt={collection.name}
                        loading={i === 0 ? 'eager' : 'lazy'}
                        className="size-full rounded-2xl object-cover"
                      />
                    )}
                  </Link>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 px-1">
                    <div>
                      <h2 className="text-lg font-bold uppercase">
                        <Link to={href}>{collection.name}</Link>
                      </h2>
                      <p className="text-xs text-[#707070]">{collection.date}</p>
                    </div>
                    <Link to={href} className={`${BUTTON_OUTLINE} h-10 px-4`}>
                      Khám phá ngay
                      <ArrowRightIcon className="size-5" />
                    </Link>
                  </div>
                </article>
              </li>
            )
          })}
        </ul>
      </section>
    </main>
  )
}
