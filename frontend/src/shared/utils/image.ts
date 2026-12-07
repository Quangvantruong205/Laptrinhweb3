const UNSPLASH_HOST = 'images.unsplash.com'

const REFERENCE_STORAGE = 'https://minio.theciu.vn/theciu-beta'
const REFERENCE_OPTIMIZER = 'https://theciu.vn/_next/image'
const REFERENCE_HOSTS = ['minio.theciu.vn', 'blog2024.theciu.vn']
// _next/image chỉ chấp nhận đúng các bề rộng này
const OPTIMIZER_WIDTHS = [640, 750, 828, 1080, 1200, 1920, 2048]

export interface ResponsiveImage {
  src: string
  srcSet?: string
}

export function unsplash(photoId: string): string {
  return `https://${UNSPLASH_HOST}/photo-${photoId}`
}

export function referenceImage(file: string): string {
  return `${REFERENCE_STORAGE}/images/${file}`
}

export function sizedImage(url: string, width: number, height?: number): string {
  if (!url.includes(UNSPLASH_HOST)) return url
  const params = new URLSearchParams({ w: String(width), q: '80', auto: 'format', fit: 'crop' })
  if (height) params.set('h', String(height))
  return `${url.split('?')[0]}?${params.toString()}`
}

const isReferenceImage = (url: string) => REFERENCE_HOSTS.some((host) => url.startsWith(`https://${host}/`))

export function responsiveImage(url: string, width: number, height?: number): ResponsiveImage {
  if (!isReferenceImage(url)) return { src: sizedImage(url, width, height) }
  const optimized = (w: number) => `${REFERENCE_OPTIMIZER}?url=${encodeURIComponent(url)}&w=${w}&q=75`
  const fallback = OPTIMIZER_WIDTHS.find((w) => w >= width) ?? 2048
  return {
    src: optimized(fallback),
    srcSet: OPTIMIZER_WIDTHS.map((w) => `${optimized(w)} ${w}w`).join(', '),
  }
}

export function productImage(url: string, width: number): ResponsiveImage {
  const prefix = `${REFERENCE_STORAGE}/images/`
  if (!url.startsWith(prefix)) return { src: sizedImage(url, width, width) }
  const file = url.slice(prefix.length)
  const resized = (size: number) => `${REFERENCE_STORAGE}/${size}/images/${file}`
  // bản 100px chỉ có với ảnh màu, ảnh thư viện nhỏ nhất là 350px
  if (width <= 350) return { src: resized(350) }
  return { src: resized(350), srcSet: `${resized(350)} 350w, ${resized(1000)} 1000w` }
}

