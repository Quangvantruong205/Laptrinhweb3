package com.fashionshop.platform.security.servicetoken;

import com.nimbusds.jose.jwk.source.ImmutableSecret;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.util.StringUtils;

public class ServiceTokenIssuer {

    private final String caller;
    private final JwtEncoder encoder;
    private final Duration ttl;
    private final Clock clock;

    public ServiceTokenIssuer(String caller, String secret, Duration ttl, Clock clock) {
        if (ttl.isNegative() || ttl.isZero() || ttl.compareTo(ServiceTokens.MAX_TTL) > 0) {
            throw new IllegalArgumentException("Service token TTL must be between 0 and " + ServiceTokens.MAX_TTL);
        }
        this.caller = caller;
        this.encoder = StringUtils.hasText(secret)
                ? new NimbusJwtEncoder(new ImmutableSecret<>(ServiceTokens.key(secret)))
                : null;
        this.ttl = ttl;
        this.clock = clock;
    }

    public String issue(String audience, UUID userId) {
        if (encoder == null) {
            throw new IllegalStateException("fashion.security.service-token.secret is not set: " + caller
                    + " cannot call /internal/** of " + audience);
        }
        Instant now = clock.instant();
        JwtClaimsSet.Builder claims = JwtClaimsSet.builder()
                .issuer(caller)
                .audience(List.of(audience))
                .issuedAt(now)
                .expiresAt(now.plus(ttl));
        if (userId != null) {
            claims.claim(ServiceTokens.USER_CLAIM, userId.toString());
        }
        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
        return encoder.encode(JwtEncoderParameters.from(header, claims.build())).getTokenValue();
    }
}
