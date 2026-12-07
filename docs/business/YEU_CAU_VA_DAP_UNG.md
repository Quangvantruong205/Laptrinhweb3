# Đáp ứng yêu cầu đồ án cuối môn — Chuyên đề Lập trình Web 2

**Phiên bản:** 3.0 (05/12/2026) · đọc cùng `README.md` (mục lục bộ thiết kế), `DANH_MUC_NGHIEP_VU.md`, `ARCHITECTURE.md`

Tài liệu này đối chiếu **từng mục đề bài nêu** với thiết kế, nêu bằng chứng cần có khi chấm và đề xuất cấu trúc báo cáo, kịch bản demo và bộ câu hỏi phản biện.

## 1. Tóm tắt đề bài

Xây dựng hệ thống Web theo kiến trúc **Microservices**, có Frontend, Backend, cơ sở dữ liệu, bảo mật, giao tiếp giữa các service và triển khai bằng Docker. Các công nghệ/chức năng đề bài nêu: Spring Boot, Microservices, Frontend, SQL (MySQL/PostgreSQL), NoSQL (Redis/MongoDB), JWT, Eureka Server + API Gateway, OpenFeign, Kafka/RabbitMQ, Logging & Error Handling, Rate Limiting, Caching, Availability & Recovery (nếu có), Docker, Cloud & Compute (nếu có), Báo cáo – Demo – Phản biện.

> Phần **"Mô hình tham khảo"** trong đề (sơ đồ và danh sách công cụ) **chỉ để tham khảo, không bắt buộc làm theo**. Dự án giữ nguyên các lựa chọn đã chốt trong thiết kế ban đầu và không đối chiếu từng chi tiết với mô hình đó.

## 2. Ma trận đáp ứng

| # | Yêu cầu | Mức theo đề | Dự án đáp ứng thế nào | Bằng chứng khi chấm / demo | Tài liệu |
|---|---|---|---|---|---|
| 1 | Spring Boot | Nên có | 5 service nghiệp vụ + Gateway + Eureka bằng Spring Boot 3.x (Java 21) | Mã nguồn, `docker compose ps` | ARCH §3 |
| 2 | Microservices | Yêu cầu chung | 5 service, mỗi service một database riêng, không FK liên service, không dùng chung repository | Sơ đồ container, 5 database, tài khoản DB riêng | ARCH §2–4, DB §1 |
| 3 | Frontend | Yêu cầu chung | React + Vite + TypeScript + Tailwind; trang khách và trang admin | Demo giao diện | ARCH §1 |
| 4 | SQL (MySQL/PostgreSQL) | Yêu cầu chung | MySQL 8, `schema.sql` đã chạy thử, Flyway theo service | `schema.sql`, kết quả test ràng buộc | DB toàn bộ |
| 5 | NoSQL (Redis/MongoDB) | Nên có | **Redis**: cache sản phẩm/chiến dịch, bộ đếm rate limit, bộ lọc admission Flash Sale | `redis-cli` xem khóa `product:detail:*`, bộ đếm giới hạn | ARCH §10 |
| 6 | JWT Security | Yêu cầu chung | Access token JWT RS256 ngắn hạn + refresh token xoay vòng; Gateway và từng service kiểm tra; phân quyền USER/ADMIN; service token cho gọi nội bộ | Demo đăng nhập, gọi API admin bằng token USER bị 403, token hết hạn bị 401 | ARCH §9 |
| 7 | Load Balancing & Scaling: **Eureka + API Gateway** | Nên có | Mọi service đăng ký Eureka; Gateway định tuyến `lb://`; Spring Cloud LoadBalancer; chạy ≥ 2 instance bằng `--scale` | Trang Eureka thấy 2 instance, log hai instance cùng nhận request | ARCH §3, §14 |
| 8 | Giao tiếp đồng bộ (OpenFeign) | Yêu cầu chung | Order → Product/Inventory/Flash Sale; Flash Sale → Product/Inventory; Inventory → Product; timeout, retry idempotent, circuit breaker | Mã `@FeignClient`, demo ngắt Inventory thấy fallback | ARCH §5, §9 |
| 9 | Giao tiếp bất đồng bộ (Kafka/RabbitMQ) | Yêu cầu chung | **RabbitMQ**: outbox/inbox, retry, DLQ; sự kiện `order.*`, `inventory.reservation-expired` | Giao diện RabbitMQ management, demo tin nhắn trùng không nhân đôi tác động (T8) | ARCH §7 |
| 10 | Logging & Error Handling | Nên có | Log JSON có `traceId` xuyên service; `ProblemDetail` thống nhất, bảng mã lỗi; không lộ stack trace | Lần theo một đơn hàng bằng một `traceId`; demo trả mã lỗi `SOLD_OUT`, `422`… | ARCH §8, §12 |
| 11 | Rate Limiting | Nên có | Gateway `RequestRateLimiter` + Redis (token bucket), khóa theo user/IP, ngưỡng chặt hơn cho login và flash-sale | Vòng lặp curl → mã `429` kèm `Retry-After` (T14) | ARCH §10.2 |
| 12 | Caching | Nên có | Cache-aside bằng Redis cho sản phẩm, danh mục, chiến dịch; TTL, jitter, xóa cache khi admin sửa | So sánh thời gian phản hồi lần 1/lần 2, kiểm tra khóa trong Redis, sửa giá rồi đọc lại (T15) | ARCH §10.1 |
| 13 | Availability & Recovery | Nếu có (**nên làm**) | Healthcheck, restart policy, circuit breaker, saga recovery, outbox, DLQ, volume dữ liệu | Kịch bản demo mục 5 (tắt service, tắt Redis, tắt RabbitMQ) | ARCH §11 |
| 14 | Docker | Yêu cầu chung | Dockerfile multi-stage, Compose, healthcheck, `.env`, một lệnh khởi động | `docker compose up -d` chạy từ máy sạch | ARCH §14.1 |
| 15 | Cloud & Compute | Nếu có (tùy chọn) | Một máy ảo + Docker Compose + HTTPS | URL công khai nếu làm | ARCH §14.2 |
| 16 | Báo cáo, Demo, Phản biện | Yêu cầu | Mục 4–6 của tài liệu này | Báo cáo, buổi demo, trả lời phản biện | §4–6 |

