package com.fashionshop.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.springframework.http.HttpHeaders.AUTHORIZATION;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import java.time.Duration;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;

class AuthFlowTest extends AuthIntegrationTest {

    @Autowired
    JwtDecoder decoder;

    @Test
    void registerSignsTheCustomerInWithTokensThatEveryServiceAccepts() throws Exception {
        String email = uniqueEmail("Lan.Nguyen");

        JsonNode body = json(register(email, PASSWORD).andExpect(status().isCreated()));

        assertThat(body.at("/tokenType").asText()).isEqualTo("Bearer");
        assertThat(body.at("/expiresIn").asLong())
                .isEqualTo(Duration.ofMinutes(15).toSeconds());
        assertThat(body.at("/refreshExpiresIn").asLong())
                .isEqualTo(Duration.ofDays(7).toSeconds());
        assertThat(body.at("/refreshToken").asText()).hasSize(43);
        assertThat(body.at("/user/email").asText()).isEqualTo(email.toLowerCase(Locale.ROOT));
        assertThat(body.at("/user/fullName").asText()).isEqualTo("Nguyễn Thị Lan");
        assertThat(body.at("/user/status").asText()).isEqualTo("ACTIVE");
        assertThat(body.at("/user/roles").toString()).isEqualTo("[\"USER\"]");

        Jwt jwt = decoder.decode(body.at("/accessToken").asText());
        assertThat(jwt.getHeaders()).containsEntry("alg", "RS256");
        assertThat(jwt.getSubject()).isEqualTo(body.at("/user/id").asText());
        assertThat(jwt.getClaimAsStringList("roles")).containsExactly("USER");
        assertThat(Duration.between(jwt.getIssuedAt(), jwt.getExpiresAt())).isEqualTo(Duration.ofMinutes(15));

        mvc.perform(get("/api/v1/users/me")
                        .header(AUTHORIZATION, bearer(body.at("/accessToken").asText())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(email.toLowerCase(Locale.ROOT)));
    }

    @Test
    void anEmailRegistersOnlyOnceWhateverItsCase() throws Exception {
        String email = uniqueEmail("minh");
        signUp(email);

        register(email.toUpperCase(Locale.ROOT), PASSWORD)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("EMAIL_ALREADY_EXISTS"));
    }

    @Test
    void registrationReportsEveryInvalidField() throws Exception {
        postJson(
                        "/api/v1/auth/register",
                        Map.of("email", "not-an-email", "password", "short", "fullName", " ", "phone", "12345"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"))
                .andExpect(jsonPath("$.errors[*].field")
                        .value(containsInAnyOrder("email", "password", "fullName", "phone")));
    }

    @Test
    void aPasswordBeyondTheBcryptLimitIsRejectedRatherThanTruncated() throws Exception {
        String seventyFiveBytes = "ệ".repeat(25);

        register(uniqueEmail("long"), seventyFiveBytes)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("password"));
        login(uniqueEmail("long"), seventyFiveBytes)
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_CREDENTIALS"));
    }

    @Test
    void loginAnswersTheSameForAWrongPasswordAndAnUnknownEmail() throws Exception {
        String email = uniqueEmail("hoa");
        signUp(email);

        JsonNode wrongPassword = json(login(email, "matkhau-sai").andExpect(status().isUnauthorized()));
        JsonNode unknownEmail = json(login(uniqueEmail("nobody"), PASSWORD).andExpect(status().isUnauthorized()));

        assertThat(wrongPassword.at("/code").asText()).isEqualTo("INVALID_CREDENTIALS");
        assertThat(unknownEmail.at("/code").asText()).isEqualTo("INVALID_CREDENTIALS");
        assertThat(wrongPassword.at("/message")).isEqualTo(unknownEmail.at("/message"));

        JsonNode signedIn = json(login(email.toUpperCase(Locale.ROOT), PASSWORD).andExpect(status().isOk()));
        assertThat(signedIn.at("/user/email").asText()).isEqualTo(email.toLowerCase(Locale.ROOT));
    }

    @Test
    void refreshRotatesTheTokenAndAReplayedOneRevokesTheWholeFamily() throws Exception {
        String first = signUp(uniqueEmail("tuan")).at("/refreshToken").asText();

        JsonNode rotated = json(refresh(first).andExpect(status().isOk()));
        String second = rotated.at("/refreshToken").asText();
        assertThat(second).isNotEqualTo(first);
        assertThat(decoder.decode(rotated.at("/accessToken").asText()).getSubject())
                .isEqualTo(rotated.at("/user/id").asText());

        refresh(first)
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_REFRESH_TOKEN"));
        // Người giữ token mới nhất cũng bị đăng xuất vì cả nhóm token có thể đã lộ
        refresh(second).andExpect(status().isUnauthorized());
    }

    @Test
    void twoRequestsRefreshingTheSameTokenCannotBothSucceed() throws Exception {
        String token = signUp(uniqueEmail("song.song")).at("/refreshToken").asText();
        CountDownLatch start = new CountDownLatch(1);
        Callable<JsonNode> attempt = () -> {
            start.await();
            return json(refresh(token));
        };

        List<JsonNode> results;
        try (ExecutorService executor = Executors.newFixedThreadPool(2)) {
            List<Future<JsonNode>> futures = List.of(executor.submit(attempt), executor.submit(attempt));
            start.countDown();
            results = List.of(futures.get(0).get(), futures.get(1).get());
        }

        List<JsonNode> succeeded = results.stream()
                .filter(result -> result.hasNonNull("refreshToken"))
                .toList();
        assertThat(succeeded).hasSize(1);
        assertThat(results)
                .anySatisfy(result -> assertThat(result.at("/code").asText()).isEqualTo("INVALID_REFRESH_TOKEN"));
        // Request thua gửi token đã bị đổi, nên token mới của request thắng cũng bị thu hồi
        refresh(succeeded.getFirst().at("/refreshToken").asText()).andExpect(status().isUnauthorized());
    }

    @Test
    void anExpiredRefreshTokenIsRejected() throws Exception {
        String token = signUp(uniqueEmail("cu")).at("/refreshToken").asText();

        clock.advance(Duration.ofDays(7).plusSeconds(1));

        refresh(token)
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_REFRESH_TOKEN"));
    }

    @Test
    void unknownOrMissingRefreshTokensAreRejected() throws Exception {
        refresh("khong-ton-tai").andExpect(status().isUnauthorized());
        postJson("/api/v1/auth/refresh", Map.of())
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].field").value("refreshToken"));
    }

    @Test
    void logoutEndsOnlyThatSession() throws Exception {
        String email = uniqueEmail("hai.thiet.bi");
        JsonNode phone = signUp(email);
        JsonNode laptop = json(login(email, PASSWORD).andExpect(status().isOk()));
        String phoneRefresh = phone.at("/refreshToken").asText();

        logout(phone.at("/accessToken").asText(), phoneRefresh).andExpect(status().isNoContent());
        logout(phone.at("/accessToken").asText(), phoneRefresh).andExpect(status().isNoContent());

        refresh(phoneRefresh).andExpect(status().isUnauthorized());
        refresh(laptop.at("/refreshToken").asText()).andExpect(status().isOk());
    }

    @Test
    void logoutCannotEndAnotherUsersSession() throws Exception {
        JsonNode victim = signUp(uniqueEmail("nan.nhan"));
        JsonNode other = signUp(uniqueEmail("ke.khac"));

        logout(other.at("/accessToken").asText(), victim.at("/refreshToken").asText())
                .andExpect(status().isNoContent());

        refresh(victim.at("/refreshToken").asText()).andExpect(status().isOk());
    }
}
