import { SITE } from '@/shared/config/site'
import { ArtButton, ArtImage } from './ArtPrimitives'
import { cq } from './cq'

export function PopupArt() {
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#e9d8d6] select-none">
      <ArtImage id="1485462537746-965f33f7f6a7" width={800} position="50% 30%" priority />
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(0,0,0,0.45) 0%, rgba(0,0,0,0) 34%, rgba(0,0,0,0) 58%, rgba(0,0,0,0.6) 100%)',
        }}
      />

      <div className="absolute inset-x-0 flex flex-col items-center text-center text-white" style={{ top: cq(7) }}>
        <span className="font-display font-bold tracking-[0.25em]" style={{ fontSize: cq(3) }}>
          {SITE.brandName}
        </span>
        <span className="font-extrabold" style={{ fontSize: cq(10.5), lineHeight: 1.05, marginTop: cq(3) }}>
          NEW ARRIVALS
        </span>
        <span className="font-script" style={{ fontSize: cq(9.5), lineHeight: 1.1 }}>
          Thu Đông 2026
        </span>
      </div>

      <div className="absolute inset-x-0 flex flex-col items-center text-center text-white" style={{ bottom: cq(9) }}>
        <span className="font-medium" style={{ fontSize: cq(4.2) }}>
          Giảm 10% cho đơn hàng đầu tiên
        </span>
        <ArtButton
          className="bg-white text-[#111]"
          style={{ fontSize: cq(4.2), letterSpacing: '0.14em', padding: `${cq(2.8)} ${cq(9)}`, marginTop: cq(4) }}
        >
          SHOP NOW
        </ArtButton>
      </div>
    </div>
  )
}
