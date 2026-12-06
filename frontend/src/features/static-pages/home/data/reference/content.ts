import type { BlogPost, Product, ProductBadge } from '@/shared/types/product'
import { referenceImage } from '@/shared/utils/image'

export interface ReferenceBanner {
  id: string
  label: string
  desktop: string
  mobile: string
  href?: string
}

const banner = (id: string, label: string, desktop: string, mobile: string, href?: string): ReferenceBanner => ({
  id,
  label,
  desktop,
  mobile,
  href,
})

export const BANNERS = {
  hero: [
    banner('hero-bloom-me', 'Bộ sưu tập Bloom Me', 'Hk3LDFJPMOJY4UCNL1wa60O4q2jbvqsE3O0JhcOT.jpg', 'Hk3LDFJPMOJY4UCNL1wa60O4q2jbvqsE3O0JhcOT.jpg', '/collections/bloom-me'),
    banner('hero-voucher', 'Voucher 50K khi đăng kí thành viên', 'jI7hD6yTs2KY4XBUg3loG9ZuomwSaF3jZ3YjnQkB.jpg', 'sjvwRkZQDsmop023fThrSOtNSoSxLrZAKsiF49Xh.jpg'),
    banner('hero-freeship', 'Hỗ trợ freeship 1 chiều khi đổi hàng', '4O824LKARQh9xZnlVhova6iYuE9D4pfydbkf7J4e.jpg', '1fJDGdwphKjd5SKj6U01jLlmVevuOkIKS34rWlTC.jpg'),
  ],
  collection: [
    banner('collection-bloom-me', 'Bộ sưu tập Bloom Me', 'ErHb20dSq9he4d1XyIaRpbvKkU0odK872HVmI9py.jpg', 'bIhD9HtDITUAfeH0gNbcQ66do5WGpFbNnzNcXR6n.jpg', '/collections/bloom-me'),
  ],
  membership: banner('online-exclusive', 'Sản phẩm độc quyền online', 'Qte7NVpzhiwEUxoDqNFJFJwxrDU86rTmYGw0Jl2i.jpg', 'lFD4360kDU9ZbsyXIiMORLJdtkAv1f4RNv4gzObP.png', '/collections/doc-quyen-online'),
  bestSeller: [
    banner('best-seller', 'Sản phẩm bán chạy nhất', 'TizqKUBPKzP8rnOAfiTHpnJKElxQbw8NGVHKjPOP.jpg', 'NTrMFyTxaEKeiBdQfHQbIU2T3tYncVqh7Uj4owFF.jpg', '/products?sort=best-seller'),
  ],
  category: [
    banner('category-dam', 'Danh mục đầm nữ', 'KPDbSUKOscbwzIsGR7dJaSpZ0gvBkQWLjDgelK7Q.jpg', 'MpFrxu9Skb0K6FHtuVCFxRU8yymosMRGibceJOXD.jpg', '/products?category=dam'),
  ],
  popup: banner('popup-bloom-me', 'Bộ sưu tập Bloom Me', '8iyoPPaIzR4shCOysjhVb4TVg9tUQHx6F0zllevv.png', '8iyoPPaIzR4shCOysjhVb4TVg9tUQHx6F0zllevv.png', '/collections/bloom-me'),
}

const p = (
  slug: string,
  name: string,
  price: number,
  badge: ProductBadge | null,
  image: string,
  colorImages: string[],
): Product => ({
  id: slug,
  slug,
  name,
  price,
  badge: badge ?? undefined,
  image: referenceImage(image),
  colorImages: colorImages.map(referenceImage),
})

