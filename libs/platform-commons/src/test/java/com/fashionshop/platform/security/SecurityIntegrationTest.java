package com.fashionshop.platform.security;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fashionshop.platform.testapp.TestApplication;
import com.fashionshop.platform.testapp.TestTokens;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;
import org.hamcrest.Matchers;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

@SpringBootTest(classes = TestApplication.class)
@AutoConfigureMockMvc
class SecurityIntegrationTest {

    static final UUID USER_ID = UUID.fromString("7c9e6679-7425-40de-944b-e07fc1f90ae7");

    @Autowired
    MockMvc mvc;

    @DynamicPropertySource
    static void jwtKey(DynamicPropertyRegistry registry) {
        registry.add("fashion.security.jwt.public-key-location", TestTokens::publicKeyLocation);
    }

    ResultActions call(String path, String token) throws Exception {
        return mvc.perform(token == null ? get(path) : get(path).header("Authorization", "Bearer " + token));
    }

    @Nested
    class UserTokens {

        @Test
        void missingTokenIsUnauthenticated() throws Exception {
            call("/api/v1/me", null)
                    .andExpect(status().isUnauthorized())
                    .andExpect(header().string("WWW-Authenticate", "Bearer"))
                    .andExpect(jsonPath("$.code").value("UNAUTHENTICATED"))
                    .andExpect(jsonPath("$.traceId").isString())
                    .andExpect(jsonPath("$.instance").value("/api/v1/me"));
        }

        @Test
        void rejectedTokensAreUnauthenticatedWithExpiredMessage() throws Exception {
            Instant later = Instant.now().plus(Duration.ofMinutes(10));
            String[] rejected = {
                TestTokens.userToken(
                        TestTokens.KEYS,
                        TestTokens.ISSUER,
                        USER_ID.toString(),
                        Instant.now().minusSeconds(120),
                        "USER"),
                TestTokens.userToken(TestTokens.KEYS, "someone-else", USER_ID.toString(), later, "USER"),
                TestTokens.userToken(TestTokens.OTHER_KEYS, TestTokens.ISSUER, USER_ID.toString(), later, "USER"),
                TestTokens.userToken(TestTokens.KEYS, TestTokens.ISSUER, "not-a-uuid", later, "USER"),
                TestTokens.serviceToken(
                        "order-service",
                        "inventory-service",
                        TestTokens.ORDER_SECRET,
                        Instant.now(),
                        Duration.ofMinutes(1),
                        null)
            };
            for (String token : rejected) {
                call("/api/v1/me", token)
                        .andExpect(status().isUnauthorized())
                        .andExpect(jsonPath("$.code").value("UNAUTHENTICATED"))
                        .andExpect(jsonPath("$.message").value(JwtSupport.INVALID_TOKEN_MESSAGE));
            }
        }

        @Test
        void validTokenResolvesCurrentUser() throws Exception {
            call("/api/v1/me", TestTokens.user(USER_ID, "USER"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.id").value(USER_ID.toString()))
                    .andExpect(jsonPath("$.roles", Matchers.contains("USER")));
        }

        @Test
        void adminPathsNeedAdminRole() throws Exception {
            call("/api/v1/admin/ping", TestTokens.user(USER_ID, "USER"))
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.code").value("FORBIDDEN"));
            call("/api/v1/admin/ping", TestTokens.user(USER_ID, "USER", "ADMIN"))
                    .andExpect(status().isOk());
        }

        @Test
        void methodSecurityFailuresAreProblemDetails() throws Exception {
            call("/api/v1/demo/admin-only", null)
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.code").value("UNAUTHENTICATED"));
            call("/api/v1/demo/admin-only", TestTokens.user(USER_ID, "USER"))
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.code").value("FORBIDDEN"));
            call("/api/v1/demo/admin-only", TestTokens.user(USER_ID, "ADMIN")).andExpect(status().isOk());
        }

        @Test
        void publicPathsAndHealthNeedNoToken() throws Exception {
            call("/api/v1/public/ping", null).andExpect(status().isOk());
            call("/actuator/health", null).andExpect(status().isOk());
        }
    }

    @Nested
    class ServiceTokens {

        String orderToken(String audience, Instant issuedAt, Duration ttl) {
            return TestTokens.serviceToken("order-service", audience, TestTokens.ORDER_SECRET, issuedAt, ttl, USER_ID);
        }

        @Test
        void trustedCallerReachesInternalApiWithUser() throws Exception {
            call("/internal/v1/whoami", orderToken("inventory-service", Instant.now(), Duration.ofMinutes(2)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.caller").value("order-service"))
                    .andExpect(jsonPath("$.userId").value(USER_ID.toString()));
        }

        @Test
        void internalApiRejectsEverythingElse() throws Exception {
            Instant now = Instant.now();
            String[] rejected = {
                null,
                TestTokens.user(USER_ID, "ADMIN"),
                orderToken("product-service", now, Duration.ofMinutes(2)),
                orderToken("inventory-service", now.minus(Duration.ofMinutes(10)), Duration.ofMinutes(2)),
                orderToken("inventory-service", now, Duration.ofMinutes(30)),
                TestTokens.serviceToken(
                        "flash-sale-service",
                        "inventory-service",
                        TestTokens.ORDER_SECRET,
                        now,
                        Duration.ofMinutes(1),
                        null),
                TestTokens.serviceToken(
                        "order-service",
                        "inventory-service",
                        TestTokens.ORDER_SECRET.replace('0', '1'),
                        now,
                        Duration.ofMinutes(1),
                        null)
            };
            for (String token : rejected) {
                call("/internal/v1/whoami", token)
                        .andExpect(status().isUnauthorized())
                        .andExpect(jsonPath("$.code").value("UNAUTHENTICATED"));
            }
        }
    }
}
