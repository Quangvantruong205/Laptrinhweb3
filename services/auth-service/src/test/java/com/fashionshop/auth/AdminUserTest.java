package com.fashionshop.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.springframework.http.HttpHeaders.AUTHORIZATION;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fashionshop.auth.user.application.AdminUserService;
import com.fashionshop.platform.test.TestJwts;
import com.fasterxml.jackson.databind.JsonNode;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.web.servlet.ResultActions;

class AdminUserTest extends AuthIntegrationTest {

    @Autowired
    JwtDecoder decoder;

    @Autowired
    AdminUserService admins;

    @Test
    void theConfiguredAdminAccountIsCreatedOnceAtStartUp() throws Exception {
        JsonNode admin = json(login(ADMIN_EMAIL, ADMIN_PASSWORD).andExpect(status().isOk()));

        assertThat(decoder.decode(admin.at("/accessToken").asText()).getClaimAsStringList("roles"))
                .containsExactly("ADMIN", "USER");

        // Khởi động lại hoặc chạy thêm instance thì tài khoản giữ nguyên
        admins.createAdminIfAbsent(ADMIN_EMAIL.toUpperCase(Locale.ROOT), "another-password-1");
        login(ADMIN_EMAIL, ADMIN_PASSWORD).andExpect(status().isOk());
    }

    // T59
    @Test
    void lockingAnAccountRefusesItsLoginAndRefreshUntilUnlocked() throws Exception {
        String email = uniqueEmail("bi.khoa");
        JsonNode customer = signUp(email);
        String userId = customer.at("/user/id").asText();

        changeStatus(adminToken(), userId, "LOCKED")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("LOCKED"));

        login(email, PASSWORD)
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ACCOUNT_LOCKED"));
        refresh(customer.at("/refreshToken").asText())
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_REFRESH_TOKEN"));
        // Access token đã cấp vẫn dùng được đến khi hết hạn (tối đa 15 phút)
        mvc.perform(get("/api/v1/users/me")
                        .header(
                                AUTHORIZATION,
                                bearer(customer.at("/accessToken").asText())))
                .andExpect(status().isOk());

        changeStatus(adminToken(), userId, "ACTIVE").andExpect(status().isOk());
        login(email, PASSWORD).andExpect(status().isOk());
    }

    @Test
    void aDisabledAccountCannotSignIn() throws Exception {
        String email = uniqueEmail("ngung");
        String userId = signUp(email).at("/user/id").asText();

        changeStatus(adminToken(), userId, "DISABLED").andExpect(status().isOk());

        login(email, PASSWORD)
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ACCOUNT_DISABLED"));
    }

    @Test
    void theListFiltersByStatusAndPartOfTheEmailNewestFirst() throws Exception {
        String marker = "loc" + UUID.randomUUID().toString().substring(0, 8);
        String first = uniqueEmail(marker + "_a");
        String second = uniqueEmail(marker + "_b");
        String third = uniqueEmail(marker + "xc");
        signUp(first);
        signUp(second);
        String thirdId = signUp(third).at("/user/id").asText();
        changeStatus(adminToken(), thirdId, "LOCKED").andExpect(status().isOk());

        listUsers("email=" + marker.toUpperCase(Locale.ROOT) + "&size=2")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(3))
                .andExpect(jsonPath("$.size").value(2))
                .andExpect(jsonPath("$.items[*].email").value(contains(third, second)));
        listUsers("email=" + marker + "&size=2&page=1")
                .andExpect(jsonPath("$.page").value(1))
                .andExpect(jsonPath("$.items[*].email").value(contains(first)));
        // "_" là ký tự gạch dưới thật, không phải ký tự đại diện của LIKE (nếu không sẽ khớp cả "xc")
        listUsers("email=" + marker + "_")
                .andExpect(jsonPath("$.items[*].email").value(contains(second, first)));
        listUsers("email=" + marker + "&status=LOCKED")
                .andExpect(jsonPath("$.items[*].email").value(contains(third)))
                .andExpect(jsonPath("$.items[0].roles[0]").value("USER"));
    }

    @Test
    void listParametersAreValidated() throws Exception {
        listUsers("size=101")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"));
        listUsers("page=-1").andExpect(status().isBadRequest());
        listUsers("status=BANNED").andExpect(status().isBadRequest());
    }

    @Test
    void anAdminCannotChangeTheirOwnStatus() throws Exception {
        JsonNode admin = json(login(ADMIN_EMAIL, ADMIN_PASSWORD).andExpect(status().isOk()));

        changeStatus(admin.at("/accessToken").asText(), admin.at("/user/id").asText(), "LOCKED")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("CANNOT_CHANGE_OWN_STATUS"));
    }

    @Test
    void changingTheStatusOfAnUnknownUserIsNotFound() throws Exception {
        changeStatus(adminToken(), UUID.randomUUID().toString(), "LOCKED")
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("NOT_FOUND"));
    }

    @Test
    void customersCannotUseTheAdminApi() throws Exception {
        String customerToken = signUp(uniqueEmail("khach")).at("/accessToken").asText();

        mvc.perform(get("/api/v1/admin/users").header(AUTHORIZATION, bearer(customerToken)))
                .andExpect(status().isForbidden());
        changeStatus(customerToken, UUID.randomUUID().toString(), "LOCKED").andExpect(status().isForbidden());
    }

    private static String adminToken() {
        return TestJwts.admin(UUID.randomUUID());
    }

    private ResultActions changeStatus(String accessToken, String userId, String status) throws Exception {
        return mvc.perform(withJson(patch("/api/v1/admin/users/{userId}/status", userId), Map.of("status", status))
                .header(AUTHORIZATION, bearer(accessToken)));
    }

    private ResultActions listUsers(String query) throws Exception {
        return mvc.perform(get("/api/v1/admin/users?" + query).header(AUTHORIZATION, bearer(adminToken())));
    }
}
