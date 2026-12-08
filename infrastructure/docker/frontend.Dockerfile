# syntax=docker/dockerfile:1
# Build từ gốc repo: docker build -f infrastructure/docker/frontend.Dockerfile -t fashion-shop-frontend .

FROM node:24-alpine AS build
WORKDIR /src/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund
COPY frontend/ ./
ARG VITE_FEATURE_FLASH_SALE=true
# Không đặt VITE_API_BASE_URL: trình duyệt gọi /api cùng origin, Nginx chuyển tiếp sang gateway
ENV VITE_FEATURE_FLASH_SALE=$VITE_FEATURE_FLASH_SALE
RUN npm run build

FROM nginx:stable-alpine
COPY infrastructure/docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /src/frontend/dist /usr/share/nginx/html
HEALTHCHECK --interval=10s --timeout=3s --start-period=10s --retries=3 \
    CMD wget -q -O /dev/null http://127.0.0.1/ || exit 1
