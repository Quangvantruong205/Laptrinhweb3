package com.fashionshop.platform.test;

import com.fashionshop.platform.security.JwtSupport;
import com.nimbusds.jose.jwk.JWKSet;
import com.nimbusds.jose.jwk.RSAKey;
import com.nimbusds.jose.jwk.source.ImmutableJWKSet;
import java.security.KeyPair;
import java.security.interfaces.RSAPublicKey;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.security.oauth2.jose.jws.SignatureAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;

public final class TestJwts {

    public static final String ISSUER = "auth-service";

    private static final KeyPair KEYS = TestKeys.KEYS;
    private static final JwtEncoder ENCODER =
            new NimbusJwtEncoder(new ImmutableJWKSet<>(new JWKSet(new RSAKey.Builder((RSAPublicKey) KEYS.getPublic())
                    .privateKey(KEYS.getPrivate())
                    .build())));

    private TestJwts() {}

    public static RSAPublicKey publicKey() {
        return (RSAPublicKey) KEYS.getPublic();
    }

    public static String publicKeyLocation() {
        return TestKeys.PUBLIC_KEY_LOCATION;
    }

    public static String privateKeyLocation() {
        return TestKeys.PRIVATE_KEY_LOCATION;
    }

    public static String user(UUID userId) {
        return token(userId, Duration.ofMinutes(15), "USER");
    }

    public static String admin(UUID userId) {
        return token(userId, Duration.ofMinutes(15), "USER", "ADMIN");
    }

    /** Muốn token đã hết hạn thì ttl phải nhỏ hơn -1 phút, vì decoder cho phép lệch giờ 60 giây. */
    public static String token(UUID userId, Duration ttl, String... roles) {
        Instant now = Instant.now();
        Instant expiresAt = now.plus(ttl);
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(ISSUER)
                .subject(userId.toString())
                .issuedAt(expiresAt.isAfter(now) ? now : expiresAt.minusSeconds(60))
                .expiresAt(expiresAt)
                .claim(JwtSupport.ROLES_CLAIM, List.of(roles))
                .build();
        JwsHeader header = JwsHeader.with(SignatureAlgorithm.RS256).build();
        return ENCODER.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
    }
}
