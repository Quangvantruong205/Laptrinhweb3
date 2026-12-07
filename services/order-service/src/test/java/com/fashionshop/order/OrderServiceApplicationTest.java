package com.fashionshop.order;

import static com.fashionshop.platform.test.TestSecurity.passedSecurity;
import static org.springframework.http.HttpHeaders.AUTHORIZATION;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fashionshop.platform.test.MySqlContainerConfiguration;
import com.fashionshop.platform.test.RabbitMqContainerConfiguration;
import com.fashionshop.platform.test.TestSecurity;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@Import({MySqlContainerConfiguration.class, RabbitMqContainerConfiguration.class})
class OrderServiceApplicationTest {

    @Autowired
    MockMvc mvc;

    @Test
    void startsOnTheMigratedSchemaWithPlatformSecurity() throws Exception {
        mvc.perform(get("/actuator/health")).andExpect(status().isOk());
        mvc.perform(get("/api/v1/mock-gateway/PAY-1")).andExpect(passedSecurity());
        mvc.perform(post("/api/v1/mock-gateway/PAY-1/approve")).andExpect(passedSecurity());
        mvc.perform(post("/api/v1/payments/mock-callback")).andExpect(passedSecurity());
        mvc.perform(get("/api/v1/cart/items")).andExpect(status().isUnauthorized());
    }

    @Test
    void noServiceMayCallInternalApis() throws Exception {
        mvc.perform(get("/internal/v1/anything")
                        .header(
                                AUTHORIZATION,
                                "Bearer " + TestSecurity.serviceToken("inventory-service", "order-service")))
                .andExpect(status().isUnauthorized());
    }
}