> **Mức theo đề:** "Yêu cầu chung" là các ý nằm trong câu mở đầu của đề (Microservices, Frontend, CSDL, bảo mật, giao tiếp giữa service, Docker) và phần Báo cáo – Demo – Phản biện; "Nên có" là danh sách công nghệ/chức năng đề khuyến nghị; "Nếu có" là phần tùy chọn. Thiết kế này đáp ứng cả ba mức; mục 13 (Availability & Recovery) nên làm vì phần lớn cơ chế đã nằm sẵn.

## 3. Công nghệ đã chốt

| Hạng mục | Lựa chọn của dự án |
|---|---|
| Ngôn ngữ / framework | Java 21, Spring Boot 3.x, Spring Cloud |
| Đăng ký & định tuyến | Eureka Server, Spring Cloud Gateway, Spring Cloud LoadBalancer |
| Giao tiếp đồng bộ | OpenFeign (kèm Resilience4j) |
| Giao tiếp bất đồng bộ | RabbitMQ (đề cho phép Kafka hoặc RabbitMQ) |
| Bảo mật | Spring Security, JWT |
| SQL / NoSQL | MySQL 8 / Redis |
| Truy cập dữ liệu | Spring Data JPA (Hibernate), Flyway |
| Frontend | React + Vite + TypeScript + Tailwind |
| Đóng gói / triển khai | Docker, Docker Compose, Maven |

Mô hình tham khảo trong đề chỉ để tham khảo; dự án không bị ràng buộc phải trùng công cụ hay số lượng service với mô hình đó.

## 4. Cấu trúc báo cáo đề xuất