const P = {
  haiDuong: p('chan-vay-hai-duong-bloom-me-c19', 'Chân váy Hải Đường - Bloom Me - C19', 395000, 'New', 'p6CC6F2d0wBhcgi69fc1MSfxzGj5VD5zYErTXx7q.jpg', ['7S7V08Hth2tYFYcD38pOzq8MVLyGy1hWLE2d7VJH.jpg', 'H6FUIFGqXFvZai1vFZZM8SbRNYs38ZzUCMcbXqfl.jpg']),
  doQuyen: p('set-do-quyen-bloom-me-c19-khong-kem-quan-lua', 'Set Đỗ Quyên - Bloom Me - C19 (Không kèm quần lụa)', 935000, 'New', 'AXQeiQK41vbtzRhsCL2kwLUzJUPtnFX5BeXOUuC7.jpg', ['t2OpACYDANjf7NnhrQfby6CE7nanxMcHFzMbas5J.jpg']),
  phiYen: p('set-ao-dai-phi-yen-bloom-me-c19-khong-kem-quan-lua', 'Set Áo dài Phi Yến - Bloom Me - C19 (Không kèm quần lụa)', 935000, 'New', 'H55f14MoQlk7EWgDkPcge7mSN5uhDdA1behhnMls.jpg', ['lQN4JbkUVlvmMeXgwVZVM6UzslNxy8X0NXR5auOP.jpg']),
  ngocTram: p('set-ngoc-tram-bloom-me-c19', 'Set Ngọc Trâm - Bloom Me - C19', 785000, 'New', 'hxDdnpWv79JP5LRyuTVBKtXMH38u2z6Pa7CadL3w.jpg', ['WDPpJn6YX5Y6TjXy4NUq0LJhV3Y83kWvrBqdS239.jpg']),
  quanLua: p('quan-lua-dang-xuan', 'Quần Lụa Dáng Xuân', 325000, 'New', 'llY1L4fsencenb5bkQ1giYy5vysKeS0tPnmYRboj.jpg', ['wLaIG6Ekeb3UXmEXrAyxUzwIRbKIiNhw9wNx2oO5.jpg', 'vaPRN1VjYlvdNevJOkH8k7vDohRLRpUntrazbGd6.jpg']),
  tuongVi: p('chan-vay-tuong-vi-bloom-me-c19', 'Chân váy Tường Vi - Bloom Me - C19', 455000, 'New', 'TCGYuQyjFVN7QUPyN2dVv2ZpXTWAAijdfSX2t0YX.jpg', ['QXZ4YspwEofosZZhMRUTitOp6nExyyg953oVaUeL.jpg']),
  thachThao: p('ao-thach-thao-bloom-me-c19', 'Áo Thạch Thảo - Bloom Me - C19', 455000, 'New', 'XvopwUXVtGvD2BpauegNGp9tic2xBSHLOMFkzulJ.jpg', ['A3aGwD11wWfmf4OFmALnKxEBnQLio1oLheHrFfNg.jpg']),
  callaLily: p('dam-gam-nu-calla-lily-dress-bloom-me-c19', 'Đầm gấm nữ Calla Lily Dress - Bloom Me - C19', 635000, 'New', 'ct2OQlmjp88VnDtkzzbIqKbDnfWEyD7dRboI6Ntt.jpg', ['hQDiX1QJ9gttVyzRzPKOtGNXpbMCzOZgu2khHmOS.jpg']),
  callan: p('ao-2-day-callan-tank-top-c16', 'Áo 2 dây Callan Tank Top - C16', 195000, null, 'KIwhCVNaICQAk8qFuYT5QqJkeoc9KFSZdzewI4ZD.jpg', ['nfpTcE26WUUXPuDq93qMkK0NGGzxUmvGWQi6sGGS.jpg', 'WwKacHnWLFlEjiYMbpkbkGjzx12wQ3C1XrE2adE8.jpg', 'lM9rElBvCwcZsSgh69OsBCEyAWdBX7MuHtLvjiXW.jpg']),
  kira: p('ao-co-yem-kira-tank-top-c16', 'Áo cổ yếm Kira Tank Top - C16', 225000, null, '7g2BbAM6ppgFHVwNhMzLi9nyam52P9W9zgAQjr6k.jpg', ['FwZeX7vjCAXeIJIp46IYOAEin4LB8qFf3RWqZN4N.jpg', 'vhHnHMJEx6UTaCtiCSMkXC9xyAGXGUwLkpFAxXZC.jpg', 'TdlPMSLQbQt2cCTplB8sq91NKYOH087phoNcgmxZ.jpg', 'ONg8FbkI5C4Fq30JdvZrWtCG0GfeprYxYcqmYZlQ.jpg']),
  zuma: p('ao-kieu-ren-hoa-zuma-top', 'Áo kiểu ren hoa Zuma Top', 225000, 'Best Seller', 'Q28cRNm7091lWIe8ngIMkOuDuF0HzWhTkYKA3JM0.jpg', ['XhWJZR6L1gidty9l4kOEeKHTr2PSaZrXyx5evRbu.jpg']),
  vicky: p('ao-layer-co-so-mi-vicky-tee', '[Độc Quyền Online] Áo layer cổ sơ mi nữ, áo kiểu tay ngắn 2 lớp phối sọc viền ren - Vicky Tee', 235000, 'Best Seller', 'HMPJWWdwmFLG6v5AK19bRz5Dz1iN4FPeTgG45yBS.png', ['p1dX5CW8mi3x1PbpgTMVjBVOloTpXwlU3PXY2nzm.png', '21D2Vzji3cjHVQJZp0tl3LP98qBAy37j4NC4KMyJ.jpg']),
  nini: p('ao-thun-co-thuyen-nini-tee-nhieu-mau-form-om-ton-dang', 'Áo thun cổ thuyền Nini Tee nhiều màu form ôm tôn dáng', 235000, 'Best Seller', 'RsIrNelP2l1q3e65OsuGH9Lg7CHDBKjhSIHW139A.png', ['lXXjoro599JEkMhtYXoFWvxbZjDWxJFbHBSDWfWm.png', 'ySwyExweU2HVna9n81KXdMcTCvfag5KMPDSHMy79.jpg', 'ZXp6NgzuCeRsqkSu5G493VsGt7LU2ScuisraoNR5.png']),
  lenka: p('ao-thun-babyblue-lenka-top', 'Áo thun kiểu nữ, áo thun babyblue tay ngắn phối viền ren - Lenka Top', 245000, null, 'xU10TVUSoJNlbYwwEtbJkbK77yXXsPcFnPuGro9o.jpg', ['8Npc9ZSPXciDQhUt6sHBKLa2o03xGFAhCiHOxFi4.png']),
  cammie: p('ao-kieu-form-om-cammie-top', 'Áo kiểu form ôm Cammie Top', 250000, null, '3TYbrYltWdBiGVGKRP8JBKMoZbOZfiTRtOIttK8W.png', ['It8zKMifftXyNa7R2VifMAdbebRoge0pNGgCX9S3.jpg']),
  miala: p('ao-babytee-cotton-tay-ngan-miala-tee-c17', 'Áo babytee cotton tay ngắn Miala Tee - C17', 255000, null, 'OYDTYkFUti13hDWAqgxgUDbwCk8JjDiN3eHn6sCs.png', ['Me7K1kFatUP4y0XHgvntTk5shAi3GnDr6bRpfatQ.jpg']),
  jimmy: p('ao-babydoll-tay-ngan-jimmy-top-co-beo-phoi-ren-form-rong', 'Áo babydoll tay ngắn Jimmy Top cổ bèo phối ren form rộng', 265000, 'Best Seller', 'QassHZTMG8XspN0hAb5Tkl6yPeQKfVwXRrmCG4wL.png', ['0rRFgtjLaFk8gbefnckb7ekFe0DTEqvbUoD0fjxP.jpg', 'sVOgH4nXxfjU8Rco4qiACSWH3avrLJx1kE8HopGU.jpg']),
  fyn: p('ao-xo-babydoll-tay-ngan-fyn-top-co-vuong-tay-bong-layer-vien-ren', 'Áo xô babydoll tay ngắn Fyn Top cổ vuông tay bồng layer viền ren', 255000, 'Best Seller', 'QR169VtyYVAK48swrHygg3Mxn4sEdXlwlUfMVHXp.png', ['sFKBrxFq2eadHHI7WPgvL1oiHXzWEsiyjPE5y32n.jpg']),
  franky: p('ao-khoac-denim-franky-jacket', 'Áo khoác denim Franky Jacket', 495000, 'Best Seller', 've58BmbtWXN0V1PfN4VLYzxkiyRnKWecOQJdOZnd.png', ['zbBjXZzdEiEiUAIMufdRjoiTMnzauUS2DYG7qvE1.jpg', '0bDeiAlKi3Wkr3vY6zizV7A09WhdjOoDzS6Bv9OU.jpg']),
  winnie: p('ao-kieu-tay-phong-winnie-top', 'Áo kiểu tay phồng Winnie Top', 295000, 'Best Seller', 'U0LDuV4jLOJI66drjtD7bBYnpjmvKF4nvyZ3gRvw.png', ['VfkF64juYav9A47RJFVMflKrknDFFNteBPEdZzZ4.png']),
  donna: p('ao-so-mi-tay-dai-donna-top', 'Áo sơ mi tay dài Donna Top', 325000, 'Best Seller', 'fZy9wnqcihxkfOlMY6GaiDgskePYLABzMVysL3gk.png', ['DwyAELhtgJNudjTB2NjCEFJeFldllOI81rjYTmOI.png']),
  wrenna: p('dam-xoe-co-so-mi-wrenna-dress-mn04', 'Đầm xòe cổ sơ mi Wrenna Dress - MN04', 350000, 'Best Seller', 'gk6XjlmmhcseV2dfe8rmKmISPEtean2eCEjufGRp.png', ['Pj598ybUDjuhWmbjLhNKCBwfL3clEqf4DSZ3Qo4X.jpg']),
  indigo: p('quan-short-jeans-indigo-short-mn07', 'Quần short jeans Indigo Short - MN07', 375000, 'Best Seller', 'CMN4M6RfbhmgVz1C2aNCmzbTQcgJUNXV0C0UG1cI.png', ['ezocJ5MFvST0C2m76ViGixTOtRyeC2ZgJFEyE0hN.jpg']),
  wideLeg: p('quan-jeans-ong-rong-wide-leg-jeans-052601-sg01', 'Quần jeans ống rộng Wide Leg Jeans - 052601 - SG01', 575000, 'Best Seller', 'q2wgthFZtvhf5ArHrzoL9k5zE3iB2NLz2ceib3kg.png', ['hsRFtG4K0uo3qMZWlxCC0E6YdfN9GYcQzbeUgH2W.png', 'prH4Udzaxlt56yzSucfGPolgKu9LetYnq1zDq6o4.jpg', '13QZSwbZ16lzXDdFnIpQ5vLJXBmK5WoE0HTVteyb.jpg', 'byrmfEePd1U9ememvJkVkax0RO2qkYob86qoaqMv.png']),
  alana: p('dam-ngan-dang-xoe-alana-dress-ms01-khong-kem-ao-trong', 'Đầm ngắn dáng xòe Alana Dress - MS01 (Không kèm áo trong)', 325000, 'Best Seller', 'AeqXuC0gHSSjNVIGf6k1aajOVLEsdKteER3edA8Q.png', ['W7bshIGfJx9H4zv5cNwsqxKXXfurZL7B7uzYrhYS.png']),
  libbe: p('dam-hai-day-libbe-dress', 'Đầm hai dây Libbe Dress', 395000, 'Best Seller', 'cWPaSF7WA9yrt3dDQt5u0l1ZouGkfvqbgVLYzM5R.png', ['AuSEbHKsExy9WW9fh2d1ASXbFyBVzUUXz15Bbhis.jpg']),
  kayla: p('dam-xoe-hai-day-kayla-dress-c18-dam-tafta-dang-dai-phoi-no-di-tiec', 'Đầm xòe hai dây Kayla Dress - C18 đầm tafta dáng dài phối nơ đi tiệc', 675000, null, 'Zh1cdja0h1oyDdbvzj4NY6n2Qkzu5eun2rtuomuB.png', ['j5JWirwv7xdmjfyFaGVCtqV4q9c6WVWffUs751eF.png']),
  ariel: p('dam-xoe-bi-ariel-dress-c18-dam-tay-ngan-ha-eo-dang-xoe-bong', 'Đầm xòe bí Ariel Dress - C18 đầm tay ngắn hạ eo dáng xòe bồng', 595000, null, 'r1lprnHp10bBkWIqU360C2ROoLZOzKDTIz0M2see.png', ['7Tn7pIsbj1c69I98Pu3FgSfZeJ56npcQxDNlk8QV.png']),
}

