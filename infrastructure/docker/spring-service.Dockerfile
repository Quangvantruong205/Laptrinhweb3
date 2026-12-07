# syntax=docker/dockerfile:1
# Shared image for every Spring service. Build from the repository root:
#   docker build -f infrastructure/docker/spring-service.Dockerfile \
#     --build-arg SERVICE=product-service --build-arg PORT=8082 -t fashion-shop-product-service .

FROM eclipse-temurin:21-jdk-alpine AS build
WORKDIR /workspace
COPY . .
ARG SERVICE
# sh: mvnw loses its executable bit when committed from Windows
RUN --mount=type=cache,target=/root/.m2 \
    sh ./mvnw -B -ntp -q -pl "services/${SERVICE:?Pass --build-arg SERVICE=<directory under services/>}" -am \
        package -Dmaven.test.skip=true
# Dependencies change less often than the code, so they get their own image layers
RUN java -Djarmode=tools -jar services/$SERVICE/target/$SERVICE-*.jar extract --layers --launcher --destination /layers

FROM eclipse-temurin:21-jre-alpine
# UID 1000 matches the first user on most Linux hosts, so keys mounted from there stay readable
RUN addgroup -g 1000 app && adduser -D -u 1000 -G app app
WORKDIR /app
COPY --from=build /layers/dependencies/ ./
COPY --from=build /layers/spring-boot-loader/ ./
COPY --from=build /layers/snapshot-dependencies/ ./
COPY --from=build /layers/application/ ./
USER app

ARG PORT=8080
# Spring resolves ${HOSTNAME:} at startup, so every replica logs its own container id
ENV SERVER_PORT=$PORT \
    TZ=UTC \
    JAVA_TOOL_OPTIONS="-Xmx256m -XX:+ExitOnOutOfMemoryError" \
    LOGGING_STRUCTURED_FORMAT_CONSOLE=ecs \
    LOGGING_STRUCTURED_ECS_SERVICE_NODENAME=\${HOSTNAME:}
EXPOSE $PORT
HEALTHCHECK --interval=10s --timeout=3s --start-period=120s --start-interval=5s --retries=3 \
    CMD wget -q -O /dev/null "http://127.0.0.1:$SERVER_PORT/actuator/health" || exit 1
ENTRYPOINT ["java", "org.springframework.boot.loader.launch.JarLauncher"]
