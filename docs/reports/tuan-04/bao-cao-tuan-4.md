# Báo cáo tuần 4 — Nhóm 8

Cập nhật: 07/12/2026. Phần A viết xong; phần B (mục 7) do B bổ sung.

## 1. Mục tiêu tuần

Theo `docs/TASKS.md` mục 2:

- **A:** FE-14, ADM-01, ADM-02, ADM-05, PRD-07 và INF-07 (đưa service vào Compose, nợ từ tuần 2).
- **B:** INV-09, INV-11, TEST-02 (phần kho), ADM-03, INF-08 (phần kho).
- **Mốc M3:** T3, T38, T42 đạt; R1–R4 trả 0 dòng (phần kho của B).

## 2. Kết quả phần A

| Mã | Nội dung | Kết quả | Kiểm chứng |
|---|---|---|---|
| PRD-07 | Cache Redis cho chi tiết sản phẩm và cây danh mục, xoá khi admin sửa | Xong | T15 tự động (`ProductCacheTest`, 4 test); chạy tay: TTL 657 s / 59 s / 3775 s, admin đổi giá thì khoá bị xoá và cửa hàng thấy giá mới ngay |
| ADM-01 | Layout trang quản trị, chặn khi không có `ROLE_ADMIN` | Xong | Chưa đăng nhập vào `/admin` bị chuyển tới `/login?redirect=%2Fadmin`, đăng nhập xong quay lại; tài khoản thường thấy trang 403 |
| ADM-02 | Sản phẩm, danh mục, bộ sưu tập, biến thể, ảnh, đánh dấu bán chạy | Xong | Chạy thử trọn luồng trên một sản phẩm nháp: tạo → thêm biến thể → thêm ảnh → mở bán → lưu trữ → xoá ảnh; dữ liệu thử đã xoá |
| ADM-05 | Người dùng: danh sách, khoá/mở khoá | Xong | Khoá rồi mở khoá một tài khoản thử; không khoá được tài khoản đang đăng nhập |
| FE-14 | Trang tĩnh: giới thiệu, FAQ, chính sách, chi nhánh, blog | Đã có từ trước, kiểm tra lại | 6 trang tĩnh, 7 trang chính sách, blog và bài viết hiển thị đúng; mọi link ở header/footer trỏ tới trang có thật |
| INF-07 | 8 service và frontend vào Compose | Xong | `docker compose --profile flash-sale up -d --scale inventory-service=2 --scale product-service=2 --wait`: 14 container `healthy` sau 34 giây; T16 chia request 20/20 |

## 3. Chi tiết kỹ thuật

### 3.1 Cache Redis (PRD-07)

| Dữ liệu | Khoá | TTL |
|---|---|---|
| Chi tiết sản phẩm | `product:detail:{slug}` | 10 phút, cộng ngẫu nhiên 0–10% |
| Cây danh mục của cửa hàng | `category:tree` | 1 giờ, cộng ngẫu nhiên 0–10% |
| Slug không có hoặc chưa mở bán | `product:detail:{slug}` (giá trị rỗng) | 60 giây |

- Cache-aside bằng `@Cacheable` trên kết quả `Optional`: không tìm thấy thì lưu giá trị rỗng 60 giây để chặn truy vấn lặp vào DB. Cộng ngẫu nhiên vào TTL để các khoá không hết hạn cùng lúc.
- Không dùng `@Cacheable(sync = true)`: Spring Data Redis tính TTL trước khi nạp giá trị, nên không phân biệt được "không tìm thấy" để đặt 60 giây.
- Xoá cache **sau khi transaction commit**. Nếu xoá trước commit, một request đọc chen vào giữa có thể nạp lại dữ liệu cũ vào cache. Không dùng `transactionAware()` của Spring vì khi Redis lỗi nó ném exception sau commit; bản tự viết bắt lỗi và ghi log, dữ liệu cũ chỉ còn tới hết TTL.
- Phạm vi xoá: sửa sản phẩm (cả slug cũ và mới), biến thể, ảnh, trạng thái → chi tiết sản phẩm đó; thêm danh mục → cây; sửa danh mục → cây và toàn bộ chi tiết (chi tiết chứa đường dẫn danh mục); đổi bộ sưu tập Bán chạy → toàn bộ chi tiết. Xoá toàn bộ bằng `SCAN` theo lô 500, không dùng `KEYS`.
- Redis lỗi hoặc chậm quá 500 ms: ghi log rồi đọc DB, khách không nhận lỗi; health của product-service không tính Redis để Docker không coi service là hỏng.
- Giá trị lưu dạng JSON theo đúng kiểu (`ProductDetail`, danh sách `CategoryNode`), dùng chung `ObjectMapper` của ứng dụng.

