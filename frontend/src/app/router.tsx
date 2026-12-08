import type { ComponentType } from 'react'
import { createBrowserRouter } from 'react-router'
import { RequireAdmin } from '@/features/admin/RequireAdmin'
import { RequireAuth } from '@/features/auth/RequireAuth'
import { HomePage } from '@/features/static-pages/home/HomePage'
import { NotFoundPage } from '@/features/static-pages/NotFoundPage'
import { RootLayout } from './layouts/RootLayout'

function lazyPage<M>(load: () => Promise<M>, pick: (module: M) => ComponentType) {
  return async () => ({ Component: pick(await load()) })
}

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    errorElement: <NotFoundPage />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'products', lazy: lazyPage(() => import('@/features/catalog/pages/ProductListPage'), (m) => m.ProductListPage) },
      { path: 'products/:slug', lazy: lazyPage(() => import('@/features/product-detail/ProductDetailPage'), (m) => m.ProductDetailPage) },
      { path: 'collections', lazy: lazyPage(() => import('@/features/catalog/pages/CollectionsPage'), (m) => m.CollectionsPage) },
      { path: 'collections/:slug', lazy: lazyPage(() => import('@/features/catalog/pages/CollectionDetailPage'), (m) => m.CollectionDetailPage) },
      { path: 'sale', lazy: lazyPage(() => import('@/features/catalog/pages/SalePage'), (m) => m.SalePage) },
      { path: 'search', lazy: lazyPage(() => import('@/features/catalog/pages/SearchPage'), (m) => m.SearchPage) },
      { path: 'cart', lazy: lazyPage(() => import('@/features/cart/CartPage'), (m) => m.CartPage) },
      { path: 'order-success/:code', lazy: lazyPage(() => import('@/features/checkout/OrderSuccessPage'), (m) => m.OrderSuccessPage) },
      { path: 'login', lazy: lazyPage(() => import('@/features/auth/LoginPage'), (m) => m.LoginPage) },
      { path: 'register', lazy: lazyPage(() => import('@/features/auth/RegisterPage'), (m) => m.RegisterPage) },
      {
        element: <RequireAuth />,
        children: [
          { path: 'checkout', lazy: lazyPage(() => import('@/features/checkout/CheckoutPage'), (m) => m.CheckoutPage) },
          { path: 'account', lazy: lazyPage(() => import('@/features/account/AccountPage'), (m) => m.AccountPage) },
        ],
      },
      { path: 'blog', lazy: lazyPage(() => import('@/features/static-pages/blog/BlogListPage'), (m) => m.BlogListPage) },
      { path: 'blog/:slug', lazy: lazyPage(() => import('@/features/static-pages/blog/BlogPostPage'), (m) => m.BlogPostPage) },
      { path: 'about-us', lazy: lazyPage(() => import('@/features/static-pages/about/AboutPage'), (m) => m.AboutPage) },
      { path: 'membership', lazy: lazyPage(() => import('@/features/static-pages/membership/MembershipPage'), (m) => m.MembershipPage) },
      { path: 'branches', lazy: lazyPage(() => import('@/features/static-pages/branches/BranchesPage'), (m) => m.BranchesPage) },
      { path: 'careers', lazy: lazyPage(() => import('@/features/static-pages/careers/CareersPage'), (m) => m.CareersPage) },
      { path: 'faq', lazy: lazyPage(() => import('@/features/static-pages/faq/FaqPage'), (m) => m.FaqPage) },
      { path: 'policies/:slug', lazy: lazyPage(() => import('@/features/static-pages/policies/PolicyPage'), (m) => m.PolicyPage) },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  {
    path: 'admin',
    element: <RequireAdmin />,
    errorElement: <NotFoundPage />,
    children: [
      {
        lazy: lazyPage(() => import('@/features/admin/AdminLayout'), (m) => m.AdminLayout),
        children: [
          { index: true, lazy: lazyPage(() => import('@/features/admin/dashboard/AdminHomePage'), (m) => m.AdminHomePage) },
          { path: 'products', lazy: lazyPage(() => import('@/features/admin/products/ProductListPage'), (m) => m.ProductListPage) },
          { path: 'products/new', lazy: lazyPage(() => import('@/features/admin/products/ProductCreatePage'), (m) => m.ProductCreatePage) },
          { path: 'products/:productId', lazy: lazyPage(() => import('@/features/admin/products/ProductEditPage'), (m) => m.ProductEditPage) },
          { path: 'categories', lazy: lazyPage(() => import('@/features/admin/products/CategoriesPage'), (m) => m.CategoriesPage) },
          { path: 'collections', lazy: lazyPage(() => import('@/features/admin/products/CollectionsPage'), (m) => m.CollectionsPage) },
          { path: 'users', lazy: lazyPage(() => import('@/features/admin/users/UsersPage'), (m) => m.UsersPage) },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
])
