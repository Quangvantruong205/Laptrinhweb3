package com.fashionshop.platform.security;

import java.time.Duration;
import java.util.List;
import java.util.Map;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;
import org.springframework.core.io.Resource;

/**
 * @param publicPaths đường dẫn không cần đăng nhập, dạng {@code "GET /api/v1/products/**"}, hoặc {@code "/path"} cho
 *     mọi method
 */
@ConfigurationProperties("fashion.security")
public record PlatformSecurityProperties(
        @DefaultValue Jwt jwt,
        @DefaultValue List<String> publicPaths,
        @DefaultValue ServiceToken serviceToken) {

    public record Jwt(
            Resource publicKeyLocation,
            @DefaultValue("auth-service") String issuer) {}

    /**
     * @param trustedCallers tên service được gọi /internal/** -> secret của service đó. Khai báo trong YAML, vì tên biến
     *     môi trường làm mất dấu gạch ngang trong tên service
     */
    public record ServiceToken(
            String secret,
            @DefaultValue("PT2M") Duration ttl,
            @DefaultValue Map<String, String> trustedCallers) {}
}
