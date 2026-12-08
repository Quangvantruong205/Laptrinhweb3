# syntax=docker/dockerfile:1
# Image dùng chung cho mọi service Spring. Build từ gốc repo:
#   docker build -f infrastructure/docker/spring-service.Dockerfile \
#     --build-arg SERVICE=product-service --build-arg PORT=8082 -t fashion-shop-product-service .

FROM eclipse-temurin:21-jdk-alpine AS build
WORKDIR /workspace
COPY . .
ARG SERVICE
# Gọi qua sh vì commit từ Windows làm mvnw mất quyền thực thi
RUN --mount=type=cache,target=/root/.m2 \
    sh ./mvnw -B -ntp -q -pl "services/${SERVICE:?Pass --build-arg SERVICE=<directory under services/>}" -am \
        package -Dmaven.test.skip=true
# Thư viện ít thay đổi hơn mã nên tách thành layer riêng để build lại nhanh
RUN java -Djarmode=tools -jar services/$SERVICE/target/$SERVICE-*.jar extract --layers --launcher --destination /layers

FROM eclipse-temurin:21-jre-alpine
# UID 1000 trùng user đầu tiên trên đa số máy Linux nên đọc được khoá mount từ máy host
RUN addgroup -g 1000 app && adduser -D -u 1000 -G app app
WORKDIR /app
COPY --from=build /layers/dependencies/ ./
COPY --from=build /layers/spring-boot-loader/ ./
COPY --from=build /layers/snapshot-dependencies/ ./
COPY --from=build /layers/application/ ./
USER app

ARG PORT=8080
# Spring thay ${HOSTNAME:} lúc khởi động nên mỗi bản sao ghi log kèm id container của mình
ENV SERVER_PORT=$PORT \
    TZ=UTC \
    JAVA_TOOL_OPTIONS="-Xmx256m -XX:+ExitOnOutOfMemoryError" \
    LOGGING_STRUCTURED_FORMAT_CONSOLE=ecs \
    LOGGING_STRUCTURED_ECS_SERVICE_NODENAME=\${HOSTNAME:}
EXPOSE $PORT
HEALTHCHECK --interval=10s --timeout=3s --start-period=120s --start-interval=5s --retries=3 \
    CMD wget -q -O /dev/null "http://127.0.0.1:$SERVER_PORT/actuator/health" || exit 1
ENTRYPOINT ["java", "org.springframework.boot.loader.launch.JarLauncher"]
