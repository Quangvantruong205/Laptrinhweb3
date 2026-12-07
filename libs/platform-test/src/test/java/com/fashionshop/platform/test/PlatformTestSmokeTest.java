package com.fashionshop.platform.test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.fashionshop.platform.security.JwtSupport;
import java.time.Duration;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.amqp.core.AmqpAdmin;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.SpringBootConfiguration;
import org.springframework.boot.autoconfigure.EnableAutoConfiguration;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.SpringBootTest.WebEnvironment;
import org.springframework.context.annotation.Import;
import org.springframework.core.env.Environment;
import org.springframework.core.io.ResourceLoader;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtValidationException;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;

@SpringBootTest(classes = PlatformTestSmokeTest.App.class, webEnvironment = WebEnvironment.NONE)
@Import({MySqlContainerConfiguration.class, RedisContainerConfiguration.class, RabbitMqContainerConfiguration.class})
class PlatformTestSmokeTest {

    @SpringBootConfiguration
    @EnableAutoConfiguration
    static class App {}

    @Autowired
    JdbcTemplate jdbc;

    @Autowired
    StringRedisTemplate redis;

    @Autowired
    RabbitTemplate rabbit;

    @Autowired
    AmqpAdmin amqpAdmin;

    @Autowired
    ResourceLoader resourceLoader;

    @Autowired
    Environment environment;

    @Test
    void mysqlMatchesTheComposeServer() {
        assertThat(jdbc.queryForObject("SELECT @@global.time_zone", String.class))
                .isEqualTo("+00:00");
        assertThat(jdbc.queryForObject("SELECT @@character_set_server", String.class))
                .isEqualTo("utf8mb4");
        assertThat(jdbc.queryForObject("SELECT VERSION()", String.class)).startsWith("8.4.");
    }

    @Test
    void redisAndRabbitMqAreReachable() {
        redis.opsForValue().set("smoke", "ok");
        String queue = amqpAdmin.declareQueue().getName();
        rabbit.convertAndSend(queue, "ping");

        assertThat(redis.opsForValue().get("smoke")).isEqualTo("ok");
        assertThat(rabbit.receiveAndConvert(queue, 5_000)).isEqualTo("ping");
    }

    @Test
    void servicesVerifyTestTokensWithTheirRealDecoder() {
        String location = environment.getProperty("fashion.security.jwt.public-key-location");
        NimbusJwtDecoder decoder = NimbusJwtDecoder.withPublicKey(
                        JwtSupport.readPublicKey(resourceLoader.getResource(location)))
                .build();
        decoder.setJwtValidator(JwtSupport.userTokenValidator(TestJwts.ISSUER));
        UUID userId = UUID.randomUUID();

        Jwt jwt = decoder.decode(TestJwts.admin(userId));

        assertThat(location).isEqualTo(TestJwts.publicKeyLocation());
        assertThat(jwt.getSubject()).isEqualTo(userId.toString());
        assertThat(jwt.getClaimAsStringList("roles")).containsExactly("USER", "ADMIN");
        assertThatThrownBy(() -> decoder.decode(TestJwts.token(userId, Duration.ofMinutes(-5), "USER")))
                .isInstanceOf(JwtValidationException.class);
    }

    @Test
    void testAndPlatformDefaultsApply() {
        assertThat(environment.getProperty("eureka.client.enabled")).isEqualTo("false");
        assertThat(environment.getProperty("spring.jackson.time-zone")).isEqualTo("UTC");
        assertThat(environment.getProperty("fashion.auth.jwt.private-key-location"))
                .isEqualTo(TestJwts.privateKeyLocation());
    }
}
