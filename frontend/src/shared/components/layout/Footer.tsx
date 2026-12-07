import { Link } from 'react-router'
import { useState, type ReactNode } from 'react'
import {
  FOOTER_COLUMNS,
  REFERENCE_PAYMENT_ICONS,
  SITE,
  SOCIAL_LINKS,
  toTel,
  USE_REFERENCE_IMAGES,
} from '@/shared/config/site'
import { cn } from '@/shared/utils/cn'
import { ChevronDownIcon, FacebookIcon, InstagramIcon, StoreIcon, TikTokIcon } from '../icons'
import { Logo } from './Logo'

const SOCIAL_ICONS = {
  facebook: FacebookIcon,
  instagram: InstagramIcon,
  tiktok: TikTokIcon,
  shop: StoreIcon,
} as const

export function Footer() {
  return (
    <footer className="bg-white">
      <DesktopFooter />
      <MobileFooter />
    </footer>
  )
}

function DesktopFooter() {
  return (
    <div className="hidden px-11 pt-[46px] pb-5 lg:block">
      <div className="flex flex-wrap">
        <div className="w-5/12 shrink-0 pr-4">
          <Logo className="h-8" />
          <ContactLines className="mt-6" />
          <SocialLinks className="mt-2" />
          <PaymentMethods className="mt-4" />
        </div>

        <div className="flex w-7/12 min-w-max justify-between gap-6">
          {FOOTER_COLUMNS.map((column) => (
            <div key={column.title}>
              <h4 className="text-sm font-bold">{column.title}</h4>
              <ul className="mt-6 flex flex-col gap-2">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <Link to={link.href} className="text-sm text-black hover:underline">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-[60px] pt-2 text-xs leading-[19.2px]">
        <p className="font-semibold uppercase">Bản mô phỏng giao diện - đồ án môn học</p>
        <p className="text-[#434343]">{SITE.demoNotice}</p>
      </div>
    </div>
  )
}

function MobileFooter() {
  const [open, setOpen] = useState<string | null>(null)

  const sections: { key: string; title: string; content: ReactNode }[] = [
    { key: 'contact', title: 'Thông tin liên hệ', content: <ContactLines className="gap-3 text-[#6d6d6d]" /> },
    ...FOOTER_COLUMNS.map((column) => ({
      key: column.title,
      title: column.title === 'Hệ thống chi nhánh' ? 'Hệ thống cửa hàng' : column.title,
      content: (
        <ul className="flex flex-col gap-3">
          {column.links.map((link) => (
            <li key={link.label}>
              <Link to={link.href} className="text-sm text-[#6d6d6d]">
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      ),
    })),
  ]

  return (
    <div className="px-4 py-6 lg:hidden">
      <div className="pb-6">
        {sections.map((section) => {
          const isOpen = open === section.key
          return (
            <div key={section.key}>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpen(isOpen ? null : section.key)}
                className="flex h-8 w-full items-center justify-between rounded-lg text-left text-sm text-[#141414] uppercase"
              >
                {section.title}
                <ChevronDownIcon className={cn('size-6 transition-transform duration-200', isOpen && 'rotate-180')} />
              </button>
              {isOpen && <div className="pt-2 pb-3">{section.content}</div>}
            </div>
          )
        })}
        <SocialLinks />
        <PaymentMethods className="mt-4" rowClassName="mt-2" />
      </div>

      <div className="pt-6">
        <Logo className="h-8" />
        <div className="mt-6 flex flex-col gap-2 text-sm leading-5">
          <p className="font-bold uppercase">Đồ án môn học</p>
          <p>{SITE.contact.address}</p>
          <p>Lập trình Web 3 - Nhóm 8</p>
          <p>{SITE.imageCredit}</p>
        </div>
      </div>
    </div>
  )
}

function ContactLines({ className }: { className?: string }) {
  const { address, email, customerCare, sales } = SITE.contact
  return (
    <ul className={cn('flex flex-col gap-2 text-sm leading-5', className)}>
      <li>{address}</li>
      <li>
        <strong>Email:</strong>
        <a href={`mailto:${email}`} className="pl-1 hover:underline">
          {email}
        </a>
      </li>
      <li>
        <strong>Chăm sóc khách hàng:</strong>{' '}
        <a href={toTel(customerCare)} className="hover:underline">
          {customerCare}
        </a>
      </li>
      <li>
        <strong>Tư vấn bán hàng:</strong>{' '}
        <a href={toTel(sales)} className="hover:underline">
          {sales}
        </a>
      </li>
    </ul>
  )
}

function SocialLinks({ className }: { className?: string }) {
  return (
    <div className={cn('flex h-8 items-center gap-2', className)}>
      {SOCIAL_LINKS.map((social) => {
        const Icon = SOCIAL_ICONS[social.key]
        return (
          <a
            key={social.key}
            href={social.href}
            aria-label={social.label}
            className="grid place-items-center text-black transition-opacity hover:opacity-60"
          >
            <Icon className="size-5" />
          </a>
        )
      })}
    </div>
  )
}

function PaymentMethods({ className, rowClassName }: { className?: string; rowClassName?: string }) {
  return (
    <div className={className}>
      <p className="text-xs leading-[19.2px] font-bold">Phương thức thanh toán được chấp nhận</p>
      <div className={cn('flex gap-3', rowClassName)}>
        {USE_REFERENCE_IMAGES ? (
          REFERENCE_PAYMENT_ICONS.map((icon) => (
            <img
              key={icon.label}
              src={icon.src}
              alt={icon.label}
              loading="lazy"
              className="h-[30px] w-12 bg-[#f5f5f5] object-contain"
            />
          ))
        ) : (
          <>
            <PaymentBadge label="Thẻ ATM nội địa">
              <span className="text-[11px] font-extrabold tracking-wide text-[#1a4f9c]">ATM</span>
            </PaymentBadge>
            <PaymentBadge label="Thẻ Mastercard">
              <span className="flex">
                <span className="size-3.5 rounded-full bg-[#eb001b]" />
                <span className="-ml-1.5 size-3.5 rounded-full bg-[#f79e1b]/90" />
              </span>
            </PaymentBadge>
            <PaymentBadge label="Thẻ Visa">
              <span className="text-xs font-extrabold tracking-tight text-[#1a1f71] italic">VISA</span>
            </PaymentBadge>
          </>
        )}
      </div>
    </div>
  )
}

function PaymentBadge({ label, children }: { label: string; children: ReactNode }) {
  return (
    <span role="img" aria-label={label} className="grid h-[30px] w-12 place-items-center rounded bg-[#f5f5f5]">
      {children}
    </span>
  )
}
