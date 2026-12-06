# API

- `public/` — API qua Gateway (`/api/v1/**`).
- `internal/` — API nội bộ (`/internal/v1/**`), chỉ gọi giữa các service (kèm service token), **không** qua Gateway.

Hợp đồng API được ghi tại đây (OpenAPI hoặc `API_SPECIFICATION.md`); mỗi service phía gọi tự định nghĩa DTO cho Feign client.
