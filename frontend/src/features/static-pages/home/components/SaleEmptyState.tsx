import { SITE } from '@/shared/config/site'

export function SaleEmptyState({ image }: { image?: string }) {
  return (
    <div className="flex flex-col items-center justify-center px-4 py-20 text-center">
      {image ? (
        <img src={image} alt="" loading="lazy" className="size-60 object-contain" />
      ) : (
        <SaleIllustration className="size-60" />
      )}
      <p className="mt-2 text-sm font-bold">Chương trình Sale off sắp diễn ra!</p>
      <p className="mt-1 max-w-[420px] text-xs leading-[19.2px] text-[#434343]">
        Hãy theo dõi {SITE.brandName} để không bỏ lỡ những ưu đãi hấp dẫn nhất trong thời gian tới nhé!
      </p>
    </div>
  )
}

function SaleIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 240" className={className} aria-hidden="true">
      <circle cx="120" cy="122" r="92" fill="#f6f6f6" />
      <ellipse cx="120" cy="204" rx="62" ry="7" fill="#ececec" />
      <path d="M96 100V80a24 24 0 0 1 48 0v20" fill="none" stroke="#202020" strokeWidth="3" strokeLinecap="round" />
      <path d="M70 92h100l-8 106H78L70 92Z" fill="#fff" stroke="#202020" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="96" cy="104" r="3.5" fill="#202020" />
      <circle cx="144" cy="104" r="3.5" fill="#202020" />
      <g transform="rotate(-12 150 146)">
        <path d="M122 132h44l12 14-12 14h-44a4 4 0 0 1-4-4v-20a4 4 0 0 1 4-4Z" fill="#ff5f67" />
        <circle cx="165" cy="146" r="3" fill="#fff" />
        <text x="141" y="151" textAnchor="middle" fontSize="13" fontWeight="700" fill="#fff" fontFamily="Poppins, sans-serif">
          SALE
        </text>
      </g>
      <circle cx="66" cy="66" r="19" fill="#fff" stroke="#202020" strokeWidth="3" />
      <path d="M66 56v10l7 5" fill="none" stroke="#202020" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M186 60v12M180 66h12" stroke="#ff5f67" strokeWidth="3" strokeLinecap="round" />
      <path d="M196 100v8M192 104h8" stroke="#202020" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M44 128v8M40 132h8" stroke="#202020" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  )
}
