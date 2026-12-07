package com.fashionshop.auth.config;

import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;
import org.springframework.core.io.Resource;

/** @param admin tài khoản admin tạo lúc khởi động khi có đủ email, mật khẩu và email đó chưa được đăng ký */
@ConfigurationProperties("fashion.auth")
public record AuthProperties(
        @DefaultValue Jwt jwt,
        @DefaultValue("7d") Duration refreshTokenTtl,
        @DefaultValue Admin admin) {

    public record Jwt(
            Resource privateKeyLocation,
            @DefaultValue("15m") Duration accessTokenTtl) {}

    public record Admin(String email, String password) {}
}
