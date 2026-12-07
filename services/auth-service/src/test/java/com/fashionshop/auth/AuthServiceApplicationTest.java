package com.fashionshop.auth;

import static com.fashionshop.platform.test.TestSecurity.passedSecurity;
import static org.springframework.http.HttpHeaders.AUTHORIZATION;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fashionshop.platform.test.TestJwts;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class AuthServiceApplicationTest extends AuthIntegrationTest {

    @Test
    void startsOnTheMigratedSchemaWithPlatformSecurity() throws Exception {
        mvc.perform(get("/actuator/health")).andExpect(status().isOk());
        for (String path : List.of("/api/v1/auth/register", "/api/v1/auth/login", "/api/v1/auth/refresh")) {
            mvc.perform(post(path)).andExpect(passedSecurity());
        }
        mvc.perform(post("/api/v1/auth/logout")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/users/me")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/admin/users").header(AUTHORIZATION, bearer(TestJwts.user(UUID.randomUUID()))))
                .andExpect(status().isForbidden());
    }
}
