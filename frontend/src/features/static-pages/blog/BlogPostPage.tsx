import { Link, useParams } from 'react-router'
import { ArrowLeftIcon, ClockIcon, LinkIcon } from '@/shared/components/icons'
import { Breadcrumbs } from '@/shared/components/ui/Breadcrumbs'
import { EmptyState } from '@/shared/components/ui/EmptyState'
import { BUTTON_OUTLINE, BUTTON_SOLID, CONTAINER } from '@/shared/components/ui/styles'
import { useToast } from '@/shared/context/ToastContext'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import { cn } from '@/shared/utils/cn'
import { responsiveImage } from '@/shared/utils/image'
import { BlogCard, LikeButton } from './BlogCard'
import { BLOG_POSTS, findPost, readingMinutes, type BlogArticle } from './posts'

export function BlogPostPage() {
  const { slug } = useParams()
  const post = findPost(slug)
  useDocumentTitle(post?.title ?? 'Không tìm thấy bài viết')

  return (
    <main className="flex-1 bg-page pb-16">
      <div className={CONTAINER}>
        <Breadcrumbs items={[{ label: 'Trang chủ', to: '/' }, { label: 'Blog', to: '/blog' }, { label: post?.title ?? 'Không tìm thấy' }]} />
        {post ? (
          <PostContent key={post.slug} post={post} />
        ) : (
          <div className="mt-6 rounded-2xl bg-white">
            <EmptyState
              title="Không tìm thấy bài viết"
              description="Bài viết có thể đã được gỡ hoặc đường dẫn không chính xác."
              action={
                <Link to="/blog" className={cn(BUTTON_SOLID, 'h-11 px-6')}>
                  Xem tất cả bài viết
                </Link>
              }
            />
          </div>
        )}
      </div>
    </main>
  )
}

function PostContent({ post }: { post: BlogArticle }) {
  const notify = useToast()
  const image = responsiveImage(post.image, 1200, 675)
  const related = [...BLOG_POSTS.filter((p) => p.slug !== post.slug)]
    .sort((a, b) => Number(b.tag === post.tag) - Number(a.tag === post.tag))
    .slice(0, 3)

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      notify('Đã sao chép liên kết bài viết')
    } catch {
      notify('Không thể sao chép liên kết')
    }
  }

  return (
    <>
      <article className="mx-auto mt-6 max-w-[860px] rounded-2xl bg-white p-4 md:p-10">
        <Link to={`/blog?tag=${encodeURIComponent(post.tag)}`} className="inline-flex rounded-full bg-[#f6f6f6] px-3 py-1 text-xs font-semibold">
          {post.tag}
        </Link>
        <h1 className="mt-4 text-[26px] leading-9 font-bold md:text-[36px] md:leading-[46px]">{post.title}</h1>
        <p className="mt-3 flex items-center gap-2 text-sm text-[#707070]">
          <ClockIcon className="size-5" />
          {post.date} · {readingMinutes(post)} phút đọc
        </p>

        <div className="mt-6 aspect-video overflow-hidden rounded-2xl bg-[#f5f5f5]">
          <img src={image.src} srcSet={image.srcSet} sizes="(min-width: 860px) 780px, 100vw" alt={post.title} className="size-full object-cover" />
        </div>

        <p className="mt-8 text-base leading-7 font-semibold">{post.excerpt}</p>
        {post.sections.map((section) => (
          <section key={section.heading} className="mt-8">
            <h2 className="text-lg leading-7 font-bold md:text-xl">{section.heading}</h2>
            {section.paragraphs.map((paragraph) => (
              <p key={paragraph} className="mt-3 text-[15px] leading-7 text-[#333]">
                {paragraph}
              </p>
            ))}
          </section>
        ))}

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t-[0.8px] border-[#e7e7e7] pt-6">
          <div className="flex items-center gap-2 text-sm">
            <LikeButton likes={post.likes} />
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={copyLink} className={cn(BUTTON_OUTLINE, 'h-10 px-4')}>
              <LinkIcon className="size-5" />
              Sao chép liên kết
            </button>
            <Link to="/products" className={cn(BUTTON_SOLID, 'h-10 px-4')}>
              Mua sắm ngay
            </Link>
          </div>
        </div>
      </article>

      <section className="mt-10">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-xl font-bold md:text-[28px] md:leading-9">Bài viết liên quan</h2>
          <Link to="/blog" className="flex items-center gap-1 text-sm font-semibold hover:underline">
            <ArrowLeftIcon className="size-5" />
            Tất cả bài viết
          </Link>
        </div>
        <ul className="-mx-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
          {related.map((p) => (
            <li key={p.id}>
              <BlogCard post={p} />
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