export const PRODUCT_SECTIONS = {
  highlight: [P.haiDuong, P.doQuyen, P.phiYen, P.ngocTram, P.quanLua, P.tuongVi, P.thachThao, P.callaLily],
  newArrivals: [P.callan, P.kira, P.zuma, P.vicky, P.nini, P.lenka, P.cammie, P.miala],
  bestSellers: [P.franky, P.wrenna, P.alana, P.donna, P.indigo, P.vicky, P.wideLeg, P.libbe],
  onSale: [] as Product[],
  featuredA: [P.nini, P.vicky, P.jimmy, P.fyn],
  bestSellerPicks: [P.franky, P.winnie, P.donna, P.wrenna],
  featuredB: [P.alana, P.libbe, P.kayla, P.ariel],
}

export const BLOG_POSTS: BlogPost[] = [
  {
    id: 'voucher-100k-cua-hang-moi',
    slug: 'tang-voucher-100k-mung-cua-hang-moi',
    title: 'Tặng voucher 100K mừng hai cửa hàng mới',
    excerpt:
      'Nhận voucher 100.000đ cho hoá đơn từ 799.000đ khi ghé hai cửa hàng vừa khai trương. Xem địa chỉ và thời gian áp dụng trong bài viết.',
    image: 'https://blog2024.theciu.vn/wp-content/uploads/2026/12/Artboard-1-1400x788.png',
    date: '01/12/2026',
    likes: 0,
  },
  {
    id: 'black-friday',
    slug: 'black-friday-mua-san-deal-cuoi-nam',
    title: 'Black Friday: mùa săn deal lớn nhất năm đã đến',
    excerpt:
      'Tổng hợp các ưu đãi Black Friday: thời gian diễn ra, mức giảm giá và vài lưu ý nhỏ để săn được món đồ ưng ý với giá tốt nhất.',
    image: 'https://blog2024.theciu.vn/wp-content/uploads/2026/11/POP-UP.png',
    date: '10/11/2026',
    likes: 0,
  },
  {
    id: 'chon-shop-ao-vest-nu',
    slug: 'tieu-chi-chon-shop-ao-vest-nu-phong-cach-han-quoc',
    title: 'Tiêu chí chọn shop áo vest nữ phong cách Hàn Quốc',
    excerpt:
      'Áo vest nữ phong cách Hàn Quốc ngày càng được ưa chuộng. Bài viết gợi ý vài tiêu chí giúp bạn chọn nơi mua uy tín, đúng phom dáng và chất liệu.',
    image: 'https://blog2024.theciu.vn/wp-content/uploads/2025/04/Thiet-ke-chua-co-ten-30.png',
    date: '12/04/2025',
    likes: 0,
  },
]

export const SALE_EMPTY_IMAGE = 'https://theciu.vn/assets/images/empty-sale.png'
