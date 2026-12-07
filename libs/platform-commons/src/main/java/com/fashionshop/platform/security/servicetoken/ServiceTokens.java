package com.fashionshop.platform.security.servicetoken;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.security.core.AuthenticationException;

public final class ServiceTokens {

    public static final String USER_CLAIM = "uid";
    public static final Duration MAX_TTL = Duration.ofMinutes(5);

    private static final int MIN_SECRET_BYTES = 32;

    private ServiceTokens() {}

    static SecretKey key(String secret) {
        byte[] bytes = secret.getBytes(StandardCharsets.UTF_8);
        if (bytes.length < MIN_SECRET_BYTES) {
            throw new IllegalStateException(
                    "Service token secrets need at least " + MIN_SECRET_BYTES + " bytes (HS256)");
        }
        return new SecretKeySpec(bytes, "HmacSHA256");
    }

    public static class InvalidServiceTokenException extends AuthenticationException {

        public InvalidServiceTokenException(String message) {
            super(message);
        }
    }
}
