package com.fashionshop.auth.token.domain;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class RefreshTokenTest {

    private static final Instant NOW = Instant.parse("2026-12-07T08:00:00Z");

    @Test
    void aTokenIsExpiredFromItsExpiryInstantOn() {
        RefreshToken token = issue(NOW.plus(Duration.ofDays(7)));

        assertThat(token.isExpired(NOW.plus(Duration.ofDays(7)).minusNanos(1000)))
                .isFalse();
        assertThat(token.isExpired(NOW.plus(Duration.ofDays(7)))).isTrue();
    }

    @Test
    void rotationRevokesTheTokenAndPointsToItsSuccessor() {
        RefreshToken current = issue(NOW.plus(Duration.ofDays(7)));
        RefreshToken next = issue(NOW.plus(Duration.ofDays(8)));

        current.replaceBy(next, NOW.plusSeconds(30));

        assertThat(current.isRevoked()).isTrue();
        assertThat(current.wasRotated()).isTrue();
        assertThat(current.getRevokedAt()).isEqualTo(NOW.plusSeconds(30));
        assertThat(next.isRevoked()).isFalse();
    }

    private static RefreshToken issue(Instant expiresAt) {
        return RefreshToken.issue(
                UUID.randomUUID(), UUID.randomUUID(), UUID.randomUUID().toString(), NOW, expiresAt);
    }
}
