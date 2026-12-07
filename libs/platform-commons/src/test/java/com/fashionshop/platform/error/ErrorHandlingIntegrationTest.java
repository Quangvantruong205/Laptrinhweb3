package com.fashionshop.platform.error;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fashionshop.platform.logging.Correlation;
import com.fashionshop.platform.testapp.TestApplication;
import com.fashionshop.platform.testapp.TestTokens;
import com.jayway.jsonpath.JsonPath;
import java.nio.charset.StandardCharsets;
import org.hamcrest.Matchers;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest(classes = TestApplication.class)
@AutoConfigureMockMvc
class ErrorHandlingIntegrationTest {

    @Autowired
    MockMvc mvc;

    @DynamicPropertySource
    static void jwtKey(DynamicPropertyRegistry registry) {
        registry.add("fashion.security.jwt.public-key-location", TestTokens::publicKeyLocation);
    }

    @Test
    void apiExceptionBecomesProblemDetailWithTraceId() throws Exception {
        MockHttpServletResponse response = mvc.perform(get("/api/v1/demo/api-error"))
                .andExpect(status().isConflict())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.code").value("OUT_OF_STOCK"))
                .andExpect(jsonPath("$.message").value("Sản phẩm đã hết hàng"))
                .andExpect(jsonPath("$.variantId").value(42))
                .andExpect(jsonPath("$.timestamp").isString())
                .andExpect(jsonPath("$.instance").value("/api/v1/demo/api-error"))
                .andReturn()
                .getResponse();

        String traceId = JsonPath.read(response.getContentAsString(StandardCharsets.UTF_8), "$.traceId");
        assertThat(traceId).hasSize(32).isEqualTo(response.getHeader(Correlation.HEADER));
    }

    @Test
    void invalidBodyListsEveryField() throws Exception {
        mvc.perform(post("/api/v1/demo/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"\",\"quantity\":0}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"))
                .andExpect(jsonPath("$.errors[*].field", Matchers.containsInAnyOrder("name", "quantity")));
    }

    @Test
    void unreadableBodyIsBadRequest() throws Exception {
        mvc.perform(post("/api/v1/demo/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{oops"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("BAD_REQUEST"))
                .andExpect(jsonPath("$.message").value("Nội dung yêu cầu không đọc được"));
    }

    @Test
    void missingAndMalformedParametersAreNamed() throws Exception {
        mvc.perform(get("/api/v1/demo/page").param("size", "10"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Thiếu tham số page"));
        mvc.perform(get("/api/v1/demo/page").param("page", "x").param("size", "10"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("BAD_REQUEST"))
                .andExpect(jsonPath("$.message").value("Tham số page không đúng định dạng"));
    }

    @Test
    void constraintOnParameterIsValidationFailure() throws Exception {
        mvc.perform(get("/api/v1/demo/page").param("page", "0").param("size", "101"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"))
                .andExpect(jsonPath("$.errors[0].field").value("size"));
    }

    @Test
    void pageResponseHasCatalogShape() throws Exception {
        mvc.perform(get("/api/v1/demo/page").param("page", "1").param("size", "2"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items", Matchers.contains("a", "b")))
                .andExpect(jsonPath("$.page").value(1))
                .andExpect(jsonPath("$.size").value(2))
                .andExpect(jsonPath("$.totalElements").value(12));
    }

    @Test
    void unknownPathAndWrongMethod() throws Exception {
        mvc.perform(get("/api/v1/demo/nothing-here"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("NOT_FOUND"));
        mvc.perform(delete("/api/v1/demo/orders"))
                .andExpect(status().isMethodNotAllowed())
                .andExpect(header().string("Allow", Matchers.containsString("POST")))
                .andExpect(jsonPath("$.code").value("METHOD_NOT_ALLOWED"));
    }

    @Test
    void unexpectedErrorHidesInternalDetails() throws Exception {
        mvc.perform(get("/api/v1/demo/boom"))
                .andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.code").value("INTERNAL_ERROR"))
                .andExpect(jsonPath("$.traceId").isString())
                .andExpect(content().string(Matchers.not(Matchers.containsString("secret internal detail"))));
    }

    @Test
    void validIncomingCorrelationIdIsKeptAndInvalidOneReplaced() throws Exception {
        mvc.perform(get("/api/v1/public/ping").header(Correlation.HEADER, "gateway-trace-1234"))
                .andExpect(header().string(Correlation.HEADER, "gateway-trace-1234"))
                .andExpect(jsonPath("$.traceId").value("gateway-trace-1234"));
        mvc.perform(get("/api/v1/public/ping").header(Correlation.HEADER, "bad id\nforged-log-line"))
                .andExpect(header().string(Correlation.HEADER, Matchers.matchesPattern("[0-9a-f]{32}")));
    }
}
