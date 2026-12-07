package com.fashionshop.flashsale;

import static com.fashionshop.platform.test.TestSecurity.passedSecurity;
import static org.springframework.http.HttpHeaders.AUTHORIZATION;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fashionshop.platform.test.MySqlContainerConfiguration;
import com.fashionshop.platform.test.RedisContainerConfiguration;
import com.fashionshop.platform.test.TestSecurity;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest(properties = {"SERVICE_TOKEN_SECRET_ORDER=" + TestSecurity.SERVICE_SECRET})
@AutoConfigureMockMvc
@Import({MySqlContainerConfiguration.class, RedisContainerConfiguration.class})
class FlashSaleServiceApplicationTest {

    @Autowired
    MockMvc mvc;

    @Test
    void startsOnTheMigratedSchemaWithPlatformSecurity() throws Exception {
        mvc.perform(get("/actuator/health")).andExpect(status().isOk());
        mvc.perform(get("/api/v1/flash-sales/active")).andExpect(passedSecurity());
        mvc.perform(get("/api/v1/flash-sales/7c9e6679-7425-40de-944b-e07fc1f90ae7"))
                .andExpect(passedSecurity());
        mvc.perform(get("/api/v1/admin/flash-sales")).andExpect(status().isUnauthorized());
    }

    @Test
    void internalApiTrustsOrderOnly() throws Exception {
        mvc.perform(get("/internal/v1/flash-sales/items/1/validate")).andExpect(status().isUnauthorized());
        for (String caller : List.of("order-service")) {
            mvc.perform(get("/internal/v1/flash-sales/items/1/validate")
                            .header(AUTHORIZATION, "Bearer " + TestSecurity.serviceToken(caller, "flash-sale-service")))
                    .andExpect(passedSecurity());
        }
        mvc.perform(get("/internal/v1/flash-sales/items/1/validate")
                        .header(
                                AUTHORIZATION,
                                "Bearer " + TestSecurity.serviceToken("inventory-service", "flash-sale-service")))
                .andExpect(status().isUnauthorized());
    }
}
