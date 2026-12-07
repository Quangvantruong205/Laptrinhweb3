/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Địa chỉ gateway, ví dụ http://localhost:8080; để trống khi frontend chạy cùng origin với gateway. */
  readonly VITE_API_BASE_URL?: string
  readonly VITE_FEATURE_FLASH_SALE?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
