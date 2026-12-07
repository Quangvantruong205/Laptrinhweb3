package com.fashionshop.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.http.HttpHeaders.AUTHORIZATION;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fashionshop.platform.test.TestJwts;
import com.fasterxml.jackson.databind.JsonNode;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.ResultActions;

class ProfileTest extends AuthIntegrationTest {

    @Test
    void theSignedInUserReadsAndEditsTheirProfile() throws Exception {
        JsonNode session = signUp(uniqueEmail("binh"));
        String token = session.at("/accessToken").asText();

        updateProfile(token, Map.of("fullName", "  Trần Văn Bình  ", "phone", "0987654321"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fullName").value("Trần Văn Bình"))
                .andExpect(jsonPath("$.phone").value("0987654321"));
        updateProfile(token, mapOf("fullName", "Trần Văn Bình", "phone", ""))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.phone").doesNotExist());

        mvc.perform(get("/api/v1/users/me").header(AUTHORIZATION, bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(session.at("/user/id").asText()))
                .andExpect(jsonPath("$.fullName").value("Trần Văn Bình"))
                .andExpect(jsonPath("$.phone").doesNotExist());
        updateProfile(token, Map.of("fullName", "", "phone", "090"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.length()").value(2));
    }

    @Test
    void aValidTokenOfAnAccountThatNoLongerExistsAsksToSignInAgain() throws Exception {
        mvc.perform(get("/api/v1/users/me").header(AUTHORIZATION, bearer(TestJwts.user(UUID.randomUUID()))))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHENTICATED"));
    }

    // T58
    @Test
    void changingThePasswordSignsOutEverySessionAndKeepsThisDeviceSignedIn() throws Exception {
        String email = uniqueEmail("doi.mat.khau");
        JsonNode thisDevice = signUp(email);
        JsonNode otherDevice = json(login(email, PASSWORD).andExpect(status().isOk()));

        JsonNode changed = json(changePassword(thisDevice.at("/accessToken").asText(), PASSWORD, "matkhaumoi456")
                .andExpect(status().isOk()));

        refresh(thisDevice.at("/refreshToken").asText()).andExpect(status().isUnauthorized());
        refresh(otherDevice.at("/refreshToken").asText()).andExpect(status().isUnauthorized());
        login(email, PASSWORD)
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_CREDENTIALS"));
        login(email, "matkhaumoi456").andExpect(status().isOk());
        assertThat(changed.at("/user/email").asText()).isEqualTo(email);
        refresh(changed.at("/refreshToken").asText()).andExpect(status().isOk());
    }

    @Test
    void aWrongCurrentPasswordChangesNothing() throws Exception {
        String email = uniqueEmail("sai.mat.khau");
        JsonNode session = signUp(email);

        changePassword(session.at("/accessToken").asText(), "khong-dung-123", "matkhaumoi456")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("CURRENT_PASSWORD_INCORRECT"))
                .andExpect(jsonPath("$.errors[0].field").value("currentPassword"));

        login(email, PASSWORD).andExpect(status().isOk());
        refresh(session.at("/refreshToken").asText()).andExpect(status().isOk());
    }

    @Test
    void theNewPasswordMustDifferAndFollowThePolicy() throws Exception {
        String token = signUp(uniqueEmail("giong.cu")).at("/accessToken").asText();

        changePassword(token, PASSWORD, PASSWORD)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("newPassword"));
        changePassword(token, PASSWORD, "ngan")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("newPassword"));
    }

    private ResultActions updateProfile(String accessToken, Map<String, ?> body) throws Exception {
        return mvc.perform(withJson(put("/api/v1/users/me"), body).header(AUTHORIZATION, bearer(accessToken)));
    }

    private ResultActions changePassword(String accessToken, String current, String next) throws Exception {
        return mvc.perform(
                withJson(put("/api/v1/users/me/password"), Map.of("currentPassword", current, "newPassword", next))
                        .header(AUTHORIZATION, bearer(accessToken)));
    }
}
