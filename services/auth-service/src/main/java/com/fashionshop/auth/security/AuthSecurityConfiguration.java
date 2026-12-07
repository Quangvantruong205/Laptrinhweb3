package com.fashionshop.auth.security;

import com.fashionshop.auth.config.AuthProperties;
import com.fashionshop.platform.security.JwtSupport;
import com.fashionshop.platform.security.PlatformSecurityProperties;
import com.nimbusds.jose.jwk.JWKSet;
import com.nimbusds.jose.jwk.RSAKey;
import com.nimbusds.jose.jwk.source.ImmutableJWKSet;
import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.security.interfaces.RSAPrivateKey;
import java.security.interfaces.RSAPublicKey;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.Resource;
import org.springframework.security.converter.RsaKeyConverters;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;

@Configuration(proxyBeanMethods = false)
@EnableConfigurationProperties(AuthProperties.class)
class AuthSecurityConfiguration {

    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    JwtEncoder jwtEncoder(AuthProperties properties, PlatformSecurityProperties security) {
        RSAPrivateKey privateKey = readPrivateKey(properties.jwt().privateKeyLocation());
        RSAPublicKey publicKey = JwtSupport.readPublicKey(security.jwt().publicKeyLocation());
        // Báo lỗi ngay khi khởi động: token ký bằng cặp khoá khác sẽ bị gateway và mọi service từ chối
        if (!privateKey.getModulus().equals(publicKey.getModulus())) {
            throw new IllegalStateException("The JWT private key does not belong to the public key "
                    + security.jwt().publicKeyLocation()
                    + ": both must come from the same scripts/gen-dev-keys.sh run");
        }
        RSAKey key = new RSAKey.Builder(publicKey).privateKey(privateKey).build();
        return new NimbusJwtEncoder(new ImmutableJWKSet<>(new JWKSet(key)));
    }

    private static RSAPrivateKey readPrivateKey(Resource location) {
        if (location == null || !location.exists()) {
            throw new IllegalStateException("JWT private key not found at " + location
                    + ": run scripts/gen-dev-keys.sh or set AUTH_JWT_PRIVATE_KEY_PATH");
        }
        try (InputStream in = location.getInputStream()) {
            return RsaKeyConverters.pkcs8().convert(in);
        } catch (IOException e) {
            throw new UncheckedIOException("Cannot read JWT private key " + location, e);
        }
    }
}
