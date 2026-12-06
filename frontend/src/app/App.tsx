import { HomePage } from '@/features/static-pages/home/HomePage'
import { FloatingDock } from '@/shared/components/layout/FloatingDock'
import { Footer } from '@/shared/components/layout/Footer'
import { Header } from '@/shared/components/layout/Header'
import { CurrencyProvider } from '@/shared/context/CurrencyContext'

export default function App() {
  return (
    <CurrencyProvider>
      <div className="flex min-h-dvh flex-col">
        <Header />
        <HomePage />
        <Footer />
      </div>
      <FloatingDock />
    </CurrencyProvider>
  )
}
