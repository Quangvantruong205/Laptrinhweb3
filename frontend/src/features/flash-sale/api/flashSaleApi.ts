import { useQuery } from '@tanstack/react-query'
import type { Product } from '@/shared/types/product'

export interface FlashSaleItem {
  product: Product
  flashPrice: number
  quota: number
  sold: number
}

export interface FlashSaleCampaign {
  id: string
  name: string
  status: 'ACTIVE' | 'SCHEDULED'
  startsAt: string
  endsAt: string
  items: FlashSaleItem[]
}

/** Chiến dịch đang chạy hoặc sắp chạy gần nhất, `null` khi không có. */
export function getFlashSale(): Promise<FlashSaleCampaign | null> {
  // Flash Sale làm sau cùng (FS-04, FE-15); đến lúc đó coi như chưa có chiến dịch nào
  return Promise.resolve(null)
}

export const useFlashSale = () => useQuery({ queryKey: ['flash-sale'], queryFn: getFlashSale })