| Chương | Nội dung | Lấy từ |
|---|---|---|
| 1. Giới thiệu | Bối cảnh, mục tiêu, phạm vi, ngoài phạm vi, công nghệ | ARCH §1 |
| 2. Phân tích yêu cầu | Danh mục 18 nghiệp vụ và phạm vi MVP / Phase 2 / Không triển khai, yêu cầu phi chức năng, đối chiếu đề (ma trận mục 2) | `DANH_MUC_NGHIEP_VU.md`, tài liệu này |
| 3. Thiết kế kiến trúc | Sơ đồ container, ranh giới service, luồng checkout/flash sale/COD/hết hạn | ARCH §3–5 |
| 4. Thiết kế dữ liệu | ERD từng service, bất biến tồn kho, quy tắc giao dịch, đối chiếu với ERD tham khảo và lý do không dùng database chung | DB §2–6, `DOI_CHIEU_ERD.md` |
| 5. Các kỹ thuật đã áp dụng | JWT, Eureka/Gateway/LoadBalancer, Feign + Resilience4j, RabbitMQ + outbox/inbox, Redis cache/rate limit, logging | ARCH §7–12 |
| 6. Triển khai | Docker Compose, scale, healthcheck, (cloud) | ARCH §14 |
| 7. Kiểm thử và đánh giá | Bộ T1–T60, kết quả đối soát R1–R4 và O1–O5, kiểm thử database, số liệu test tải (có thông số máy và cấu hình) | ARCH §16, `ORDER_LIFECYCLE.md` §14 |
| 8. Kết luận | Kết quả đạt được, hạn chế (hot-row, giả lập thanh toán…), hướng phát triển | — |
| Phụ lục | Danh sách API, hướng dẫn chạy, phân công và đóng góp từng thành viên | `docs/api/API_CATALOG.md` |

**Lưu ý khi viết số liệu:** ghi rõ cấu hình máy, số instance, số người dùng ảo, thời gian chạy; đưa cả kết quả không đẹp. Không tuyên bố "chịu được N người" nếu chưa đo.

## 5. Kịch bản demo (khoảng 15–20 phút)

Chuẩn bị trước: dữ liệu seed (sản phẩm, biến thể, tồn kho, một chiến dịch Flash Sale 20 suất), hai tài khoản (USER, ADMIN), hai terminal (log và lệnh), và bản sao lưu video của các bước rủi ro.

| Bước | Thao tác | Điều cần chứng minh | Yêu cầu |
|---|---|---|---|
| 1 | `docker compose up -d --scale inventory-service=2 --scale product-service=2`; mở trang Eureka | Hệ thống khởi động bằng một lệnh; service đăng ký; có 2 instance | Docker, Eureka, Scaling |
| 2 | Duyệt sản phẩm, chọn màu/size, xem tồn kho thô | Biến thể có SKU/tồn kho riêng; request chia đều giữa 2 instance (xem log) | Microservices, LB |
| 3 | Đọc chi tiết sản phẩm hai lần, sửa giá bằng admin, đọc lại | Cache hit rồi bị xóa khi sửa | Caching, Redis |
| 4 | Đăng nhập USER → gọi API admin → 403; để token hết hạn → 401 | JWT, phân quyền | JWT |
| 5 | Checkout thường nhiều dòng, COD và chuyển khoản giả lập; gửi lại cùng `Idempotency-Key` | Đúng một đơn; COD giữ được hàng | Feign, idempotency |
| 6 | Đơn thường chọn hàng hết → mã lỗi `OUT_OF_STOCK` có `traceId`; lần theo `traceId` qua log các service | Error handling, logging | Logging & Error |
| 6a | Admin chuyển vận đơn `PENDING → PACKING → PACKED → SHIPPED`; bật job giả lập hãng vận chuyển cho tới `DELIVERED`; xem tracking và lịch sử của khách | Ba trạng thái tách biệt; chuyển trạng thái có kiểm tra (thử nhảy cóc bị `409`); đơn COD tự thu tiền khi giao và thành `COMPLETED` | Đóng gói/giao hàng, COD |
| 6b | Hủy một đơn COD khi vận đơn đang `PACKING` (thành công, tồn kho tăng lại); thử hủy một đơn đã `PACKED` (`409 ORDER_NOT_CANCELLABLE`); hủy một đơn online đã thanh toán (hoàn tiền giả lập) | Cửa sổ hủy, trả hàng về kho (`RESTOCKED`), `payment_status` `VOIDED`/`REFUNDED`, đối soát O1–O5 và R1–R4 sạch | Hủy đơn, nhất quán |
| 7 | Chạy script 150 yêu cầu đồng thời vào Flash Sale 20 suất | Đúng 20 thành công, 130 `SOLD_OUT`; chạy đối soát R1–R4 ra 0 dòng | Cốt lõi đồ án |
| 8 | Vòng lặp curl tới endpoint flash-sale | Mã `429` kèm `Retry-After` | Rate Limiting |
| 9 | `docker stop` một instance Inventory khi đang có tải | Không lỗi kéo dài; instance khởi động lại tự gia nhập Eureka | Availability & Recovery |
| 10 | Dừng RabbitMQ, đặt đơn, bật lại | Outbox giữ sự kiện, được phát khi broker trở lại; xem tin nhắn trong DLQ nếu có | RabbitMQ, Recovery |
| 11 | Tắt Order Service giữa chừng (có thể giả lập bằng điểm dừng), bật lại | Job phục hồi release reservation mồ côi | Saga, Recovery |
| 12 | (Tùy chọn) Mở URL trên cloud | Triển khai cloud | Cloud |

