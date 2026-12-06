# frontend — React + Vite + TypeScript + Tailwind

Giao diện khách hàng và quản trị, gọi **chỉ qua API Gateway** (`/api/**`).

| Thư mục | Nội dung |
|---|---|
| `src/app` | Định tuyến, provider (auth, query client) |
| `src/features/*` | Mỗi nghiệp vụ một thư mục: `auth`, `catalog`, `product-detail`, `cart`, `checkout`, `orders`, `account`, `wishlist`, `static-pages` |
| `src/features/admin/*` | Trang quản trị: sản phẩm/biến thể, tồn kho (sắp hết, điều chỉnh, nhật ký), đơn hàng và vận đơn, người dùng |
| `src/features/mock-gateway` | Trang cổng thanh toán giả lập (chọn thành công/thất bại) — chỉ bật khi demo |
| `src/features/flash-sale` và `src/features/admin/flash-sale` | **Phần Flash Sale (có thể tách)** — ẩn bằng cờ `VITE_FEATURE_FLASH_SALE` |
| `src/shared/*` | API client, component dùng chung, hook, tiện ích, kiểu dữ liệu |

Khởi tạo dự án bằng `npm create vite@latest` (template `react-ts`) rồi cài Tailwind; giữ cấu trúc `src/` ở trên.
