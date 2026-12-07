package com.fashionshop.platform.security.servicetoken;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.fashionshop.platform.security.servicetoken.ServiceTokens.InvalidServiceTokenException;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class ServiceTokenTest {

    static final String ORDER_SECRET = "order-secret-0123456789abcdef0123456789abcdef";
    static final Instant NOW = Instant.parse("2026-12-06T10:00:00Z");
    static final Clock CLOCK = Clock.fixed(NOW, ZoneOffset.UTC);

    final ServiceTokenIssuer orderIssuer =
            new ServiceTokenIssuer("order-service", ORDER_SECRET, Duration.ofMinutes(2), CLOCK);
    final ServiceTokenVerifier inventory =
            new ServiceTokenVerifier("inventory-service", Map.of("order-service", ORDER_SECRET), CLOCK);

    @Test
    void roundTripCarriesCallerAndUser() {
        UUID userId = UUID.randomUUID();

        ServicePrincipal principal = inventory.verify(orderIssuer.issue("inventory-service", userId));

        assertThat(principal).isEqualTo(new ServicePrincipal("order-service", userId));
        assertThat(inventory
                        .verify(orderIssuer.issue("inventory-service", null))
                        .userId())
                .isNull();
    }

    @Test
    void tokenForAnotherServiceIsRejected() {
        String token = orderIssuer.issue("product-service", null);

        assertThatThrownBy(() -> inventory.verify(token)).isInstanceOf(InvalidServiceTokenException.class);
    }

    @Test
    void expiredTokenIsRejected() {
        String token = orderIssuer.issue("inventory-service", null);
        ServiceTokenVerifier later = new ServiceTokenVerifier(
                "inventory-service", Map.of("order-service", ORDER_SECRET), Clock.offset(CLOCK, Duration.ofMinutes(3)));

        assertThatThrownBy(() -> later.verify(token)).isInstanceOf(InvalidServiceTokenException.class);
    }

    @Test
    void tokenIssuedInTheFutureIsRejected() {
        ServiceTokenIssuer skewed = new ServiceTokenIssuer(
                "order-service", ORDER_SECRET, Duration.ofMinutes(2), Clock.offset(CLOCK, Duration.ofHours(1)));

        assertThatThrownBy(() -> inventory.verify(skewed.issue("inventory-service", null)))
                .isInstanceOf(InvalidServiceTokenException.class);
    }

    @Test
    void tamperedOrUnknownTokensAreRejected() {
        String token = orderIssuer.issue("inventory-service", null);
        String tampered = token.substring(0, token.length() - 2) + (token.endsWith("A") ? "BB" : "AA");
        ServiceTokenIssuer impostor = new ServiceTokenIssuer(
                "flash-sale-service", ORDER_SECRET.replace('0', '9'), Duration.ofMinutes(1), CLOCK);

        assertThatThrownBy(() -> inventory.verify(tampered)).isInstanceOf(InvalidServiceTokenException.class);
        assertThatThrownBy(() -> inventory.verify("not-a-jwt")).isInstanceOf(InvalidServiceTokenException.class);
        assertThatThrownBy(() -> inventory.verify(impostor.issue("inventory-service", null)))
                .isInstanceOf(InvalidServiceTokenException.class);
    }

    @Test
    void configurationMistakesFailFast() {
        assertThatThrownBy(() -> new ServiceTokenIssuer("order-service", "too-short", Duration.ofMinutes(1), CLOCK))
                .isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> new ServiceTokenIssuer("order-service", ORDER_SECRET, Duration.ofMinutes(6), CLOCK))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new ServiceTokenIssuer("order-service", "", Duration.ofMinutes(1), CLOCK)
                        .issue("inventory-service", null))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("fashion.security.service-token.secret");
        assertThat(new ServiceTokenVerifier("inventory-service", Map.of("order-service", ""), CLOCK).trustedCallers())
                .isEmpty();
    }
}
