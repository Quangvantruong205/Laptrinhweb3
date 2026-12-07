import { SITE } from '@/shared/config/site'
import { cn } from '@/shared/utils/cn'
import { ArtButton, ArtImage, type ArtProps } from './ArtPrimitives'
import { cq } from './cq'

const WEEKEND_PHOTOS = [
  '1515886657613-9f3515b0c78f',
  '1529139574466-a303027c1d8b',
  '1495385794356-15371f348c31',
  '1598554747436-c9293d6a588f',
]

export function WeekendArt({ variant }: ArtProps) {
  const m = variant === 'mobile'
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#e9e4dc] select-none">
      <div className={cn('absolute inset-0 grid', m ? 'grid-cols-2 grid-rows-2' : 'grid-cols-4')} style={{ gap: cq(m ? 1 : 0.4) }}>
        {WEEKEND_PHOTOS.map((id) => (
          <div key={id} className="relative overflow-hidden">
            <ArtImage id={id} width={m ? 500 : 600} position="50% 30%" />
          </div>
        ))}
      </div>
      <div className="absolute inset-0 bg-black/10" />

      <div
        className="absolute top-1/2 left-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center bg-white/92 text-center"
        style={{
          padding: m ? `${cq(5)} ${cq(7)}` : `${cq(2.2)} ${cq(4.4)}`,
          boxShadow: '0 10px 40px rgba(0,0,0,0.12)',
        }}
      >
        <span className="font-semibold tracking-[0.3em] text-[#8a7f73]" style={{ fontSize: cq(m ? 2.6 : 0.95) }}>
          NEW COLLECTION
        </span>
        <span
          className="font-extrabold whitespace-nowrap text-[#1c1c1c]"
          style={{ fontSize: cq(m ? 7 : 3.6), lineHeight: 1.1, letterSpacing: '0.04em', marginTop: cq(m ? 1.4 : 0.5) }}
        >
          WEEKEND VIBES
        </span>
        <span className="text-[#5b5249]" style={{ fontSize: cq(m ? 3.2 : 1.2), marginTop: cq(m ? 1.2 : 0.5) }}>
          Bộ sưu tập dạo phố cuối tuần
        </span>
        <ArtButton
          className="bg-[#1c1c1c] text-white"
          style={{
            fontSize: cq(m ? 3 : 1.05),
            padding: m ? `${cq(2)} ${cq(5)}` : `${cq(0.8)} ${cq(2.4)}`,
            marginTop: cq(m ? 3.5 : 1.5),
          }}
        >
          Mua ngay
        </ArtButton>
      </div>
    </div>
  )
}

const TIERS = [
  { label: 'Silver', background: '#e5e7eb', color: '#374151' },
  { label: 'Gold', background: '#f3e3b5', color: '#7a5b12' },
  { label: 'Diamond', background: '#dbeafe', color: '#1e40af' },
]

export function MembershipArt({ variant }: ArtProps) {
  const m = variant === 'mobile'
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#eceef0] select-none">
      <div
        className="absolute overflow-hidden"
        style={m ? { left: 0, top: 0, width: '100%', height: cq(42) } : { left: 0, top: 0, bottom: 0, width: '52%' }}
      >
        <ArtImage id="1441986300917-64674bd600d8" width={m ? 800 : 1100} />
      </div>

      <div
        className="absolute flex flex-col items-start"
        style={
          m
            ? { left: cq(6), right: cq(6), top: cq(47) }
            : { left: cq(58), right: cq(5), top: '50%', transform: 'translateY(-50%)' }
        }
      >
        <span className="font-semibold tracking-[0.35em] text-[#6b7280]" style={{ fontSize: cq(m ? 2.6 : 1.05) }}>
          MEMBERSHIP
        </span>
        <span
          className="font-bold text-[#111]"
          style={{ fontSize: cq(m ? 6.6 : 3.3), lineHeight: 1.15, marginTop: cq(m ? 1.2 : 0.6) }}
        >
          Đặc quyền thành viên {SITE.brandName}
        </span>
        <span
          className="text-[#4b5563]"
          style={{
            fontSize: cq(m ? 3.2 : 1.2),
            lineHeight: 1.45,
            marginTop: cq(m ? 1.5 : 1),
            maxWidth: m ? undefined : cq(32),
          }}
        >
          Tích điểm cho mỗi đơn hàng, nhận quà sinh nhật và ưu đãi đến 15% khi thăng hạng.
        </span>
        <div className="flex" style={{ gap: cq(m ? 1.6 : 0.7), marginTop: cq(m ? 3 : 1.6) }}>
          {TIERS.map((tier) => (
            <span
              key={tier.label}
              className="rounded-full font-semibold"
              style={{
                background: tier.background,
                color: tier.color,
                fontSize: cq(m ? 2.8 : 0.95),
                padding: m ? `${cq(1)} ${cq(3)}` : `${cq(0.4)} ${cq(1.3)}`,
              }}
            >
              {tier.label}
            </span>
          ))}
        </div>
        <ArtButton
          className="bg-[#111] text-white"
          style={{
            fontSize: cq(m ? 3 : 1.05),
            padding: m ? `${cq(2)} ${cq(5)}` : `${cq(0.8)} ${cq(2.4)}`,
            marginTop: cq(m ? 4 : 2),
          }}
        >
          Tìm hiểu thêm
        </ArtButton>
      </div>
    </div>
  )
}

