import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { ProductColor, ProductVariant } from '@/shared/types/product'
import { readJSON, writeJSON } from '@/shared/utils/storage'
import { findVariant, MAX_QUANTITY } from './quantity'

export interface CartItem {
  /** Id biến thể: mỗi biến thể một dòng trong giỏ. */
  key: string
  variantId: string
  slug: string
  name: string
  image: string
  price: number
  originalPrice: number
  color?: string
  size?: string
  quantity: number
  selected: boolean
  colors: ProductColor[]
  sizes: string[]
  variants: ProductVariant[]
}

export type NewCartItem = Omit<CartItem, 'key' | 'quantity' | 'selected'>

interface CartContextValue {
  items: CartItem[]
  count: number
  add: (item: NewCartItem, quantity: number, options?: { only?: boolean }) => void
  setQuantity: (key: string, quantity: number) => void
  changeVariant: (key: string, change: { color?: string; size?: string }) => void
  remove: (key: string) => void
  toggle: (key: string) => void
  toggleAll: (selected: boolean) => void
  removeSelected: () => void
}

// Giỏ v1 chứa sản phẩm mẫu không có id biến thể nên không đặt hàng được
const STORAGE_KEY = 'fs-cart-v2'

const clampQuantity = (quantity: number) => Math.max(1, Math.min(quantity, MAX_QUANTITY))

function merge(items: CartItem[], next: CartItem): CartItem[] {
  const existing = items.find((i) => i.key === next.key)
  if (!existing) return [...items, next]
  return items.map((i) => (i.key === next.key ? { ...i, quantity: clampQuantity(i.quantity + next.quantity), selected: true } : i))
}

const CartContext = createContext<CartContextValue | null>(null)

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => readJSON<CartItem[]>(STORAGE_KEY, []))

  useEffect(() => writeJSON(STORAGE_KEY, items), [items])

  const add = useCallback<CartContextValue['add']>((item, quantity, options) => {
    const next: CartItem = { ...item, key: item.variantId, quantity, selected: true }
    setItems((list) => merge(options?.only ? list.map((i) => ({ ...i, selected: false })) : list, next))
  }, [])

  const setQuantity = useCallback((key: string, quantity: number) => {
    setItems((list) => list.map((i) => (i.key === key ? { ...i, quantity: clampQuantity(quantity) } : i)))
  }, [])

  const changeVariant = useCallback((key: string, change: { color?: string; size?: string }) => {
    setItems((list) => {
      const item = list.find((i) => i.key === key)
      if (!item) return list
      const color = change.color ?? item.color
      // Màu mới có thể không có size đang chọn: lấy size đầu tiên của màu đó
      const variant =
        findVariant(item.variants, color, change.size ?? item.size) ??
        (change.color ? item.variants.find((v) => v.color === change.color) : undefined)
      if (!variant) return list
      const updated: CartItem = {
        ...item,
        key: variant.id,
        variantId: variant.id,
        color: item.colors.length > 0 ? variant.color : undefined,
        size: item.sizes.length > 0 ? variant.size : undefined,
        price: variant.price,
        originalPrice: variant.originalPrice,
        image: item.colors.find((c) => c.name === variant.color)?.image ?? item.image,
      }
      const duplicate = list.some((i) => i.key === updated.key && i.key !== key)
      if (!duplicate) return list.map((i) => (i.key === key ? updated : i))
      return merge(
        list.filter((i) => i.key !== key),
        updated,
      )
    })
  }, [])

  const remove = useCallback((key: string) => setItems((list) => list.filter((i) => i.key !== key)), [])
  const toggle = useCallback(
    (key: string) => setItems((list) => list.map((i) => (i.key === key ? { ...i, selected: !i.selected } : i))),
    [],
  )
  const toggleAll = useCallback((selected: boolean) => setItems((list) => list.map((i) => ({ ...i, selected }))), [])
  const removeSelected = useCallback(() => setItems((list) => list.filter((i) => !i.selected)), [])

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      count: items.reduce((sum, i) => sum + i.quantity, 0),
      add,
      setQuantity,
      changeVariant,
      remove,
      toggle,
      toggleAll,
      removeSelected,
    }),
    [items, add, setQuantity, changeVariant, remove, toggle, toggleAll, removeSelected],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext)
  if (!context) throw new Error('useCart phải được dùng bên trong <CartProvider>')
  return context
}
