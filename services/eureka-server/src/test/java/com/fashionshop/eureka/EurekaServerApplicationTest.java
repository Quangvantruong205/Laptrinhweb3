package com.fashionshop.eureka;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.SpringBootTest.WebEnvironment;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.RequestEntity;

@SpringBootTest(
        webEnvironment = WebEnvironment.RANDOM_PORT,
        properties = {"EUREKA_USER=eureka", "EUREKA_PASSWORD=test-password"})
class EurekaServerApplicationTest {

    static final String INSTANCE = """
            {"instance": {"instanceId": "product-1", "app": "PRODUCT-SERVICE", "hostName": "10.0.0.5",
              "ipAddr": "10.0.0.5", "status": "UP", "port": {"$": 8082, "@enabled": "true"},
              "dataCenterInfo": {"@class": "com.netflix.appinfo.InstanceInfo$DefaultDataCenterInfo", "name": "MyOwn"}}}
            """;

    @Autowired
    TestRestTemplate rest;

    @Test
    void dashboardAndRegistryNeedBasicAuthButHealthIsOpen() {
        TestRestTemplate admin = rest.withBasicAuth("eureka", "test-password");

        assertThat(rest.getForEntity("/actuator/health", String.class).getStatusCode())
                .isEqualTo(HttpStatus.OK);
        assertThat(rest.getForEntity("/", String.class).getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
        assertThat(rest.getForEntity("/eureka/apps", String.class).getStatusCode())
                .isEqualTo(HttpStatus.UNAUTHORIZED);
        assertThat(rest.withBasicAuth("eureka", "wrong")
                        .getForEntity("/eureka/apps", String.class)
                        .getStatusCode())
                .isEqualTo(HttpStatus.UNAUTHORIZED);
        assertThat(admin.getForEntity("/", String.class).getStatusCode()).isEqualTo(HttpStatus.OK);
    }

    @Test
    void clientWithCredentialsRegistersAndDeregistersWithoutCsrfToken() {
        TestRestTemplate client = rest.withBasicAuth("eureka", "test-password");

        var registered = client.exchange(
                RequestEntity.post("/eureka/apps/PRODUCT-SERVICE")
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(INSTANCE),
                Void.class);
        var app = client.getForEntity("/eureka/apps/PRODUCT-SERVICE", String.class);
        var cancelled = client.exchange(
                RequestEntity.delete("/eureka/apps/PRODUCT-SERVICE/product-1").build(), Void.class);

        assertThat(registered.getStatusCode()).isEqualTo(HttpStatus.NO_CONTENT);
        assertThat(app.getBody()).contains("product-1");
        assertThat(cancelled.getStatusCode()).isEqualTo(HttpStatus.OK);
    }
}
