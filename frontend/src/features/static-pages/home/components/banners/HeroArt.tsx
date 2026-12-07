import { ArtButton, ArtImage, BrandMark, type ArtProps } from './ArtPrimitives'
import { cq } from './cq'

const FREESHIP_BG = '#dfe6ec'

export function FreeshipArt({ variant, priority }: ArtProps) {
  const m = variant === 'mobile'
  return (
    <div className="absolute inset-0 overflow-hidden select-none" style={{ background: FREESHIP_BG }}>
      <div
        className="absolute rounded-full bg-white/60"
        style={
          m
            ? { width: cq(74), height: cq(74), right: cq(-14), top: cq(20) }
            : { width: cq(31), height: cq(31), right: cq(9), top: cq(5.5) }
        }
      />
      <div className="absolute inset-y-0 right-0" style={{ width: m ? '56%' : '44%' }}>
        <ArtImage id="1544022613-e87ca75a784a" width={m ? 700 : 1100} priority={priority} position="50% 25%" />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, #dfe6ec 0%, rgba(223,230,236,0.55) 22%, rgba(223,230,236,0) 52%)',
          }}
        />
      </div>

      <BrandMark
        className="text-[#1c1c1c]"
        style={m ? { left: cq(6), top: cq(6), fontSize: cq(2.8) } : { left: cq(4), top: cq(3.2), fontSize: cq(1.05) }}
      />

      <div
        className="absolute flex flex-col items-start"
        style={m ? { left: cq(6), top: cq(15) } : { left: cq(8), top: '50%', transform: 'translateY(-50%)' }}
      >
        <span className="font-script leading-none text-maroon" style={{ fontSize: cq(m ? 13 : 6) }}>
          Hỗ trợ
        </span>
        <span
          className="font-extrabold text-white"
          style={{
            background: '#e22b33',
            fontSize: cq(m ? 5.4 : 2.4),
            padding: m ? `${cq(0.5)} ${cq(2.6)}` : `${cq(0.2)} ${cq(1.2)}`,
            marginTop: cq(m ? 2 : 0.8),
            letterSpacing: '0.04em',
            transform: 'rotate(-3deg)',
          }}
        >
          FREESHIP
        </span>
        <span
          className="font-extrabold tracking-[-0.02em] text-[#1c1c1c]"
          style={{ fontSize: cq(m ? 14.5 : 9.6), lineHeight: 1, marginTop: cq(m ? 2.4 : 1) }}
        >
          1 CHIỀU
        </span>
        <span
          className="font-bold text-maroon italic"
          style={{ fontSize: cq(m ? 6.4 : 3.4), lineHeight: 1.2, marginTop: cq(m ? 1 : 0.4) }}
        >
          KHI ĐỔI HÀNG
        </span>
        <span className="text-[#59616a]" style={{ fontSize: cq(m ? 3 : 1.05), marginTop: cq(m ? 4 : 1.6) }}>
          *Áp dụng cho mọi đơn hàng trên toàn quốc
        </span>
      </div>
    </div>
  )
}

const COLLECTION_PHOTOS = ['1485968579580-b6d095142e6e', '1618244972963-dbee1a7edc95', '1539109136881-3be0616acf4b']