Mẹo: tập demo ít nhất hai lần trên máy sạch; chuẩn bị sẵn các lệnh trong một file `demo.md`; có phương án dự phòng nếu mạng hoặc máy yếu (video ghi sẵn).

## 6. Bộ câu hỏi phản biện thường gặp

| Câu hỏi | Ý trả lời chính |
|---|---|
| Vì sao tách đúng 5 service? Có thể gộp không? | Ranh giới theo dữ liệu và trách nhiệm: tồn kho cần giao dịch chặt và khóa dòng riêng, đơn hàng cần saga, Flash Sale có luật riêng. Gộp thêm sẽ lẫn trách nhiệm, tách thêm làm tăng chi phí vận hành quá mức với 2 người. |
| Làm sao đảm bảo không bán vượt? | Cập nhật có điều kiện trong giao dịch MySQL, bất biến `on_hand = regular + flash + reserved` bằng CHECK, thứ tự khóa cố định, test T1 và truy vấn đối soát. Redis chỉ là bộ lọc sơ bộ. |
| Sao không dùng Redis làm sổ cái tồn kho? | Redis không bền vững bằng và khó bảo đảm nhất quán với đơn hàng; nếu sai lệch sẽ gây bán vượt. Dùng DB làm nguồn quyết định, Redis giảm tải. |
| Nếu RabbitMQ chết thì sao? | Outbox giữ sự kiện cùng giao dịch nghiệp vụ; publisher thử lại; consumer idempotent nhờ inbox; lỗi liên tục vào DLQ. |
| Tin nhắn bị giao hai lần thì sao? | Inbox `(consumer_name, message_id)` và thao tác release/confirm idempotent theo trạng thái. |
| Order Service chết giữa lúc đã giữ chỗ? | Dòng order/saga đã tồn tại từ TX1; job phục hồi release theo lô (idempotent), hoặc worker hết hạn trả hàng. |
| Vì sao COD phải xác nhận reservation ngay? | COD chỉ "đã thanh toán" khi giao hàng; nếu để `HELD` sẽ bị worker hết hạn lấy lại hàng. |
| Thanh toán đến sau khi hết hạn thì sao? | Confirm trả `RESERVATION_EXPIRED`; đơn thành `EXPIRED`, không bao giờ `PAID`; hoàn tiền giả lập. |
| Deadlock xử lý thế nào? | Thứ tự khóa toàn cục (allocation → user limit → stock), sắp xếp dòng theo `variantId`, retry tối đa 3 lần với 1213/1205. |
| JWT lộ thì sao? | Access token ngắn hạn; refresh token xoay vòng và phát hiện dùng lại; có thể thêm danh sách thu hồi; không lưu token thô. |
| Rate limiting đặt ở đâu và vì sao? | Ở Gateway để chặn sớm trước khi vào service; token bucket bằng Redis dùng chung cho mọi instance Gateway. |
| Hệ thống mở rộng được tới đâu? | Service stateless nên scale ngang; giới hạn nằm ở hai dòng nóng (allocation và stock) của một SKU flash. Báo cáo số liệu đo thật, nêu rõ hạn chế. |
| Cache gây dữ liệu cũ thì sao? | TTL ngắn, xóa cache khi admin sửa, không cache số lượng tồn chính xác hay dữ liệu quyết định việc mua. |
| Thiết kế khác gì mô hình tham khảo trong đề? | Mô hình đó chỉ để tham khảo. Nhóm giữ thiết kế riêng: thêm Inventory và Flash Sale vì đây là phần trình diễn xử lý phân tán, JWT stateless, giỏ hàng lưu MySQL để checkout nhất quán với đơn hàng. |
| Vì sao tách ba trạng thái `order/payment/shipment`? | Mỗi trạng thái trả lời một câu hỏi khác (đơn ở giai đoạn nào, tiền ở đâu, hàng ở đâu) và do module khác sở hữu; gộp chung thì giá trị trộn lẫn (`PAID`, `SHIPPED`…) và sinh ra tổ hợp vô nghĩa. DB cưỡng chế ma trận cặp hợp lệ `order × payment` bằng CHECK. |
| Hủy đơn COD đã xác nhận giữ hàng thì trả hàng về kho thế nào? | Reservation `CONFIRMED` chuyển `RESTOCKED`: `on_hand` và kho thường cộng lại, ghi movement `RESTOCK` (duy nhất theo reservation nên chỉ một lần). Việc này chạy bất đồng bộ qua `order.cancelled` nên có cửa sổ vài giây; đơn và thanh toán đổi nguyên tử ở Order DB. |
| Hủy đua với admin đóng gói thì sao? | Compare-and-set `UPDATE shipments ... WHERE shipment_status IN ('PENDING','PACKING')` và khóa dòng đơn; đúng một bên thắng. Đã chạy thử 200 lần đua, luôn nhất quán. |
| Vì sao không cho hủy sau khi đã đóng gói? | Hàng đã rời quy trình kho; hủy giữa chừng cần chặn gói hàng và phục hồi kho. Trường hợp sau đó đi qua đổi trả/hoàn tiền (khung) hoặc hệ thống tự hủy khi hàng quay về người gửi. |
| Đổi trả/hoàn tiền làm đến đâu? | Chỉ khung: trạng thái, bảng `return_requests`/`refunds`, điểm mở rộng. Hoàn tiền khi **hủy đơn** đã làm. API đổi trả trả `501` trong MVP. |
| Job giả lập hãng vận chuyển hoạt động ra sao? | Quét vận đơn đến hạn bằng `SKIP LOCKED` rồi gọi cùng hàm chuyển trạng thái như admin (actor `CARRIER_SIMULATOR`), nên cùng kiểm tra hợp lệ và lịch sử; có thể cấu hình tỷ lệ giao thất bại để demo. |
| ERD tham khảo vẽ một database chung, sao không làm theo? | ERD chỉ để tham khảo nghiệp vụ. Dự án giữ mỗi service một database; khóa ngoại vượt ranh giới service được thay bằng tham chiếu logic, snapshot và API nội bộ. Từ ERD chỉ lấy những gì thật sự thiếu: ngưỡng sắp hết, người thực hiện và lý do trong nhật ký kho, giá niêm yết trên dòng đơn (`DOI_CHIEU_ERD.md`). |
| Sao điều chỉnh kho phải có lý do và mã điều chỉnh? | Để kiểm toán (ai, khi nào, vì sao) và để gửi lại không bị áp dụng hai lần; DB chặn điều chỉnh thiếu admin hoặc lý do, khóa UNIQUE chặn trùng mã. |

## 7. Danh sách kiểm tra trước ngày nộp

- [ ] `docker compose up -d` chạy từ máy sạch, có `.env.example`, không lộ bí mật trong repository.
- [ ] Đã chạy thử hủy đơn (trước/sau đóng gói) và job giả lập hãng vận chuyển; O1–O5 và R1–R4 trả 0 dòng.
- [ ] Đã trả lời 12 câu hỏi cần xác nhận ở `DANH_MUC_NGHIEP_VU.md` §4 và cập nhật các giá trị giả định.
- [ ] Mọi mục ở mục 2 (ít nhất các mục "Yêu cầu chung" và "Nên có") có bằng chứng demo.
- [ ] Bộ test T1–T60 chạy tự động; có kết quả đối soát R1–R4, O1–O5 sạch.
- [ ] Báo cáo có số liệu đo thật và phần hạn chế.
- [ ] Mỗi thành viên giải thích được toàn bộ luồng checkout và Flash Sale (không chỉ phần mình viết).
- [ ] Đã tập demo ít nhất 2 lần và có video dự phòng.
- [ ] Ảnh và dữ liệu demo là tự tạo hoặc được phép dùng.