const BEST_PHOTOS = ['1612336307429-8a898d10e223', '1550639525-c97d455acf70', '1554412933-514a83d2f3c8']

export function BestSellerArt({ variant }: ArtProps) {
  const m = variant === 'mobile'
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#1b1b1b] select-none">
      {BEST_PHOTOS.map((id, i) => {
        const box = m
          ? { left: cq(6 + i * 30), top: cq(i === 1 ? 4 : 8), width: cq(28), height: cq(48) }
          : { left: cq(46.5 + i * 16.6), top: cq(i === 1 ? 3.6 : 7), width: cq(15), height: cq(31) }
        const radius = cq(m ? 14 : 7.5)
        return (
          <div
            key={id}
            className="absolute overflow-hidden"
            style={{ ...box, borderRadius: `${radius} ${radius} ${cq(0.4)} ${cq(0.4)}` }}
          >
            <ArtImage id={id} width={m ? 400 : 500} position="50% 25%" />
          </div>
        )
      })}

      <div
        className="absolute flex flex-col items-start text-white"
        style={
          m
            ? { left: cq(6), right: cq(6), top: cq(60) }
            : { left: cq(6), top: '50%', transform: 'translateY(-50%)' }
        }
      >
        <span className="font-semibold tracking-[0.3em] text-white/60" style={{ fontSize: cq(m ? 2.6 : 1.05) }}>
          TOP YÊU THÍCH
        </span>
        <span className="font-extrabold" style={{ fontSize: cq(m ? 9 : 6.4), lineHeight: 0.98, marginTop: cq(m ? 1.2 : 0.8) }}>
          {m ? (
            'BEST SELLER'
          ) : (
            <>
              BEST
              <br />
              SELLER
            </>
          )}
        </span>
        <span className="text-white/75" style={{ fontSize: cq(m ? 3.2 : 1.25), marginTop: cq(m ? 1.5 : 1.2) }}>
          Những thiết kế được săn đón nhiều nhất tuần
        </span>
        <ArtButton
          className="bg-white text-[#1b1b1b]"
          style={{
            fontSize: cq(m ? 3 : 1.05),
            padding: m ? `${cq(2)} ${cq(5)}` : `${cq(0.8)} ${cq(2.4)}`,
            marginTop: cq(m ? 3.5 : 2.2),
          }}
        >
          Xem ngay
        </ArtButton>
      </div>
    </div>
  )
}

export function DressArt({ variant }: ArtProps) {
  const m = variant === 'mobile'
  const photos = m
    ? [
        { id: '1572804013309-59a88b7e92f1', box: { left: cq(6), top: cq(6), width: cq(50), height: cq(50) } },
        { id: '1566174053879-31528523f8ae', box: { left: cq(58), top: cq(6), width: cq(36), height: cq(24) } },
        { id: '1542295669297-4d352b042bca', box: { left: cq(58), top: cq(32), width: cq(36), height: cq(24) } },
      ]
    : [
        { id: '1572804013309-59a88b7e92f1', box: { left: cq(46), top: cq(6), width: cq(24), height: cq(44.25) } },
        { id: '1566174053879-31528523f8ae', box: { left: cq(72), top: cq(6), width: cq(22), height: cq(21.1) } },
        { id: '1542295669297-4d352b042bca', box: { left: cq(72), top: cq(29.15), width: cq(22), height: cq(21.1) } },
      ]

  return (
    <div className="absolute inset-0 overflow-hidden bg-[#f4e6df] select-none">
      {photos.map((photo) => (
        <div
          key={photo.id}
          className="absolute overflow-hidden"
          style={{ ...photo.box, borderRadius: cq(m ? 1.2 : 0.5) }}
        >
          <ArtImage id={photo.id} width={m ? 600 : 800} position="50% 30%" />
        </div>
      ))}

      <div
        className="absolute flex flex-col items-start"
        style={
          m
            ? { left: cq(6), right: cq(6), top: cq(60) }
            : { left: cq(7), top: '50%', transform: 'translateY(-50%)' }
        }
      >
        <span className="font-script leading-none" style={{ color: '#b0544f', fontSize: cq(9) }}>
          Dress
        </span>
        <span
          className="font-extrabold text-[#201a18]"
          style={{ fontSize: cq(m ? 10 : 6.8), lineHeight: 1, marginTop: cq(m ? -1 : -1.2) }}
        >
          ĐẦM NỮ
        </span>
        {!m && (
          <span className="text-[#5e5450]" style={{ fontSize: cq(1.6), marginTop: cq(1.4) }}>
            Dịu dàng · Nữ tính · Cho mọi khoảnh khắc
          </span>
        )}
        <ArtButton
          className="bg-[#201a18] text-white"
          style={{
            fontSize: cq(m ? 3.2 : 1.4),
            padding: m ? `${cq(2.2)} ${cq(5.5)}` : `${cq(1.1)} ${cq(2.8)}`,
            marginTop: cq(m ? 3.5 : 2.6),
          }}
        >
          Khám phá ngay
        </ArtButton>
      </div>
    </div>
  )
}
