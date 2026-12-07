import { Link, useSearchParams } from 'react-router'
import { ArrowRightIcon, ClockIcon } from '@/shared/components/icons'
import { EmptyState } from '@/shared/components/ui/EmptyState'
import { BUTTON_OUTLINE } from '@/shared/components/ui/styles'
import { SITE } from '@/shared/config/site'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import { cn } from '@/shared/utils/cn'
import { responsiveImage } from '@/shared/utils/image'
import { CHIP, chipState } from '../components/chip'
import { StaticPage } from '../components/StaticPage'
import { BlogCard } from './BlogCard'
import { BLOG_POSTS, BLOG_TAGS, readingMinutes, type BlogArticle, type BlogTag } from './posts'

const isTag = (value: string | null): value is BlogTag => BLOG_TAGS.some((tag) => tag === value)

export function BlogListPage() {
  const [params, setParams] = useSearchParams()
  const raw = params.get('tag')
  const tag = isTag(raw) ? raw : undefined
  useDocumentTitle(tag ? `Blog – ${tag}` : 'Blog')

  const posts = tag ? BLOG_POSTS.filter((post) => post.tag === tag) : BLOG_POSTS
  const [featured, ...rest] = posts

  return (
    <StaticPage
      crumbs={[{ label: 'Blog' }]}
      title="Blog"
      description={`Xu hướng thời trang, mẹo phối đồ và tin tức ưu đãi mới nhất từ ${SITE.brandName}.`}
    >
      <ul aria-label="Chủ đề" className="no-scrollbar -mx-4 mb-6 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0">
        {[undefined, ...BLOG_TAGS].map((value) => (
          <li key={value ?? 'all'}>
            <button
              type="button"
              aria-pressed={value === tag}
              onClick={() => setParams(value ? { tag: value } : {})}
              className={cn(CHIP, chipState(value === tag))}
            >
              {value ?? 'Tất cả'}
            </button>
          </li>
        ))}
      </ul>

      {featured ? (
        <>
          <FeaturedPost post={featured} />
          {rest.length > 0 && (
            <ul className="mt-6 grid grid-cols-1 rounded-2xl bg-white p-2 md:grid-cols-2 md:p-4 lg:grid-cols-3">
              {rest.map((post) => (
                <li key={post.id}>
                  <BlogCard post={post} />
                </li>
              ))}
            </ul>
          )}
        </>
      ) : (
        <div className="rounded-2xl bg-white">
          <EmptyState title="Chưa có bài viết" description="Chủ đề này sẽ sớm có bài viết mới, bạn quay lại sau nhé." />
        </div>
      )}
    </StaticPage>
  )
}

function FeaturedPost({ post }: { post: BlogArticle }) {
  const href = `/blog/${post.slug}`
  const image = responsiveImage(post.image, 1080, 608)
  return (
    <article className="grid gap-6 rounded-2xl bg-white p-4 md:grid-cols-[1.2fr_1fr] md:items-center md:p-6">
      <Link to={href} className="zoom-in block aspect-video rounded-2xl bg-[#f5f5f5]">
        <img
          src={image.src}
          srcSet={image.srcSet}
          sizes="(min-width: 1280px) 680px, (min-width: 768px) 55vw, 100vw"
          alt={post.title}
          className="size-full rounded-2xl object-cover"
        />
      </Link>
      <div>
        <span className="inline-flex rounded-full bg-[#f6f6f6] px-3 py-1 text-xs font-semibold">{post.tag}</span>
        <h2 className="mt-4 text-xl leading-8 font-bold md:text-[28px] md:leading-9">
          <Link to={href} className="hover:underline">
            {post.title}
          </Link>
        </h2>
        <p className="mt-3 line-clamp-4 text-sm leading-6 text-[#434343]">{post.excerpt}</p>
        <p className="mt-4 flex items-center gap-2 text-sm text-[#707070]">
          <ClockIcon className="size-5" />
          {post.date} · {readingMinutes(post)} phút đọc
        </p>
        <Link to={href} className={cn(BUTTON_OUTLINE, 'mt-6 h-10 px-4')}>
          Đọc bài viết
          <ArrowRightIcon className="size-5" />
        </Link>
      </div>
    </article>
  )
}
