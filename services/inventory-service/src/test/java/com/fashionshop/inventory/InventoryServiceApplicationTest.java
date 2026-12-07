package com.fashionshop.inventory;

import static com.fashionshop.platform.test.TestSecurity.passedSecurity;
import static org.springframework.http.HttpHeaders.AUTHORIZATION;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fashionshop.platform.test.MySqlContainerConfiguration;
import com.fashionshop.platform.test.RabbitMqContainerConfiguration;
import com.fashionshop.platform.test.TestSecurity;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest(
        properties = {
            "SERVICE_TOKEN_SECRET_ORDER=" + TestSecurity.SERVICE_SECRET,
            "SERVICE_TOKEN_SECRET_FLASHSALE=" + TestSecurity.SERVICE_SECRET
        })
@AutoConfigureMockMvc
@Import({MySqlContainerConfiguration.class, RabbitMqContainerConfiguration.class})
class InventoryServiceApplicationTest {

    @Autowired
    MockMvc mvc;

    @Test
    void startsOnTheMigratedSchemaWithPlatformSecurity() throws Exception {
        mvc.perform(get("/actuator/health")).andExpect(status().isOk());
        mvc.perform(get("/api/v1/inventory/availability")).andExpect(passedSecurity());
        mvc.perform(get("/api/v1/admin/inventory")).andExpect(status().isUnauthorized());
    }

    @Test
    void internalApiTrustsOrderAndFlashSale() throws Exception {
        mvc.perform(post("/internal/v1/reservations/batch")).andExpect(status().isUnauthorized());
        for (String caller : List.of("order-service", "flash-sale-service")) {
            mvc.perform(post("/internal/v1/reservations/batch")
                            .header(AUTHORIZATION, "Bearer " + TestSecurity.serviceToken(caller, "inventory-service")))
                    .andExpect(passedSecurity());
        }
        mvc.perform(post("/internal/v1/reservations/batch")
                        .header(
                                AUTHORIZATION,
                                "Bearer " + TestSecurity.serviceToken("product-service", "inventory-service")))
                .andExpect(status().isUnauthorized());
    }
}
