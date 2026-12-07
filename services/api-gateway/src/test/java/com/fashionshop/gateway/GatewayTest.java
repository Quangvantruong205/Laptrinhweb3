package com.fashionshop.gateway;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.http.HttpHeaders.AUTHORIZATION;

import com.fashionshop.platform.security.JwtSupport;
import com.fashionshop.platform.test.TestJwts;
import java.time.Duration;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.SpringBootTest.WebEnvironment;
import org.springframework.http.MediaType;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.reactive.server.EntityExchangeResult;
import org.springframework.test.web.reactive.server.WebTestClient;
import org.springframework.test.web.reactive.server.WebTestClient.ResponseSpec;

@SpringBootTest(webEnvironment = WebEnvironment.RANDOM_PORT)
class GatewayTest {

    static final FakeService AUTH = FakeService.start("auth-service");
    static final FakeService PRODUCT = FakeService.start("product-service");
    static final FakeService ORDER = FakeService.start("order-service");
    static final FakeService FLASH_SALE = FakeService.start("flash-sale-service");
    static final String STOPPED = FakeService.stoppedInstanceUri();
    static final UUID USER_ID = UUID.fromString("7c9e6679-7425-40de-944b-e07fc1f90ae7");

    @DynamicPropertySource
    static void instances(DynamicPropertyRegistry registry) {
        String instances = "spring.cloud.discovery.client.simple.instances.";
        registry.add(instances + "auth-service[0].uri", AUTH::uri);
        registry.add(instances + "product-service[0].uri", () -> STOPPED);
        registry.add(instances + "product-service[1].uri", PRODUCT::uri);
        registry.add(instances + "inventory-service[0].uri", () -> STOPPED);
        registry.add(instances + "order-service[0].uri", ORDER::uri);
        registry.add(instances + "flash-sale-service[0].uri", FLASH_SALE::uri);
    }

    @AfterAll
    static void stopServices() {
        for (FakeService service : new FakeService[] {AUTH, PRODUCT, ORDER, FLASH_SALE}) {
            service.stop();
        }
    }

    @Autowired
    WebTestClient client;

    ResponseSpec get(String path, String token) {
        return client.get()
                .uri(path)
                .headers(headers -> {
                    if (token != null) {
                        headers.setBearerAuth(token);
                    }
                })
                .exchange();
    }

    @Test
    void publicPathsReachTheOwningServiceWithoutToken() {
        get("/api/v1/products/ao-thun", null)
                .expectStatus()
                .isOk()
                .expectBody()
                .jsonPath("$.service")
                .isEqualTo("product-service")
                .jsonPath("$.path")
                .isEqualTo("/api/v1/products/ao-thun");
        get("/api/v1/flash-sales/active", null)
                .expectStatus()
                .isOk()
                .expectBody()
                .jsonPath("$.service")
                .isEqualTo("flash-sale-service");
        client.post()
                .uri("/api/v1/auth/login")
                .exchange()
                .expectStatus()
                .isOk()
                .expectBody()
                .jsonPath("$.service")
                .isEqualTo("auth-service");
    }

    @Test
    void getIsRetriedOnAnotherInstanceWhenOneHasStopped() {
        for (int i = 0; i < 4; i++) {
            get("/api/v1/categories", null).expectStatus().isOk();
        }
    }

    @Test
    void protectedPathsNeedAValidToken() {
        get("/api/v1/orders", null)
                .expectStatus()
                .isUnauthorized()
                .expectHeader()
                .valueEquals("WWW-Authenticate", "Bearer")
                .expectHeader()
                .contentType(MediaType.APPLICATION_PROBLEM_JSON)
                .expectBody()
                .jsonPath("$.code")
                .isEqualTo("UNAUTHENTICATED")
                .jsonPath("$.instance")
                .isEqualTo("/api/v1/orders")
                .jsonPath("$.traceId")
                .isNotEmpty();
        get("/api/v1/orders", TestJwts.token(USER_ID, Duration.ofMinutes(-5), "USER"))
                .expectStatus()
                .isUnauthorized()
                .expectBody()
                .jsonPath("$.message")
                .isEqualTo(JwtSupport.INVALID_TOKEN_MESSAGE);
    }

