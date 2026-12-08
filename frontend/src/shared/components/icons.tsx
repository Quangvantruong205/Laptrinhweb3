import type { SVGProps } from 'react'

type IconProps = SVGProps<SVGSVGElement>

const stroke = {
  xmlns: 'http://www.w3.org/2000/svg',
  fill: 'none',
  stroke: 'currentColor',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const

const solid = {
  xmlns: 'http://www.w3.org/2000/svg',
  fill: 'currentColor',
  'aria-hidden': true,
} as const

export const MenuIcon = (props: IconProps) => (
  <svg viewBox="0 0 24 24" strokeWidth={1.5} {...stroke} {...props}>
    <path d="M4 6h16M4 12h16M4 18h12" />
  </svg>
)

export const SearchIcon = (props: IconProps) => (
  <svg viewBox="0 0 24 24" strokeWidth={1.5} {...stroke} {...props}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </svg>
)

export const GlobeIcon = (props: IconProps) => (
  <svg viewBox="0 0 24 24" strokeWidth={1.5} {...stroke} {...props}>
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3Z" />
  </svg>
)

export const BagIcon = (props: IconProps) => (
  <svg viewBox="0 0 24 24" strokeWidth={1.5} {...stroke} {...props}>
    <path d="M5.5 8h13l-1 12.5h-11L5.5 8Z" />
    <path d="M9 10V7a3 3 0 0 1 6 0v3" />
  </svg>
)

export const CartIcon = (props: IconProps) => (
  <svg viewBox="0 0 24 24" strokeWidth={1.6} {...stroke} {...props}>
    <path d="M2 3h3l2.5 12h11l2-9H6M8 19a1 1 0 1 0 0 2 1 1 0 0 0 0-2Zm10 0a1 1 0 1 0 0 2 1 1 0 0 0 0-2Z" />
  </svg>
)

export const UserCircleIcon = (props: IconProps) => (
  <svg viewBox="0 0 24 24" strokeWidth={1.5} {...stroke} {...props}>
    <circle cx="12" cy="12" r="9" />
    <circle cx="12" cy="10" r="3" />
    <path d="M6.2 18.4a6.8 6.8 0 0 1 11.6 0" />
  </svg>
)

export const ChevronUpSmallIcon = (props: IconProps) => (
  <svg viewBox="0 0 16 16" strokeWidth={1.5} {...stroke} {...props}>
    <path d="m4 10 4-4 4 4" />
  </svg>
)

export const ChevronDownIcon = (props: IconProps) => (
  <svg viewBox="0 0 24 24" strokeWidth={1.5} {...stroke} {...props}>
    <path d="m6 9 6 6 6-6" />
  </svg>
)

export const ChevronLeftIcon = (props: IconProps) => (
  <svg viewBox="0 0 24 24" strokeWidth={2} {...stroke} {...props}>
    <path d="M15 18L9 12L15 6" />
  </svg>
)

export const ChevronRightIcon = (props: IconProps) => (
  <svg viewBox="0 0 24 24" strokeWidth={2} {...stroke} {...props}>
    <path d="M9 18L15 12L9 6" />
  </svg>
)

export const ArrowRightIcon = (props: IconProps) => (
  <svg viewBox="0 0 24 24" strokeWidth={1} {...stroke} {...props}>
    <path d="M5 12h14M13 18l6-6M13 6l6 6" />
  </svg>
)

export const HeartIcon = ({ filled = false, ...props }: IconProps & { filled?: boolean }) => (
  <svg viewBox="0 0 24 24" strokeWidth={1.6} {...stroke} fill={filled ? 'currentColor' : 'none'} {...props}>
    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78Z" />
  </svg>
)

export const ClockIcon = (props: IconProps) => (
  <svg viewBox="0 0 24 24" strokeWidth={1.5} {...stroke} {...props}>
    <path d="M3 12a9 9 0 1 0 18.001 0A9 9 0 0 0 3 12ZM12 12h3.5M12 7v5" />
  </svg>
)

export const CloseIcon = (props: IconProps) => (
  <svg viewBox="0 0 24 24" strokeWidth={1.8} {...stroke} {...props}>
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
)

export const PhoneIcon = (props: IconProps) => (
  <svg viewBox="0 0 24 24" strokeWidth={1.7} {...stroke} {...props}>
    <path d="M5 4h3l1.6 4-2 1.3a11 11 0 0 0 7.1 7.1l1.3-2 4 1.6v3a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z" />
  </svg>
)

export const MapPinIcon = (props: IconProps) => (
  <svg viewBox="0 0 24 24" strokeWidth={1.7} {...stroke} {...props}>
    <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z" />
    <circle cx="12" cy="10" r="2.4" />
  </svg>
)

export const MessengerIcon = (props: IconProps) => (
  <svg viewBox="0 0 24 24" {...solid} {...props}>
    <path d="M12 3C6.9 3 3 6.7 3 11.4c0 2.6 1.2 4.9 3.2 6.4V21l2.9-1.6c.9.2 1.9.4 2.9.4 5.1 0 9-3.7 9-8.4S17.1 3 12 3Zm.9 11.2-2.3-2.4-4.4 2.4 4.9-5.2 2.3 2.4 4.4-2.4-4.9 5.2Z" />
  </svg>
)

export const FacebookIcon = (props: IconProps) => (
  <svg viewBox="0 0 24 24" {...solid} {...props}>
    <path d="M13.5 21v-7.5h2.6l.4-3.1h-3V8.5c0-.9.3-1.5 1.6-1.5h1.6V4.2c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.3H7.9v3.1h2.6V21h3Z" />
  </svg>
)

export const InstagramIcon = (props: IconProps) => (
  <svg viewBox="0 0 24 24" strokeWidth={1.7} {...stroke} {...props}>
    <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
    <circle cx="12" cy="12" r="3.8" />
    <circle cx="17.1" cy="6.9" r="0.9" fill="currentColor" stroke="none" />
  </svg>
)

export const TikTokIcon = (props: IconProps) => (
  <svg viewBox="0 0 24 24" {...solid} {...props}>
    <path d="M16.3 3c.3 2.1 1.6 3.5 3.7 3.7v3c-1.3.1-2.6-.3-3.7-1v5.8c0 3.3-2.4 5.5-5.4 5.5-3 0-5.3-2.3-5.3-5.2 0-3.2 2.8-5.6 6.1-5.1v3.1c-1.4-.4-3 .5-3 2 0 1.2 1 2.1 2.2 2.1 1.3 0 2.2-.9 2.2-2.5V3h3.2Z" />
  </svg>
)

export const StoreIcon = (props: IconProps) => (
  <svg viewBox="0 0 24 24" strokeWidth={1.7} {...stroke} {...props}>
    <path d="M4 9h16l-1.2 11H5.2L4 9Z" />
    <path d="M8.5 11.5V8a3.5 3.5 0 0 1 7 0v3.5" />
    <path d="M9.6 16.8c.5.6 1.4 1 2.4 1 1.3 0 2.2-.6 2.2-1.5 0-2-4.4-1.1-4.4-3 0-.8.9-1.4 2.1-1.4.9 0 1.6.3 2 .8" />
  </svg>
)

export const ArrowLeftIcon = (props: IconProps) => (
  <svg viewBox="0 0 24 24" strokeWidth={1.5} {...stroke} {...props}>
    <path d="M19 12H5M11 18l-6-6M11 6l-6 6" />
  </svg>
)

export const MinusIcon = (props: IconProps) => (
  <svg viewBox="0 0 24 24" strokeWidth={1.5} {...stroke} {...props}>
    <path d="M5 12h14" />
  </svg>
)

export const PlusIcon = (props: IconProps) => (
  <svg viewBox="0 0 24 24" strokeWidth={1.5} {...stroke} {...props}>
    <path d="M12 5v14M5 12h14" />
  </svg>
)

export const CheckIcon = (props: IconProps) => (
  <svg viewBox="0 0 24 24" strokeWidth={2} {...stroke} {...props}>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </svg>
)

export const CheckCircleIcon = ({ checked = false, ...props }: IconProps & { checked?: boolean }) => (
  <svg viewBox="0 0 24 24" strokeWidth={1.5} {...stroke} {...props}>
    <circle cx="12" cy="12" r="9" fill={checked ? 'currentColor' : 'none'} />
    <path d="m8 12.2 2.8 2.8L16.2 9.6" stroke={checked ? '#fff' : 'currentColor'} />
  </svg>
)

export const SortIcon = (props: IconProps) => (
  <svg viewBox="0 0 24 24" strokeWidth={1.5} {...stroke} {...props}>
    <path d="M4 7h10M4 12h7M4 17h4M17 5v14M14 16l3 3 3-3" />
  </svg>
)

export const ZoomIcon = (props: IconProps) => (
  <svg viewBox="0 0 24 24" strokeWidth={1.5} {...stroke} {...props}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5M11 8v6M8 11h6" />
  </svg>
)

export const LinkIcon = (props: IconProps) => (
  <svg viewBox="0 0 24 24" strokeWidth={1.5} {...stroke} {...props}>
    <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
  </svg>
)

export const ListIcon = (props: IconProps) => (
  <svg viewBox="0 0 24 24" strokeWidth={1.5} {...stroke} {...props}>
    <path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" />
  </svg>
)

export const EyeIcon = ({ off = false, ...props }: IconProps & { off?: boolean }) => (
  <svg viewBox="0 0 24 24" strokeWidth={1.5} {...stroke} {...props}>
    <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
    <circle cx="12" cy="12" r="3" />
    {off && <path d="M4 4l16 16" />}
  </svg>
)

export const PackageIcon = (props: IconProps) => (
  <svg viewBox="0 0 24 24" strokeWidth={1.5} {...stroke} {...props}>
    <path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5v-9Z" />
    <path d="M3.5 7.5 12 12l8.5-4.5M12 12v9M7.8 5.3l8.4 4.5" />
  </svg>
)

export const LogoutIcon = (props: IconProps) => (
  <svg viewBox="0 0 24 24" strokeWidth={1.5} {...stroke} {...props}>
    <path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 16l-4-4 4-4M6 12h10" />
  </svg>
)

export const BoltIcon = (props: IconProps) => (
  <svg viewBox="0 0 24 24" {...solid} {...props}>
    <path d="M13.5 2 4 13.5h6.5L9.5 22 20 9.5h-6.6L13.5 2Z" />
  </svg>
)

export const SaleTagIcon = (props: IconProps) => (
  <svg viewBox="0 0 32 32" aria-hidden="true" {...props}>
    <rect x="2" y="2" width="28" height="28" rx="6" fill="#e1251b" />
    <path d="m11 21 10-10" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
    <circle cx="12" cy="12" r="2.2" fill="#fff" />
    <circle cx="20" cy="20" r="2.2" fill="#fff" />
  </svg>
)

export const GridIcon = (props: IconProps) => (
  <svg viewBox="0 0 24 24" strokeWidth={1.5} {...stroke} {...props}>
    <rect x="4" y="4" width="6.5" height="6.5" rx="1.5" />
    <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" />
    <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" />
    <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" />
  </svg>
)

export const FolderIcon = (props: IconProps) => (
  <svg viewBox="0 0 24 24" strokeWidth={1.5} {...stroke} {...props}>
    <path d="M3.5 7a2 2 0 0 1 2-2h4l2 2.5h7a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2V7Z" />
  </svg>
)

export const LayersIcon = (props: IconProps) => (
  <svg viewBox="0 0 24 24" strokeWidth={1.5} {...stroke} {...props}>
    <path d="m12 3.5 8.5 4.5-8.5 4.5L3.5 8 12 3.5Z" />
    <path d="m3.5 12 8.5 4.5 8.5-4.5M3.5 16l8.5 4.5 8.5-4.5" />
  </svg>
)

export const UsersIcon = (props: IconProps) => (
  <svg viewBox="0 0 24 24" strokeWidth={1.5} {...stroke} {...props}>
    <circle cx="9" cy="8.5" r="3.5" />
    <path d="M2.5 19.5a6.5 6.5 0 0 1 13 0M16 5.2a3.5 3.5 0 0 1 0 6.6M18.5 14.2a6.5 6.5 0 0 1 3 5.3" />
  </svg>
)

export const PencilIcon = (props: IconProps) => (
  <svg viewBox="0 0 24 24" strokeWidth={1.5} {...stroke} {...props}>
    <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4ZM13.5 6.5l4 4" />
  </svg>
)

export const TrashIcon = (props: IconProps) => (
  <svg viewBox="0 0 24 24" strokeWidth={1.5} {...stroke} {...props}>
    <path d="M4 7h16M9.5 7V4.5h5V7M6 7l1 13h10l1-13M10 11v5.5M14 11v5.5" />
  </svg>
)

export const LockIcon = ({ open = false, ...props }: IconProps & { open?: boolean }) => (
  <svg viewBox="0 0 24 24" strokeWidth={1.5} {...stroke} {...props}>
    <rect x="5" y="10.5" width="14" height="10" rx="2" />
    <path d={open ? 'M8 10.5V7.5a4 4 0 0 1 7.7-1.5' : 'M8 10.5V7.5a4 4 0 0 1 8 0v3'} />
  </svg>
)
