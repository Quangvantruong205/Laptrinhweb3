package com.fashionshop.platform.autoconfigure;

import java.util.HashMap;
import java.util.Map;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.env.EnvironmentPostProcessor;
import org.springframework.core.Ordered;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.core.env.MapPropertySource;
import org.springframework.core.env.Profiles;

public class PlatformEnvironmentPostProcessor implements EnvironmentPostProcessor, Ordered {

    public static final String PROPERTY_SOURCE_NAME = "fashionPlatformDefaults";

    private static final Map<String, Object> DEFAULTS = Map.ofEntries(
            Map.entry("management.endpoints.web.exposure.include", "health,info"),
            Map.entry("management.endpoint.health.probes.enabled", "true"),
            Map.entry("spring.jackson.time-zone", "UTC"),
            Map.entry("spring.data.web.pageable.default-page-size", "20"),
            Map.entry("spring.data.web.pageable.max-page-size", "100"),
            Map.entry("logging.pattern.correlation", "[%X{traceId:-}] "),
            Map.entry(
                    "fashion.security.jwt.public-key-location",
                    // Đường dẫn tính từ thư mục module, là thư mục chạy khi dùng IDE hoặc spring-boot:run
                    "file:${JWT_PUBLIC_KEY_PATH:../../infrastructure/keys/jwt-public.pem}"),
            // Chỉ auth-service đọc; để ở đây để test đổi cả cặp khoá ở một chỗ
            Map.entry(
                    "fashion.auth.jwt.private-key-location",
                    "file:${AUTH_JWT_PRIVATE_KEY_PATH:../../infrastructure/keys/jwt-private.pem}"),
            Map.entry(
                    "eureka.client.service-url.defaultZone",
                    "http://${EUREKA_USER:eureka}:${EUREKA_PASSWORD:}@${EUREKA_HOST:localhost}:${EUREKA_PORT:8761}/eureka/"),
            Map.entry("eureka.instance.prefer-ip-address", "true"));

    // Profile demo (EUR-01): instance bị tắt sẽ biến khỏi Eureka và khỏi cache của bên gọi sau vài giây
    private static final Map<String, Object> DEMO_DEFAULTS = Map.of(
            "eureka.instance.lease-renewal-interval-in-seconds", "5",
            "eureka.instance.lease-expiration-duration-in-seconds", "10",
            "eureka.client.registry-fetch-interval-seconds", "5",
            "spring.cloud.loadbalancer.cache.ttl", "5s");

    @Override
    public void postProcessEnvironment(ConfigurableEnvironment environment, SpringApplication application) {
        Map<String, Object> defaults = new HashMap<>(DEFAULTS);
        if (environment.acceptsProfiles(Profiles.of("demo"))) {
            defaults.putAll(DEMO_DEFAULTS);
        }
        environment.getPropertySources().addLast(new MapPropertySource(PROPERTY_SOURCE_NAME, defaults));
    }

    // Chạy trước post-processor của platform-test để giá trị mặc định khi test đè lên các giá trị này
    @Override
    public int getOrder() {
        return Ordered.LOWEST_PRECEDENCE - 1;
    }
}
