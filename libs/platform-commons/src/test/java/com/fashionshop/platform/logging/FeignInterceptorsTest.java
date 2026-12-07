package com.fashionshop.platform.logging;

import static org.assertj.core.api.Assertions.assertThat;

import com.fashionshop.platform.security.servicetoken.ServicePrincipal;
import com.fashionshop.platform.security.servicetoken.ServiceTokenFeignInterceptor;
import com.fashionshop.platform.security.servicetoken.ServiceTokenIssuer;
import com.fashionshop.platform.security.servicetoken.ServiceTokenVerifier;
import feign.RequestTemplate;
import feign.Target;
import java.time.Clock;
import java.time.Duration;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.slf4j.MDC;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;

class FeignInterceptorsTest {

    static final String SECRET = "order-secret-0123456789abcdef0123456789abcdef";

    final ServiceTokenFeignInterceptor serviceTokens = new ServiceTokenFeignInterceptor(
            new ServiceTokenIssuer("order-service", SECRET, Duration.ofMinutes(2), Clock.systemUTC()));
    final ServiceTokenVerifier inventory =
            new ServiceTokenVerifier("inventory-service", Map.of("order-service", SECRET), Clock.systemUTC());

    @AfterEach
    void clear() {
        MDC.clear();
        SecurityContextHolder.clearContext();
    }

    static RequestTemplate request(String targetUrl, String path) {
        RequestTemplate template = new RequestTemplate().uri(path);
        template.feignTarget(new Target.HardCodedTarget<>(Object.class, "inventory-service", targetUrl));
        return template;
    }

    @Test
    void internalCallsCarryAServiceTokenForTheTargetAndTheCurrentUser() {
        UUID userId = UUID.randomUUID();
        Jwt jwt = Jwt.withTokenValue("t")
                .header("alg", "RS256")
                .subject(userId.toString())
                .build();
        SecurityContextHolder.getContext().setAuthentication(new JwtAuthenticationToken(jwt));
        RequestTemplate plain = request("http://inventory-service", "/internal/v1/reservations/batch");
        RequestTemplate withBasePath = request("http://inventory-service/internal/v1", "/reservations/batch");

        serviceTokens.apply(plain);
        serviceTokens.apply(withBasePath);

        for (RequestTemplate template : new RequestTemplate[] {plain, withBasePath}) {
            String header = template.headers().get("Authorization").iterator().next();
            assertThat(inventory.verify(header.substring("Bearer ".length())))
                    .isEqualTo(new ServicePrincipal("order-service", userId));
        }
    }

    @Test
    void publicApiCallsAreLeftAlone() {
        RequestTemplate template = request("http://inventory-service", "/api/v1/inventory/availability");

        serviceTokens.apply(template);

        assertThat(template.headers()).doesNotContainKey("Authorization");
    }

    @Test
    void correlationIdIsForwardedWhenPresent() {
        RequestTemplate without = request("http://inventory-service", "/internal/v1/x");
        new CorrelationFeignInterceptor().apply(without);
        MDC.put(Correlation.MDC_KEY, "trace-12345678");
        RequestTemplate with = request("http://inventory-service", "/internal/v1/x");
        new CorrelationFeignInterceptor().apply(with);

        assertThat(without.headers()).doesNotContainKey(Correlation.HEADER);
        assertThat(with.headers().get(Correlation.HEADER)).containsExactly("trace-12345678");
    }
}
