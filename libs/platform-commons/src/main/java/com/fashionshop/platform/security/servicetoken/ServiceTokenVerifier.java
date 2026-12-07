package com.fashionshop.platform.security.servicetoken;

import com.fashionshop.platform.security.servicetoken.ServiceTokens.InvalidServiceTokenException;
import com.nimbusds.jwt.JWTParser;
import java.text.ParseException;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtClaimNames;
import org.springframework.security.oauth2.jwt.JwtClaimValidator;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.JwtIssuerValidator;
import org.springframework.security.oauth2.jwt.JwtTimestampValidator;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.util.StringUtils;

public class ServiceTokenVerifier {

    private static final Duration CLOCK_SKEW = Duration.ofSeconds(30);

    private final Map<String, JwtDecoder> decoders = new LinkedHashMap<>();

    public ServiceTokenVerifier(String audience, Map<String, String> trustedCallers, Clock clock) {
        trustedCallers.forEach((caller, secret) -> {
            if (StringUtils.hasText(secret)) {
                decoders.put(caller, decoder(caller, audience, secret, clock));
            }
        });
    }

    public Set<String> trustedCallers() {
        return decoders.keySet();
    }

    public ServicePrincipal verify(String token) {
        // iss quyết định dùng khoá nào nên phải đọc iss trước khi kiểm chữ ký; sau đó decoder kiểm tra lại toàn bộ
        String caller;
        try {
            caller = JWTParser.parse(token).getJWTClaimsSet().getIssuer();
        } catch (ParseException e) {
            throw new InvalidServiceTokenException("Malformed service token");
        }
        JwtDecoder decoder = caller == null ? null : decoders.get(caller);
        if (decoder == null) {
            throw new InvalidServiceTokenException("Untrusted caller: " + caller);
        }
        try {
            String userId = decoder.decode(token).getClaimAsString(ServiceTokens.USER_CLAIM);
            return new ServicePrincipal(caller, userId == null ? null : UUID.fromString(userId));
        } catch (JwtException | IllegalArgumentException e) {
            throw new InvalidServiceTokenException("Invalid service token from " + caller + ": " + e.getMessage());
        }
    }

    private static JwtDecoder decoder(String caller, String audience, String secret, Clock clock) {
        NimbusJwtDecoder decoder = NimbusJwtDecoder.withSecretKey(ServiceTokens.key(secret))
                .macAlgorithm(MacAlgorithm.HS256)
                .build();
        JwtTimestampValidator timestamps = new JwtTimestampValidator(CLOCK_SKEW);
        timestamps.setClock(clock);
        decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(List.of(
                timestamps,
                new JwtIssuerValidator(caller),
                new JwtClaimValidator<List<String>>(JwtClaimNames.AUD, aud -> aud != null && aud.contains(audience)),
                shortLived(clock))));
        return decoder;
    }

    private static OAuth2TokenValidator<Jwt> shortLived(Clock clock) {
        return jwt -> {
            Instant issuedAt = jwt.getIssuedAt();
            Instant expiresAt = jwt.getExpiresAt();
            boolean valid = issuedAt != null
                    && expiresAt != null
                    && !issuedAt.isAfter(clock.instant().plus(CLOCK_SKEW))
                    && !expiresAt.isAfter(issuedAt.plus(ServiceTokens.MAX_TTL));
            return valid
                    ? OAuth2TokenValidatorResult.success()
                    : OAuth2TokenValidatorResult.failure(new OAuth2Error(
                            "invalid_token",
                            "Service token must expire within " + ServiceTokens.MAX_TTL + " of iat",
                            null));
        };
    }
}
