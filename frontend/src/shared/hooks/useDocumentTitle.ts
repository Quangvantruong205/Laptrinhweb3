import { useEffect } from 'react'
import { SITE } from '@/shared/config/site'

export function useDocumentTitle(title?: string) {
  useEffect(() => {
    const previous = document.title
    document.title = title ? `${title} | ${SITE.brandName}` : SITE.brandName
    // Trang không đặt tiêu đề riêng (như trang chủ) sẽ lấy lại tiêu đề trước đó
    return () => {
      document.title = previous
    }
  }, [title])
}