### 3.2 Trang quản trị (ADM-01, ADM-02, ADM-05)

- Đường dẫn `/admin` nằm ngoài layout cửa hàng, có sidebar (Tổng quan, Sản phẩm, Danh mục, Bộ sưu tập, Người dùng). Chặn ở giao diện chỉ để trải nghiệm tốt hơn; API quản trị vẫn kiểm tra `ROLE_ADMIN` trong JWT.
- **Tổng quan:** số sản phẩm đang bán/nháp, số tài khoản, số tài khoản bị khoá, lối tắt.
- **Sản phẩm:** lọc theo tên/slug, trạng thái, danh mục (giữ trên URL); tạo sản phẩm nháp rồi chuyển sang trang sửa; sửa thông tin và thuộc tính, biến thể (sửa từng dòng), ảnh (xem trước, xoá có xác nhận), đổi trạng thái theo đúng luồng của backend (lưu trữ có xác nhận vì không quay lại được), gắn vào bộ sưu tập (gồm Bán chạy).
- **Danh mục:** bảng hai cấp, thêm/sửa, danh mục đang có con không đổi được thành danh mục con.
- **Bộ sưu tập:** thêm/sửa, chọn loại (Lookbook, Nổi bật, Hàng mới, Bán chạy), tìm và thêm sản phẩm, đổi thứ tự, chỉ lưu khi bấm "Lưu thay đổi".
- **Người dùng:** tìm theo email, lọc trạng thái, phân trang, khoá/mở khoá có xác nhận.
- Lỗi theo từng ô từ server hiển thị ngay dưới ô nhập; các trang quản trị tải riêng (lazy) nên không làm nặng trang cửa hàng.

### 3.3 Compose cho cả hệ thống (INF-07)

- Một lệnh `docker compose up -d --build --wait` chạy hạ tầng, Eureka, Gateway, 5 service nghiệp vụ, notification-worker và frontend; `flash-sale-service` thuộc profile `flash-sale`.
- Service nghiệp vụ không đặt `container_name`, không publish cổng nên chạy được `--scale`. Chỉ frontend (3000), gateway (8080) và trang Eureka (8761) mở ra máy host, và chỉ ở `127.0.0.1`.
- `depends_on` với `condition: service_healthy`, `restart: unless-stopped`, `mem_limit` 512m (Eureka và notification-worker 384m), heap `-Xmx256m` kèm `-XX:+ExitOnOutOfMemoryError`.
- Mỗi service chỉ nhận biến nó cần; khoá JWT mount dạng secret, khoá bí mật chỉ vào auth-service. Chế độ `split` của MySQL: datasource dùng tài khoản `_app`, Flyway dùng tài khoản `_migrate`.
- Frontend build bằng Node 24, phục vụ bằng Nginx: trả `index.html` cho mọi đường dẫn của React Router, cache lâu file trong `assets/`, chuyển `/api` sang `api-gateway:8080` (cùng origin nên không cần CORS).

Bộ nhớ đo được (`docker stats`, sau 2000 request với 64 luồng):

