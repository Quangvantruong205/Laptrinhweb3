package com.fashionshop.notification;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fashionshop.platform.test.RabbitMqContainerConfiguration;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@Import(RabbitMqContainerConfiguration.class)
class NotificationWorkerApplicationTest {

    @Autowired
    MockMvc mvc;

    @Test
    void startsAndReachesRabbitMq() throws Exception {
        mvc.perform(get("/actuator/health")).andExpect(status().isOk());
    }
}
