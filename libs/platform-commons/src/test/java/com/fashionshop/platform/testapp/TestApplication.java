package com.fashionshop.platform.testapp;

import com.fashionshop.platform.error.ApiException;
import com.fashionshop.platform.error.ErrorCode;
import com.fashionshop.platform.logging.Correlation;
import com.fashionshop.platform.security.CurrentUser;
import com.fashionshop.platform.security.servicetoken.ServicePrincipal;
import com.fashionshop.platform.web.PageResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import java.util.List;
import java.util.Map;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@SpringBootApplication
public class TestApplication {

    public record DemoRequest(@NotBlank String name, @Min(1) int quantity) {}

    @RestController
    static class DemoController {

        @GetMapping("/api/v1/me")
        CurrentUser me(CurrentUser user) {
            return user;
        }

        @GetMapping("/api/v1/public/ping")
        Map<String, String> ping() {
            return Map.of("traceId", Correlation.currentId());
        }

        @GetMapping("/api/v1/admin/ping")
        String adminPing() {
            return "admin";
        }

        @PostMapping("/api/v1/demo/orders")
        String create(@Valid @RequestBody DemoRequest request) {
            return request.name();
        }

        @GetMapping("/api/v1/demo/api-error")
        void apiError() {
            throw new ApiException(ErrorCode.of("OUT_OF_STOCK", HttpStatus.CONFLICT, "Sản phẩm đã hết hàng"))
                    .with("variantId", 42);
        }

        @GetMapping("/api/v1/demo/boom")
        void boom() {
            throw new IllegalStateException("secret internal detail");
        }

        @GetMapping("/api/v1/demo/page")
        PageResponse<String> page(@RequestParam int page, @RequestParam @Max(100) int size) {
            return PageResponse.of(new PageImpl<>(List.of("a", "b"), PageRequest.of(page, size), 12));
        }

        @PreAuthorize("hasRole('ADMIN')")
        @GetMapping("/api/v1/demo/admin-only")
        String adminOnly() {
            return "ok";
        }

        @GetMapping("/internal/v1/whoami")
        ServicePrincipal whoami(@AuthenticationPrincipal ServicePrincipal caller) {
            return caller;
        }
    }
}