export function NewCollectionArt({ variant, priority }: ArtProps) {
  const m = variant === 'mobile'
  return (
    <div className="absolute inset-0 overflow-hidden select-none" style={{ background: '#efe8df' }}>
      {COLLECTION_PHOTOS.map((id, i) => {
        const middle = i === 1
        const radius = cq(m ? 14 : 8.2)
        const box = m
          ? { left: cq(6 + i * 30), top: cq(middle ? 4 : 7), width: cq(28), height: cq(middle ? 50 : 44) }
          : { left: cq(43 + i * 17.8), top: cq(middle ? 3.5 : 6.5), width: cq(16.4), height: cq(middle ? 34.5 : 28.5) }
        return (
          <div
            key={id}
            className="absolute overflow-hidden"
            style={{ ...box, borderRadius: middle ? `${radius} ${radius} 0 0` : cq(0.4) }}
          >
            <ArtImage id={id} width={m ? 400 : 600} priority={priority} position="50% 30%" />
          </div>
        )
      })}

      <div
        className="absolute flex flex-col items-start"
        style={
          m
            ? { left: cq(6), right: cq(6), top: cq(58) }
            : { left: cq(6), top: '50%', transform: 'translateY(-50%)' }
        }
      >
        <span className="font-script leading-none" style={{ color: '#8b5e3c', fontSize: cq(m ? 8.5 : 4.2) }}>
          Thu Đông 2026
        </span>
        <span
          className="font-extrabold text-[#1f1a17]"
          style={{ fontSize: cq(m ? 8 : 4.8), lineHeight: 1.02, letterSpacing: '-0.01em', marginTop: cq(0.6) }}
        >
          {m ? (
            'NEW COLLECTION'
          ) : (
            <>
              NEW
              <br />
              COLLECTION
            </>
          )}
        </span>
        <span className="text-[#5e544c]" style={{ fontSize: cq(m ? 3.2 : 1.25), marginTop: cq(1.2) }}>
          Ấm áp · Thanh lịch · Tinh tế
        </span>
        <ArtButton
          className="bg-[#1f1a17] text-white"
          style={{
            fontSize: cq(m ? 3 : 1.05),
            padding: m ? `${cq(2)} ${cq(5)}` : `${cq(0.9)} ${cq(2.2)}`,
            marginTop: cq(m ? 3 : 2.2),
          }}
        >
          Khám phá ngay
        </ArtButton>
      </div>
    </div>
  )
}

const VOUCHER_BG = '#f6e0e2'
const VOUCHER_ACCENT = '#b3364a'

export function VoucherArt({ variant, priority }: ArtProps) {
  const m = variant === 'mobile'
  const dash = `${cq(m ? 0.45 : 0.18)} dashed ${VOUCHER_ACCENT}`
  const notch = { width: cq(m ? 4 : 1.8), height: cq(m ? 4 : 1.8), background: VOUCHER_BG }

  return (
    <div className="absolute inset-0 overflow-hidden select-none" style={{ background: VOUCHER_BG }}>
      <div className="absolute inset-y-0 left-0" style={{ width: m ? '46%' : '40%' }}>
        <ArtImage id="1596783074918-c84cb06531ca" width={m ? 600 : 1000} priority={priority} position="50% 30%" />
        <div
          className="absolute inset-0"
          style={{ background: 'linear-gradient(270deg, #f6e0e2 0%, rgba(246,224,226,0) 28%)' }}
        />
      </div>

      <div
        className="absolute flex flex-col items-center text-center"
        style={{ left: cq(m ? 48 : 44), right: cq(4), top: '50%', transform: 'translateY(-50%)' }}
      >
        <span className="font-script leading-none" style={{ color: VOUCHER_ACCENT, fontSize: cq(m ? 10 : 5) }}>
          Voucher
        </span>
        <span
          className="relative font-extrabold text-[#1c1c1c]"
          style={{
            fontSize: cq(m ? 15 : 11),
            lineHeight: 1,
            padding: m ? `${cq(1.2)} ${cq(3.5)}` : `${cq(0.6)} ${cq(4)}`,
            marginTop: cq(m ? 1.5 : 0.6),
            border: dash,
            borderRadius: cq(m ? 2.5 : 1.2),
          }}
        >
          50K
          <span
            className="absolute top-1/2 left-0 -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={notch}
          />
          <span
            className="absolute top-1/2 right-0 translate-x-1/2 -translate-y-1/2 rounded-full"
            style={notch}
          />
        </span>
        <span
          className="font-semibold text-[#3b2a2c]"
          style={{ fontSize: cq(m ? 3.6 : 1.7), lineHeight: 1.35, marginTop: cq(m ? 3 : 1.6), maxWidth: cq(m ? 44 : 32) }}
        >
          Ưu đãi cho đơn hàng đầu tiên khi đăng kí thành viên
        </span>
        <ArtButton
          className="text-white"
          style={{
            background: VOUCHER_ACCENT,
            fontSize: cq(m ? 3.4 : 1.1),
            padding: m ? `${cq(2.2)} ${cq(5)}` : `${cq(0.9)} ${cq(2.6)}`,
            marginTop: cq(m ? 4 : 2),
          }}
        >
          Đăng kí ngay
        </ArtButton>
      </div>
    </div>
  )
}
