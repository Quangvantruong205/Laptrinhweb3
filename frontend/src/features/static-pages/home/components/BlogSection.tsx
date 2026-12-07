import { BlogCard } from '@/features/static-pages/blog/BlogCard'
import type { BlogPost } from '@/shared/types/product'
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
