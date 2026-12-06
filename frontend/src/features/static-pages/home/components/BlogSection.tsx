import { useState } from 'react'
import { ClockIcon, HeartIcon } from '@/shared/components/icons'
import type { BlogPost } from '@/shared/types/product'
import { cn } from '@/shared/utils/cn'
import { responsiveImage } from '@/shared/utils/image'
import { BLOG_BOX, BOX_CONTAINER } from './sectionBox'

export function BlogSection({ posts }: { posts: BlogPost[] }) {
  return (
    <section className="mb-4 md:my-8">
      <div className={BLOG_BOX}>
        <div className={BOX_CONTAINER}>
          <h3 className="mb-4 text-base leading-9 font-bold md:mb-6 md:text-[30px]">Blog</h3>
          <ul className="-ml-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <li key={post.id}>
                <BlogCard post={post} />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

const BLOG_IMAGE_SIZES = '(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw'

function BlogCard({ post }: { post: BlogPost }) {
  const [liked, setLiked] = useState(false)
  const href = `/blog/${post.slug}`
  const image = responsiveImage(post.image, 800, 450)

  return (
    <article className="flex flex-col rounded-2xl p-4">
      <a href={href} className="zoom-in flashing block aspect-video rounded-2xl bg-[#f5f5f5]">
        <img
          src={image.src}
          srcSet={image.srcSet}
          sizes={BLOG_IMAGE_SIZES}
          alt={post.title}
          loading="lazy"
          className="size-full rounded-2xl object-cover"
        />
      </a>
      <h4 className="mt-6 line-clamp-1 text-sm leading-8 font-semibold">
        <a href={href}>{post.title}</a>
      </h4>
      <p className="mb-6 line-clamp-3 text-sm leading-5">{post.excerpt}</p>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm">
          <ClockIcon className="size-6 text-[#7d7d7d]" />
          <span>{post.date}</span>
          <span className="mx-2 h-3 w-[1.5px] bg-[#7d7d7d]" aria-hidden="true" />
          <button
            type="button"
            aria-label="Yêu thích bài viết"
            aria-pressed={liked}
            onClick={() => setLiked((v) => !v)}
            className={cn('grid size-[30px] place-items-center p-[5px]', liked ? 'text-sale' : 'text-[#434343]')}
          >
            <HeartIcon filled={liked} strokeWidth={1.5} className="size-5" />
          </button>
          <span>{post.likes + (liked ? 1 : 0)}</span>
        </div>
        <a
          href={href}
          className="inline-flex h-[30px] items-center rounded-2xl border-[0.8px] border-[#434343] px-3 py-2 text-sm text-[#434343] transition-colors hover:border-[#141414] hover:bg-[rgba(20,20,20,0.04)]"
        >
          Xem thêm
        </a>
      </div>
    </article>
  )
}
