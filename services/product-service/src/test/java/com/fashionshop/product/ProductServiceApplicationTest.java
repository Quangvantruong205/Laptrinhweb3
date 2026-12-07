package com.fashionshop.product;

import static com.fashionshop.platform.test.TestSecurity.passedSecurity;
import static org.springframework.http.HttpHeaders.AUTHORIZATION;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fashionshop.platform.test.TestSecurity;
import java.util.List;
import org.junit.jupiter.api.Test;

class ProductServiceApplicationTest extends ProductIntegrationTest {

    @Test
    void startsOnTheMigratedSchemaWithPlatformSecurity() throws Exception {
        mvc.perform(get("/actuator/health")).andExpect(status().isOk());
        for (String path : List.of(
                "/api/v1/categories", "/api/v1/collections/summer", "/api/v1/products", "/api/v1/products/ao-thun")) {
            mvc.perform(get(path)).andExpect(passedSecurity());
        }
        mvc.perform(post("/api/v1/admin/products")).andExpect(status().isUnauthorized());
    }

    @Test
    void internalApiTrustsOrderInventoryAndFlashSale() throws Exception {
        mvc.perform(post("/internal/v1/variants/batch-get")).andExpect(status().isUnauthorized());
        for (String caller : List.of("order-service", "inventory-service", "flash-sale-service")) {
            mvc.perform(post("/internal/v1/variants/batch-get")
                            .header(AUTHORIZATION, "Bearer " + TestSecurity.serviceToken(caller, "product-service")))
                    .andExpect(passedSecurity());
        }
        mvc.perform(post("/internal/v1/variants/batch-get")
                        .header(
                                AUTHORIZATION,
                                "Bearer " + TestSecurity.serviceToken("auth-service", "product-service")))
                .andExpect(status().isUnauthorized());
    }
}
