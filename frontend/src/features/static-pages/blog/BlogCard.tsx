import { useState } from 'react'
import { Link } from 'react-router'
import { ClockIcon, HeartIcon } from '@/shared/components/icons'
import type { BlogPost } from '@/shared/types/product'
import { cn } from '@/shared/utils/cn'
import { responsiveImage } from '@/shared/utils/image'

const BLOG_IMAGE_SIZES = '(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw'

export function LikeButton({ likes }: { likes: number }) {
  const [liked, setLiked] = useState(false)
  return (
    <>
      <button
        type="button"
        aria-label="Yêu thích bài viết"
        aria-pressed={liked}
        onClick={() => setLiked((v) => !v)}
        className={cn('grid size-[30px] place-items-center p-[5px]', liked ? 'text-sale' : 'text-[#434343]')}
      >
        <HeartIcon filled={liked} strokeWidth={1.5} className="size-5" />
      </button>
      <span>{likes + (liked ? 1 : 0)}</span>
    </>
  )
}

export function BlogCard({ post }: { post: BlogPost }) {
  const href = `/blog/${post.slug}`
  const image = responsiveImage(post.image, 800, 450)

  return (
    <article className="flex flex-col rounded-2xl p-4">
      <Link to={href} className="zoom-in flashing block aspect-video rounded-2xl bg-[#f5f5f5]">
        <img
          src={image.src}
          srcSet={image.srcSet}
          sizes={BLOG_IMAGE_SIZES}
          alt={post.title}
          loading="lazy"
          className="size-full rounded-2xl object-cover"
        />
      </Link>
      <h4 className="mt-6 line-clamp-1 text-sm leading-8 font-semibold">
        <Link to={href}>{post.title}</Link>
      </h4>
      <p className="mb-6 line-clamp-3 text-sm leading-5">{post.excerpt}</p>

      <div className="mt-auto flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm">
          <ClockIcon className="size-6 text-[#7d7d7d]" />
          <span>{post.date}</span>
          <span className="mx-2 h-3 w-[1.5px] bg-[#7d7d7d]" aria-hidden="true" />
          <LikeButton likes={post.likes} />
        </div>
        <Link
          to={href}
          className="inline-flex h-[30px] items-center rounded-2xl border-[0.8px] border-[#434343] px-3 py-2 text-sm text-[#434343] transition-colors hover:border-[#141414] hover:bg-[rgba(20,20,20,0.04)]"
        >
          Xem thêm
        </Link>
      </div>
    </article>
  )
}
