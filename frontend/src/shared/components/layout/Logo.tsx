import { Link } from 'react-router'
import { SITE } from '@/shared/config/site'
import { cn } from '@/shared/utils/cn'

export function Logo({ className, light = false }: { className?: string; light?: boolean }) {
  return (
    <Link
      to='/'
      aria-label={`${SITE.brandName} – về trang chủ`}
      className={cn('flex w-40 max-w-full shrink-0 items-center', className)}
    >
      <svg viewBox="0 0 160 32" className="block h-auto w-full" aria-hidden="true">
        <text
          x="0"
          y="22"
          textLength="160"
          lengthAdjust="spacingAndGlyphs"
          fontFamily="Syncopate, Poppins, sans-serif"
          fontWeight="700"
          fontSize="15"
          fill={light ? '#fff' : '#000'}
        >
          {SITE.brandName}
        </text>
      </svg>
    </Link>
  )
}
