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

Lệnh (trong `frontend/`): `npm ci` · `npm run dev` (http://localhost:5173) · `npm run lint` (ESLint) · `npm run build`. Hook của mỗi context nằm cùng file với provider; hàm và hằng dùng chung đặt ở file `.ts` riêng để Fast Refresh giữ được state.

## Gọi API và đăng nhập

- **Địa chỉ Gateway:** `VITE_API_BASE_URL` trong `.env` ở thư mục gốc (Vite đọc từ đó, `envDir: '..'`). Khi dev mặc định `http://localhost:8080`; để trống khi Nginx phục vụ frontend cùng origin với Gateway. Biến `VITE_*` nằm trong bundle nên không bao giờ chứa bí mật. Dev server chỉ chạy ở cổng 5173 (`strictPort`) vì CORS của Gateway chỉ cho origin này. Đổi riêng trên một máy: `.env.development.local` ở thư mục gốc (đã gitignore).
- **`shared/api/client.ts`, hàm `api<T>(path, options)`:** gắn access token; token còn dưới 30 giây hoặc bị trả `401` thì refresh một lần rồi gửi lại. Mỗi lúc chỉ có một request refresh, kể cả giữa các tab (Web Locks), vì Auth coi hai lần refresh cùng một token là dùng lại và thu hồi cả phiên. Refresh bị từ chối (`400`/`401`) thì xóa phiên và request chạy tiếp như khách. Mọi lỗi thành `ApiError` (`status`, `code`, `message`, `errors[]`, `traceId`) đọc từ ProblemDetail; mất kết nối có `status` 0.
- **Phiên:** `localStorage` khóa `fs-session` (access token, refresh token, hồ sơ), đồng bộ giữa các tab. Auth trả refresh token trong body nên phải lưu phía JavaScript; rủi ro XSS được giảm nhờ access token 15 phút và cơ chế phát hiện dùng lại refresh token. Chuyển sang cookie `HttpOnly` cần đổi hợp đồng Auth.
- **TanStack Query** (`app/providers/queryClient.ts`): không thử lại lỗi 4xx; query riêng của người dùng phải có id người dùng trong key; đăng xuất xóa cache.
- **`features/auth`:** `AuthContext` lấy người dùng từ phiên và đọc lại `/users/me` khi tải trang; `RequireAuth` bọc `/account` và `/checkout`. Ngày sinh, giới tính (Auth không có) và sổ địa chỉ (chờ ORD-02, FE-08) lưu theo tài khoản trong `localStorage` (`fs-profile:<userId>`).

## Dữ liệu sản phẩm và ảnh

- **`features/catalog/api`:** danh mục, bộ sưu tập, danh sách và chi tiết sản phẩm đọc product-service qua Gateway (TanStack Query, `queries.ts`). Nạp dữ liệu mẫu theo `infrastructure/seed/README.md`.
- **Trang chủ** (`static-pages/home/useHomeProducts.ts`) lấy sản phẩm từ các bộ sưu tập FEATURED, BEST_SELLER, NEW_ARRIVALS; thiếu bộ sưu tập nào thì dùng danh sách mới nhất hoặc bán chạy. Menu "Bộ sưu tập" và "Sản phẩm" (`useNavItems`) lấy lookbook và danh mục gốc từ API.
- **Flash Sale làm sau cùng:** `getFlashSale()` (`features/flash-sale/api`) trả `null` đến khi có API (FS-04, FE-15). Trang Sale hiện khối Flash Sale nếu có chiến dịch, sản phẩm giảm giá nếu có, và chỉ hiện "Chương trình Sale off sắp diễn ra!" khi không có cả hai.
- **Còn dữ liệu giả:** tồn theo cửa hàng (chờ INV-07), đơn hàng. Giỏ lưu `localStorage` khóa `fs-cart-v2`, mỗi dòng là một biến thể (`variantId`).
- **Ảnh:** ảnh sản phẩm đến từ seed đã nạp và hiển thị qua `shared/components/ui/ProductImage`: dùng bản thu nhỏ 350/1000px của máy chủ ảnh, ảnh nào thiếu bản thu nhỏ thì tự chuyển về ảnh gốc; banner, lookbook trang chủ và ghi công ảnh ở footer theo `IMAGE_SOURCE` (`shared/config/site.ts`). Khi phát triển dùng `'reference'` cùng seed `product_db.sql` (ảnh theciu.vn, chỉ để đối chiếu nội bộ). Trước khi công khai hoặc triển khai: đặt `'demo'` **và** nạp `product_db.demo.sql` (ảnh Unsplash).
