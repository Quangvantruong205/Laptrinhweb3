package com.fashionshop.platform.autoconfigure;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.boot.SpringApplication;
import org.springframework.core.env.MapPropertySource;
import org.springframework.mock.env.MockEnvironment;

class PlatformEnvironmentPostProcessorTest {

    @Test
    void defaultsApplyButApplicationValuesWin() {
        MockEnvironment environment = new MockEnvironment();
        environment
                .getPropertySources()
                .addFirst(new MapPropertySource(
                        "application", Map.of("management.endpoints.web.exposure.include", "health,info,prometheus")));
        environment.setProperty("JWT_PUBLIC_KEY_PATH", "/run/secrets/jwt-public.pem");
        environment.setProperty("AUTH_JWT_PRIVATE_KEY_PATH", "/run/secrets/jwt-private.pem");

        new PlatformEnvironmentPostProcessor().postProcessEnvironment(environment, new SpringApplication());

        assertThat(environment.getProperty("management.endpoints.web.exposure.include"))
                .isEqualTo("health,info,prometheus");
        assertThat(environment.getProperty("spring.jackson.time-zone")).isEqualTo("UTC");
        assertThat(environment.getProperty("spring.data.web.pageable.max-page-size"))
                .isEqualTo("100");
        assertThat(environment.getProperty("fashion.security.jwt.public-key-location"))
                .isEqualTo("file:/run/secrets/jwt-public.pem");
        assertThat(environment.getProperty("fashion.auth.jwt.private-key-location"))
                .isEqualTo("file:/run/secrets/jwt-private.pem");
        assertThat(environment.getProperty("eureka.instance.lease-expiration-duration-in-seconds"))
                .isNull();
    }

    @Test
    void demoProfileShortensEurekaLeases() {
        MockEnvironment environment = new MockEnvironment();
        environment.setActiveProfiles("demo");

        new PlatformEnvironmentPostProcessor().postProcessEnvironment(environment, new SpringApplication());

        assertThat(environment.getProperty("eureka.instance.lease-expiration-duration-in-seconds"))
                .isEqualTo("10");
        assertThat(environment.getProperty("spring.cloud.loadbalancer.cache.ttl"))
                .isEqualTo("5s");
    }
}
