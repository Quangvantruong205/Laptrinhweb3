import { useState, type ImgHTMLAttributes } from 'react'
import { productImage } from '@/shared/utils/image'

type ProductImageProps = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'srcSet' | 'onError'> & {
  url: string
  width: number
}

/** Máy chủ ảnh không có bản thu nhỏ cho mọi ảnh, nên khi tải lỗi thì dùng ảnh gốc. */
export function ProductImage({ url, width, alt = '', ...props }: ProductImageProps) {
  const [failedUrl, setFailedUrl] = useState<string>()
  const image = failedUrl === url ? { src: url } : productImage(url, width)
  return <img {...props} alt={alt} src={image.src} srcSet={image.srcSet} onError={() => setFailedUrl(url)} />
}