    @Test
    void verifiedUserIsForwardedAndClientUserHeadersAreDropped() {
        client.get()
                .uri("/api/v1/orders")
                .header(AUTHORIZATION, "Bearer " + TestJwts.user(USER_ID))
                .header("X-User-Id", "someone-else")
                .header("X-User-Roles", "ADMIN")
                .exchange()
                .expectStatus()
                .isOk()
                .expectBody()
                .jsonPath("$.service")
                .isEqualTo("order-service")
                .jsonPath("$.userId")
                .isEqualTo(USER_ID.toString())
                .jsonPath("$.roles")
                .isEqualTo("USER")
                .jsonPath("$.authorization")
                .isEqualTo(true);
        client.get()
                .uri("/api/v1/products")
                .header("X-User-Id", "someone-else")
                .exchange()
                .expectBody()
                .jsonPath("$.userId")
                .isEmpty();
    }

    @Test
    void adminPathsNeedTheAdminRole() {
        get("/api/v1/admin/orders", TestJwts.user(USER_ID))
                .expectStatus()
                .isForbidden()
                .expectBody()
                .jsonPath("$.code")
                .isEqualTo("FORBIDDEN");
        get("/api/v1/admin/orders", TestJwts.admin(USER_ID))
                .expectStatus()
                .isOk()
                .expectBody()
                .jsonPath("$.roles")
                .isEqualTo("ADMIN,USER");
    }

    @Test
    void internalApisAreClosedToTheOutside() {
        client.post()
                .uri("/internal/v1/reservations/batch")
                .exchange()
                .expectStatus()
                .isUnauthorized();
        client.post()
                .uri("/internal/v1/reservations/batch")
                .header(AUTHORIZATION, "Bearer " + TestJwts.admin(USER_ID))
                .exchange()
                .expectStatus()
                .isForbidden();
    }

    @Test
    void unknownPathsAndStoppedServicesAnswerWithProblemDetails() {
        get("/api/v1/unknown", TestJwts.user(USER_ID))
                .expectStatus()
                .isNotFound()
                .expectBody()
                .jsonPath("$.code")
                .isEqualTo("NOT_FOUND");
        get("/api/v1/inventory/availability?variantIds=1", null)
                .expectStatus()
                .isEqualTo(503)
                .expectHeader()
                .contentType(MediaType.APPLICATION_PROBLEM_JSON)
                .expectBody()
                .jsonPath("$.code")
                .isEqualTo("SERVICE_UNAVAILABLE")
                .jsonPath("$.traceId")
                .isNotEmpty();
    }

    @Test
    void correlationIdIsKeptOrCreatedAndForwarded() {
        client.get()
                .uri("/api/v1/products")
                .header("X-Correlation-Id", "trace-from-client-1")
                .header("Origin", "http://localhost:5173")
                .exchange()
                .expectHeader()
                .valueEquals("X-Correlation-Id", "trace-from-client-1")
                .expectHeader()
                .values("Vary", vary -> assertThat(vary).doesNotHaveDuplicates())
                .expectBody()
                .jsonPath("$.correlationId")
                .isEqualTo("trace-from-client-1");

        EntityExchangeResult<Map> created = client.get()
                .uri("/api/v1/products")
                .header("X-Correlation-Id", "not valid!")
                .exchange()
                .expectBody(Map.class)
                .returnResult();

        String traceId = created.getResponseHeaders().getFirst("X-Correlation-Id");
        assertThat(traceId).matches("[0-9a-f]{32}");
        assertThat(created.getResponseBody()).containsEntry("correlationId", traceId);
    }

    @Test
    void corsAllowsOnlyTheConfiguredFrontend() {
        client.options()
                .uri("/api/v1/orders")
                .header("Origin", "http://localhost:5173")
                .header("Access-Control-Request-Method", "POST")
                .header("Access-Control-Request-Headers", "authorization,idempotency-key")
                .exchange()
                .expectStatus()
                .isOk()
                .expectHeader()
                .valueEquals("Access-Control-Allow-Origin", "http://localhost:5173");
        client.options()
                .uri("/api/v1/orders")
                .header("Origin", "https://evil.example")
                .header("Access-Control-Request-Method", "POST")
                .exchange()
                .expectStatus()
                .isForbidden();
    }

    @Test
    void healthIsPublic() {
        get("/actuator/health", null).expectStatus().isOk();
    }
}
