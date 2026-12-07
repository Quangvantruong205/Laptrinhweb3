import { QueryClientProvider } from '@tanstack/react-query'
// Import từ react-router/dom để navigate(to, { flushSync: true }) có tác dụng
import { RouterProvider } from 'react-router/dom'
import { AuthProvider } from '@/features/auth/AuthContext'
import { CartProvider } from '@/features/cart/CartContext'
import { CurrencyProvider } from '@/shared/context/CurrencyContext'
import { ToastProvider } from '@/shared/context/ToastContext'
import { queryClient } from './providers/queryClient'
import { router } from './router'

export default function App() {
  return (
    <CurrencyProvider>
      <ToastProvider>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <CartProvider>
              <RouterProvider router={router} />
            </CartProvider>
          </AuthProvider>
        </QueryClientProvider>
      </ToastProvider>
    </CurrencyProvider>
  )
}
