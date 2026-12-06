import type { Product, ProductBadge } from '@/shared/types/product'
import { unsplash } from '@/shared/utils/image'

function product(
  id: string,
  slug: string,
  name: string,
  price: number,
  photoIds: [string, ...string[]],
  badge?: ProductBadge,
): Product {
  return { id, slug, name, price, badge, image: unsplash(photoIds[0]), colorImages: photoIds.map(unsplash) }
}

const PRODUCTS = {
  p01: product('p01', 'dam-suong-co-vuong', 'Đầm suông cổ vuông', 365000, ['1595777457583-95e059d581b8', '1605763240000-7e93b172d754', '1550639525-c97d455acf70'], 'New'),
  p02: product('p02', 'ao-babydoll-beo-nhun', 'Áo babydoll bèo nhún', 245000, ['1581044777550-4cfa60707c03', '1503185912284-5271ff81b9a8'], 'Best Seller'),
  p03: product('p03', 'ao-khoac-da-dang-dai', 'Áo khoác dạ dáng dài', 695000, ['1485968579580-b6d095142e6e', '1618244972963-dbee1a7edc95', '1554412933-514a83d2f3c8']),
  p04: product('p04', 'quan-ke-soc-ong-rong', 'Quần kẻ sọc ống rộng', 315000, ['1509631179647-0177331693ae', '1594633312681-425c7b97ccd1'], 'New'),
  p05: product('p05', 'dam-hoa-nhi-tay-phong', 'Đầm hoa nhí tay phồng', 385000, ['1572804013309-59a88b7e92f1', '1542295669297-4d352b042bca'], 'Best Seller'),
  p06: product('p06', 'ao-len-co-tron', 'Áo len cổ tròn', 275000, ['1475180098004-ca77a66827be', '1434389677669-e08b4cac3105']),
  p07: product('p07', 'dam-jeans-co-so-mi', 'Đầm jeans cổ sơ mi', 425000, ['1591369822096-ffd140ec948f', '1617922001439-4a2e6562f328'], 'New'),
  p08: product('p08', 'set-the-thao-ni', 'Set thể thao nỉ', 455000, ['1515886657613-9f3515b0c78f', '1495385794356-15371f348c31']),
  p09: product('p09', 'ao-blouse-theu-hoa', 'Áo blouse thêu hoa', 265000, ['1564257631407-4deb1f99d992', '1611042553365-9b101441c135'], 'New'),
  p10: product('p10', 'ao-khoac-jeans-form-rong', 'Áo khoác jeans form rộng', 445000, ['1517841905240-472988babdf9', '1544022613-e87ca75a784a'], 'New'),
  p11: product('p11', 'dam-xoe-hai-day', 'Đầm xòe hai dây', 395000, ['1566174053879-31528523f8ae', '1596783074918-c84cb06531ca'], 'New'),
  p12: product('p12', 'ao-thun-cotton-basic', 'Áo thun cotton basic', 185000, ['1529139574466-a303027c1d8b', '1576566588028-4147f3842f27', '1583744946564-b52ac1c389c8'], 'New'),
  p13: product('p13', 'dam-om-dang-midi', 'Đầm ôm dáng midi', 375000, ['1585487000160-6ebcfceb0d03', '1612336307429-8a898d10e223'], 'New'),
  p14: product('p14', 'ao-mang-to-pastel', 'Áo măng tô pastel', 645000, ['1485462537746-965f33f7f6a7', '1539109136881-3be0616acf4b'], 'New'),
  p15: product('p15', 'ao-so-mi-trang-oversize', 'Áo sơ mi trắng oversize', 255000, ['1581338834647-b0fb40704e21', '1598554747436-c9293d6a588f'], 'New'),
  p16: product('p16', 'ao-croptop-tay-dai', 'Áo croptop tay dài', 215000, ['1524504388940-b1c1722653e1', '1503342217505-b0a15ec3261c'], 'New'),
  p17: product('p17', 'dam-du-tiec-xe-ta', 'Đầm dự tiệc xẻ tà', 595000, ['1612336307429-8a898d10e223', '1585487000160-6ebcfceb0d03'], 'Best Seller'),
  p18: product('p18', 'dam-maxi-hoa-di-bien', 'Đầm maxi hoa đi biển', 445000, ['1542295669297-4d352b042bca', '1502716119720-b23a93e5fe1b'], 'Best Seller'),
  p19: product('p19', 'quan-jeans-ong-loe', 'Quần jeans ống loe', 345000, ['1598554747436-c9293d6a588f', '1583744946564-b52ac1c389c8'], 'Best Seller'),
  p20: product('p20', 'jumpsuit-ong-rong', 'Jumpsuit ống rộng', 485000, ['1495385794356-15371f348c31', '1515886657613-9f3515b0c78f'], 'Best Seller'),
  p21: product('p21', 'dam-voan-xep-tang', 'Đầm voan xếp tầng', 415000, ['1596783074918-c84cb06531ca', '1566174053879-31528523f8ae'], 'Best Seller'),
  p22: product('p22', 'ao-tre-vai-nhun-eo', 'Áo trễ vai nhún eo', 235000, ['1503185912284-5271ff81b9a8', '1581044777550-4cfa60707c03'], 'Best Seller'),
  p23: product('p23', 'ao-khoac-da-camel', 'Áo khoác dạ camel', 725000, ['1618244972963-dbee1a7edc95', '1483985988355-763728e1935b'], 'Best Seller'),
  p24: product('p24', 'dam-ke-soc-that-eo', 'Đầm kẻ sọc thắt eo', 365000, ['1617922001439-4a2e6562f328', '1591369822096-ffd140ec948f'], 'Best Seller'),
} satisfies Record<string, Product>

const pick = (...ids: (keyof typeof PRODUCTS)[]) => ids.map((id) => PRODUCTS[id])

export const HIGHLIGHT_PRODUCTS = pick('p01', 'p02', 'p03', 'p04', 'p05', 'p06', 'p07', 'p08')

export const NEW_ARRIVALS = pick('p09', 'p10', 'p11', 'p12', 'p13', 'p14', 'p15', 'p16')
export const BEST_SELLERS = pick('p17', 'p18', 'p19', 'p20', 'p21', 'p22', 'p23', 'p24')
export const ON_SALE: Product[] = []

export const FEATURED_A = pick('p03', 'p11', 'p13', 'p07')
export const BEST_SELLER_PICKS = pick('p17', 'p02', 'p05', 'p20')
export const FEATURED_B = pick('p21', 'p14', 'p18', 'p06')
