package com.fashionshop.auth.token.application;

import com.fashionshop.auth.config.AuthProperties;
import com.fashionshop.auth.user.domain.User;
import com.fashionshop.platform.security.JwtSupport;
import com.fashionshop.platform.security.PlatformSecurityProperties;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import org.springframework.security.oauth2.jose.jws.SignatureAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Component;

@Component
public class AccessTokenIssuer {

    private final JwtEncoder encoder;
    private final String issuer;
    private final Duration ttl;
    private final Clock clock;

    AccessTokenIssuer(JwtEncoder encoder, PlatformSecurityProperties security, AuthProperties properties, Clock clock) {
        this.encoder = encoder;
        this.issuer = security.jwt().issuer();
        this.ttl = properties.jwt().accessTokenTtl();
        this.clock = clock;
    }

    public AccessToken issue(User user) {
        Instant now = clock.instant();
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(issuer)
                .subject(user.getId().toString())
                .issuedAt(now)
                .expiresAt(now.plus(ttl))
                .claim(JwtSupport.ROLES_CLAIM, user.roleNames())
                .build();
        JwsHeader header = JwsHeader.with(SignatureAlgorithm.RS256).build();
        String value = encoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
        return new AccessToken(value, ttl);
    }

    public record AccessToken(String value, Duration ttl) {}
}
