package com.fashionshop.platform.test;

import java.util.Map;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.context.annotation.Bean;
import org.testcontainers.containers.MySQLContainer;

@TestConfiguration(proxyBeanMethods = false)
public class MySqlContainerConfiguration {

    @Bean
    @ServiceConnection
    MySQLContainer<?> mysqlContainer() {
        return new MySQLContainer<>(TestImages.MYSQL)
                .withCommand("--default-time-zone=+00:00")
                .withTmpFs(Map.of("/var/lib/mysql", "rw"));
    }
}