| Container | Bộ nhớ |
|---|---|
| product-service (2 bản) | 394 MiB và 414 MiB / 512 MiB |
| api-gateway | 306 MiB / 512 MiB |
| auth, inventory (2 bản), order, flash-sale | 299–340 MiB / 512 MiB |
| eureka-server | 223 MiB / 384 MiB |
| notification-worker | 151 MiB / 384 MiB |
| frontend (Nginx) | 14 MiB / 64 MiB |

## 4. Kiểm thử

- `./mvnw verify`: 139 test đạt, Spotless sạch; product-service 51 test (thêm 4 test cache).
- Frontend: `npm run lint` không lỗi, `npm run build` thành công.
- **T15:** đọc lần hai lấy từ cache (sửa giá thẳng trong DB, API vẫn trả giá cũ); admin sửa giá thì khoá bị xoá và API trả giá mới; đổi slug xoá cả địa chỉ cũ và mới; sửa danh mục làm mới cây và đường dẫn danh mục trong chi tiết.
- **T16:** 2 bản product-service đăng ký Eureka; 40 request `GET /api/v1/products` qua gateway chia 20/20 (đếm theo access log của từng container).
- Kiểm tra thêm trên Compose: `/internal/**` qua gateway bị chặn (403); dừng flash-sale-service thì gateway trả `503 SERVICE_UNAVAILABLE`, các route khác vẫn chạy; tiến trình trong container thoát thì Docker tự khởi động lại; frontend trong container mở được link sâu và đăng nhập được qua Nginx.

## 5. Vấn đề gặp và cách xử lý

| Vấn đề | Cách xử lý |
|---|---|
| `@Cacheable(sync = true)` không cho đặt TTL riêng cho kết quả "không tìm thấy" | Dùng `@Cacheable` thường; chấp nhận vài request đồng thời cùng nạp một khoá khi cache trống |
| Xoá cache trong transaction có thể bị request đọc nạp lại dữ liệu cũ | Xoá sau commit bằng `TransactionSynchronization`, bắt lỗi Redis |
| Ô lọc trong trang quản trị bị kéo full chiều ngang | `cn()` không gộp class trùng thuộc tính nên `w-full` thắng; tách style ô nhập không có bề rộng |
| Ảnh sản phẩm tham chiếu không hiện ở trang quản trị | Dùng chung component `ProductImage` của cửa hàng (qua bộ tối ưu ảnh, có ảnh dự phòng) |
| Bảng biến thể tràn ngang ở màn 1366 px | Cột bên phải của trang sửa sản phẩm chỉ tách riêng từ màn 2xl |
| Cổng 8080 trên máy dev đã bị Apache chiếm | Cổng publish của gateway đặt bằng `GATEWAY_PORT` |
| Nginx gửi hai header `Cache-Control` cho file trong `assets/` | Gộp thành một header |

## 6. Việc tiếp theo

- **A, tuần 5–6:** FE-07…12 (nối giỏ hàng, checkout, đơn hàng với API thật khi order-service sẵn sàng), TEST-05.
- Chế độ tài khoản `split` mới kiểm tra bằng `docker compose config`; chạy thật khi dựng môi trường giống production (OPT-01).
- DOC-05 (tuần 7): README chạy từ máy sạch, dựa trên phần Compose ở `infrastructure/README.md`.

## 7. Phần B

*(B bổ sung: INV-09, INV-11, TEST-02 phần kho, ADM-03, INF-08 phần kho và kết quả mốc M3.)*

## Phụ lục: chạy lại kiểm chứng

```bash
./mvnw -pl services/product-service -am verify                          # gồm T15
docker compose up -d --build --scale product-service=2 --wait          # T16
for i in $(seq 1 40); do curl -s -o /dev/null "http://localhost:8080/api/v1/products?page=$((i % 5))"; done
docker compose logs product-service | grep -c '"message":"GET /api/v1/products 200'   # đếm theo từng bản: docker logs <tên container>
```
