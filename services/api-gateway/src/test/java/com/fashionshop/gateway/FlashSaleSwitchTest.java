package com.fashionshop.gateway;

import com.fashionshop.platform.test.TestJwts;
import java.util.UUID;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.SpringBootTest.WebEnvironment;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.reactive.server.WebTestClient;

@SpringBootTest(webEnvironment = WebEnvironment.RANDOM_PORT, properties = "fashion.features.flash-sale.enabled=false")
class FlashSaleSwitchTest {

    static final FakeService ORDER = FakeService.start("order-service");
    static final FakeService FLASH_SALE = FakeService.start("flash-sale-service");

    @DynamicPropertySource
    static void instances(DynamicPropertyRegistry registry) {
        registry.add("spring.cloud.discovery.client.simple.instances.order-service[0].uri", ORDER::uri);
        registry.add("spring.cloud.discovery.client.simple.instances.flash-sale-service[0].uri", FLASH_SALE::uri);
    }

    @AfterAll
    static void stopServices() {
        ORDER.stop();
        FLASH_SALE.stop();
    }

    @Autowired
    WebTestClient client;

    @Test
    void flashSaleRoutesDisappearWhileTheCoreKeepsWorking() {
        String token = TestJwts.admin(UUID.randomUUID());

        client.get().uri("/api/v1/flash-sales/active").exchange().expectStatus().isNotFound();
        client.get()
                .uri("/api/v1/admin/flash-sales")
                .headers(h -> h.setBearerAuth(token))
                .exchange()
                .expectStatus()
                .isNotFound();
        client.post()
                .uri("/api/v1/orders/flash-sale")
                .headers(h -> h.setBearerAuth(token))
                .exchange()
                .expectStatus()
                .isNotFound();
        client.post()
                .uri("/api/v1/orders")
                .headers(h -> h.setBearerAuth(token))
                .exchange()
                .expectStatus()
                .isOk()
                .expectBody()
                .jsonPath("$.service")
                .isEqualTo("order-service");
    }

    @Test
    void serviceWithoutInstancesIsUnavailable() {
        client.get()
                .uri("/api/v1/inventory/availability")
                .exchange()
                .expectStatus()
                .isEqualTo(503)
                .expectBody()
                .jsonPath("$.code")
                .isEqualTo("SERVICE_UNAVAILABLE");
    }
}
