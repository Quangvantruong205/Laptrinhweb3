import { SITE } from '@/shared/config/site'
import { CURRENCIES } from '@/shared/utils/format'
import { thresholdLabel, TIERS } from '../membership/tiers'

export interface PolicySection {
  heading: string
  paragraphs?: string[]
  bullets?: string[]
  table?: { head: string[]; rows: string[][] }
}

export interface Policy {
  slug: string
  title: string
  summary: string
  sections: PolicySection[]
}

export const POLICY_UPDATED_AT = '01/12/2026'

export const POLICIES: Policy[] = [
  {
    slug: 'ban-hang',
    title: 'Chính sách bán hàng',
    summary: 'Quy định chung về đổi hàng, giá bán và khuyến mãi áp dụng cho đơn mua trên website và tại hệ thống cửa hàng.',
    sections: [
      {
        heading: 'Đổi hàng',
        paragraphs: ['Điều kiện đổi hàng khác nhau đôi chút giữa kênh online và cửa hàng, chi tiết như bảng dưới đây.'],
        table: {
          head: ['Nội dung', 'Mua online', 'Mua tại cửa hàng'],
          rows: [
            ['Thời gian đổi', '7 ngày kể từ ngày nhận hàng', '7 ngày kể từ ngày mua'],
            ['Nơi đổi', 'Gửi về kho online hoặc mang đến cửa hàng bất kỳ', 'Cửa hàng bất kỳ trong hệ thống'],
            ['Số lần đổi', '1 lần cho mỗi sản phẩm', '1 lần cho mỗi sản phẩm'],
            ['Phí vận chuyển khi đổi', 'Miễn phí nếu lỗi từ shop, khách chịu phí khi đổi size/màu', 'Không phát sinh'],
            ['Sản phẩm giảm giá, Flash Sale', 'Chỉ đổi size khi còn hàng', 'Chỉ đổi size khi còn hàng'],
            ['Hoàn tiền', 'Theo chính sách hoàn tiền', 'Không hoàn tiền, hỗ trợ đổi sản phẩm khác'],
          ],
        },
      },
      {
        heading: 'Điều kiện sản phẩm được đổi',
        bullets: [
          'Còn nguyên tem mác, chưa qua sử dụng, giặt hoặc chỉnh sửa',
          'Có hoá đơn mua hàng hoặc mã đơn hàng online',
          'Không áp dụng đổi với phụ kiện, trừ trường hợp lỗi sản xuất',
        ],
      },
      {
        heading: 'Sản phẩm lỗi',
        paragraphs: [
          'Nếu sản phẩm bị lỗi do sản xuất hoặc giao nhầm, vui lòng liên hệ trong vòng 48 giờ kể từ khi nhận hàng. Chúng tôi sẽ đổi sản phẩm mới và chịu toàn bộ chi phí vận chuyển phát sinh.',
        ],
      },
      {
        heading: 'Giá bán và khuyến mãi',
        bullets: [
          'Giá niêm yết đã bao gồm thuế giá trị gia tăng',
          'Mỗi đơn hàng áp dụng một mã giảm giá',
          'Trong khung giờ Flash Sale, mỗi khách mua tối đa 2 sản phẩm cho một mẫu',
          'Mỗi sản phẩm trong giỏ hàng có số lượng tối đa 10',
        ],
      },
    ],
  },
  {
    slug: 'bao-mat',
    title: 'Chính sách bảo mật',
    summary: 'Cam kết của chúng tôi về việc thu thập, sử dụng và bảo vệ thông tin cá nhân của khách hàng.',
    sections: [
      {
        heading: 'Thông tin được thu thập',
        bullets: ['Họ tên, email, số điện thoại', 'Địa chỉ giao hàng', 'Lịch sử đơn hàng và sản phẩm yêu thích'],
      },
      {
        heading: 'Mục đích sử dụng',
        bullets: [
          'Xử lý đơn hàng và giao hàng',
          'Chăm sóc khách hàng, giải quyết đổi trả',
          'Gửi thông tin ưu đãi khi khách hàng đồng ý nhận',
          'Cải thiện trải nghiệm mua sắm trên website',
        ],
      },
      {
        heading: 'Lưu trữ và bảo vệ dữ liệu',
        paragraphs: [
          'Trong bản demo này, thông tin tài khoản, giỏ hàng và đơn hàng chỉ được lưu trên trình duyệt của bạn (localStorage) và không được gửi đến máy chủ nào. Mật khẩu không được lưu lại dưới bất kỳ hình thức nào.',
          'Khi kết nối hệ thống thật, dữ liệu sẽ được mã hoá khi truyền tải và chỉ nhân viên được phân quyền mới có thể truy cập.',
        ],
      },
      {
        heading: 'Chia sẻ thông tin',
        paragraphs: [
          'Chúng tôi không bán hay cho thuê thông tin cá nhân. Thông tin chỉ được chia sẻ với đơn vị vận chuyển và đối tác thanh toán ở mức cần thiết để hoàn tất đơn hàng.',
        ],
      },
      {
        heading: 'Quyền của khách hàng',
        paragraphs: [
          `Bạn có thể xem, chỉnh sửa thông tin trong mục Tài khoản hoặc yêu cầu xoá dữ liệu bằng cách gửi email về ${SITE.contact.email}.`,
        ],
      },
    ],
  },
  {
    slug: 'membership',
    title: 'Chính sách Membership',
    summary: 'Quy định về hạng thành viên, điều kiện xét hạng và cách sử dụng quyền lợi.',
    sections: [
      {
        heading: 'Đối tượng áp dụng',
        paragraphs: ['Mọi khách hàng đăng ký tài khoản trên website đều trở thành thành viên hạng Member và được tích luỹ chi tiêu ngay từ đơn đầu tiên.'],
      },
      {
        heading: 'Hạng thành viên',
        table: {
          head: ['Hạng', 'Chi tiêu 12 tháng', 'Giảm giá mỗi đơn', 'Miễn phí vận chuyển'],
          rows: TIERS.map((tier) => [tier.name, thresholdLabel(tier), tier.discount ? `${tier.discount}%` : '—', tier.freeShipping]),
        },
      },
      {
        heading: 'Quy định xét hạng',
        bullets: [
          'Hạng được nâng tự động ngay khi tổng chi tiêu đạt ngưỡng',
          'Hạng được duy trì 12 tháng, sau đó xét lại theo chi tiêu của 12 tháng gần nhất',
          'Chi tiêu được tính trên giá trị thanh toán sau giảm giá, không gồm phí vận chuyển',
          'Đơn hàng bị huỷ hoặc hoàn tiền không được tính',
        ],
      },
      {
        heading: 'Sử dụng quyền lợi',
        bullets: [
          'Ưu đãi giảm giá theo hạng không áp dụng đồng thời với giá Flash Sale',
          'Voucher sinh nhật có hiệu lực trong tháng sinh nhật và chỉ dùng một lần',
          'Quyền lợi áp dụng cho cả đơn online và mua tại cửa hàng',
        ],
      },
    ],
  },
  {
    slug: 'quoc-te',
    title: 'Chính sách quốc tế',
    summary: 'Thông tin dành cho khách hàng đặt hàng từ nước ngoài.',
    sections: [
      {
        heading: 'Khu vực giao hàng',
        paragraphs: ['Chúng tôi hỗ trợ giao hàng đến Singapore, Nhật Bản, Hàn Quốc, Úc, Hoa Kỳ và các nước châu Âu thông qua đối tác vận chuyển quốc tế.'],
      },
      {
        heading: 'Đặt hàng quốc tế',
        paragraphs: [
          `Vui lòng liên hệ hotline ${SITE.contact.customerCare} hoặc email ${SITE.contact.email} kèm danh sách sản phẩm để được báo phí vận chuyển và thời gian giao hàng trước khi thanh toán.`,
        ],
      },
      {
        heading: 'Hiển thị giá',
        paragraphs: [
          `Website hỗ trợ hiển thị giá theo ${CURRENCIES.map((c) => c.code).join(', ')}. Giá ngoại tệ chỉ mang tính tham khảo, đơn hàng được thanh toán bằng VND.`,
        ],
      },
      {
        heading: 'Thời gian, thuế và đổi trả',
        bullets: [
          'Thời gian giao hàng dự kiến 7 – 14 ngày làm việc',
          'Thuế nhập khẩu và phí hải quan (nếu có) do người nhận chi trả',
          'Đơn quốc tế không áp dụng đổi size, trừ trường hợp sản phẩm lỗi',
        ],
      },
    ],
  },
  {
    slug: 'hoan-tien',
    title: 'Chính sách hoàn tiền',
    summary: 'Các trường hợp được hoàn tiền, thời gian và quy trình xử lý.',
    sections: [
      {
        heading: 'Trường hợp được hoàn tiền',
        bullets: [
          'Sản phẩm lỗi hoặc giao nhầm nhưng không còn hàng để đổi',
          'Đơn hàng đã thanh toán trước bị huỷ do hết hàng',
          'Giao hàng không thành công vì lý do từ phía shop',
        ],
      },
      {
        heading: 'Thời gian hoàn tiền',
        table: {
          head: ['Phương thức thanh toán', 'Hình thức hoàn', 'Thời gian'],
          rows: [
            ['Thanh toán khi nhận hàng (COD)', 'Chuyển khoản vào tài khoản khách cung cấp', '3 – 5 ngày làm việc'],
            ['Chuyển khoản ngân hàng', 'Hoàn về tài khoản đã chuyển', '3 – 5 ngày làm việc'],
            ['Cổng thanh toán trực tuyến', 'Hoàn về thẻ hoặc ví đã thanh toán', '5 – 7 ngày làm việc'],
          ],
        },
      },
      {
        heading: 'Quy trình',
        bullets: [
          'Liên hệ chăm sóc khách hàng, cung cấp mã đơn hàng và hình ảnh sản phẩm',
          'Chúng tôi kiểm tra và xác nhận yêu cầu trong vòng 24 giờ',
          'Tiền được hoàn theo thời gian ở bảng trên và thông báo qua email',
        ],
      },
      {
        heading: 'Lưu ý',
        paragraphs: ['Phí vận chuyển ban đầu chỉ được hoàn khi lỗi phát sinh từ phía shop.'],
      },
    ],
  },
  {
    slug: 'van-chuyen',
    title: 'Chính sách vận chuyển và giao nhận',
    summary: 'Hình thức giao hàng, phí vận chuyển và lưu ý khi nhận hàng.',
    sections: [
      {
        heading: 'Hình thức giao hàng',
        table: {
          head: ['Hình thức', 'Thời gian dự kiến', 'Phí'],
          rows: [
            ['Giao hàng tiêu chuẩn', '2 – 4 ngày', '30.000₫, miễn phí cho đơn từ 500.000₫'],
            ['Giao hàng hoả tốc', 'Trong ngày, nội thành TP. Hồ Chí Minh và Hà Nội', '50.000₫'],
          ],
        },
      },
      {
        heading: 'Kiểm tra hàng khi nhận',
        paragraphs: [
          'Bạn được kiểm tra số lượng và tình trạng bên ngoài của sản phẩm trước khi thanh toán. Nếu phát hiện sai sót, vui lòng từ chối nhận và liên hệ ngay với chúng tôi.',
        ],
      },
      {
        heading: 'Giao hàng không thành công',
        bullets: [
          'Đơn vị vận chuyển liên hệ tối đa 2 lần trước khi hoàn đơn',
          'Đơn hoàn về kho sẽ được huỷ, tiền đã thanh toán được hoàn theo chính sách hoàn tiền',
        ],
      },
      {
        heading: 'Theo dõi đơn hàng',
        paragraphs: ['Đơn hàng của bạn được hiển thị trong mục Tài khoản › Đơn hàng của tôi ngay sau khi đặt thành công.'],
      },
    ],
  },
  {
    slug: 'thanh-toan',
    title: 'Phương thức thanh toán',
    summary: 'Các phương thức thanh toán được hỗ trợ khi mua sắm online và tại cửa hàng.',
    sections: [
      {
        heading: 'Thanh toán khi nhận hàng (COD)',
        paragraphs: ['Thanh toán bằng tiền mặt cho nhân viên giao hàng sau khi kiểm tra sản phẩm.'],
      },
      {
        heading: 'Chuyển khoản ngân hàng',
        paragraphs: ['Nội dung chuyển khoản ghi rõ mã đơn hàng. Đơn hàng được giữ trong 24 giờ, quá thời gian này đơn sẽ tự động huỷ.'],
      },
      {
        heading: 'Cổng thanh toán trực tuyến',
        paragraphs: ['Thanh toán bằng thẻ ATM, thẻ quốc tế hoặc ví điện tử. Trong bản demo, cổng thanh toán chỉ được giả lập và không trừ tiền thật.'],
      },
      {
        heading: 'Tại cửa hàng',
        paragraphs: ['Chấp nhận tiền mặt, thẻ ngân hàng và ví điện tử phổ biến.'],
      },
      {
        heading: 'An toàn thanh toán',
        paragraphs: ['Chúng tôi không lưu trữ thông tin thẻ của khách hàng. Mọi giao dịch trực tuyến được xử lý bởi đối tác thanh toán đạt chuẩn bảo mật.'],
      },
    ],
  },
]

export const findPolicy = (slug?: string) => POLICIES.find((p) => p.slug === slug)
