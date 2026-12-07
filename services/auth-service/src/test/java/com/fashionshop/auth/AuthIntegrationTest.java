package com.fashionshop.auth;

import static org.springframework.http.HttpHeaders.AUTHORIZATION;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import com.fashionshop.platform.test.MutableClock;
import com.fashionshop.platform.test.MySqlContainerConfiguration;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.AfterEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

@SpringBootTest
@AutoConfigureMockMvc
@Import({MySqlContainerConfiguration.class, MutableClock.Configuration.class})
abstract class AuthIntegrationTest {

    static final String ADMIN_EMAIL = "admin@test.local";
    // Sinh ngẫu nhiên để không có mật khẩu trong mã nguồn
    static final String ADMIN_PASSWORD = "admin-" + UUID.randomUUID();
    static final String PASSWORD = "matkhau123";

    private static final AtomicInteger SEQUENCE = new AtomicInteger();

    @Autowired
    MockMvc mvc;

    @Autowired
    ObjectMapper objectMapper;

    @Autowired
    MutableClock clock;

    @DynamicPropertySource
    static void adminAccount(DynamicPropertyRegistry registry) {
        registry.add("fashion.auth.admin.email", () -> ADMIN_EMAIL);
        registry.add("fashion.auth.admin.password", () -> ADMIN_PASSWORD);
    }

    @AfterEach
    void resetClock() {
        clock.reset();
    }

    static String uniqueEmail(String name) {
        return name + "." + SEQUENCE.incrementAndGet() + "."
                + UUID.randomUUID().toString().substring(0, 8) + "@test.local";
    }

    static String bearer(String accessToken) {
        return "Bearer " + accessToken;
    }

    ResultActions register(String email, String password) throws Exception {
        return postJson(
                "/api/v1/auth/register",
                Map.of("email", email, "password", password, "fullName", "Nguyễn Thị Lan", "phone", "0901234567"));
    }

    JsonNode signUp(String email) throws Exception {
        return json(register(email, PASSWORD));
    }

    ResultActions login(String email, String password) throws Exception {
        return postJson("/api/v1/auth/login", Map.of("email", email, "password", password));
    }

    ResultActions refresh(String refreshToken) throws Exception {
        return postJson("/api/v1/auth/refresh", Map.of("refreshToken", refreshToken));
    }

    ResultActions logout(String accessToken, String refreshToken) throws Exception {
        return mvc.perform(withJson(post("/api/v1/auth/logout"), Map.of("refreshToken", refreshToken))
                .header(AUTHORIZATION, bearer(accessToken)));
    }

    ResultActions postJson(String path, Map<String, ?> body) throws Exception {
        return mvc.perform(withJson(post(path), body));
    }

    MockHttpServletRequestBuilder withJson(MockHttpServletRequestBuilder request, Map<String, ?> body)
            throws Exception {
        return request.contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(body));
    }

    JsonNode json(ResultActions result) throws Exception {
        return objectMapper.readTree(result.andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8));
    }

    /** Map.of không nhận null; request cần gửi null thì dùng hàm này. */
    static Map<String, Object> mapOf(Object... keysAndValues) {
        Map<String, Object> map = new LinkedHashMap<>();
        for (int i = 0; i < keysAndValues.length; i += 2) {
            map.put((String) keysAndValues[i], keysAndValues[i + 1]);
        }
        return map;
    }
}
