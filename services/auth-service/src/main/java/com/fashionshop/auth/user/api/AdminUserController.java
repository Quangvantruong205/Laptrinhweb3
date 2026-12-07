package com.fashionshop.auth.user.api;

import com.fashionshop.auth.user.application.AdminUserService;
import com.fashionshop.auth.user.domain.UserStatus;
import com.fashionshop.platform.security.CurrentUser;
import com.fashionshop.platform.web.PageResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import java.util.UUID;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/admin/users")
class AdminUserController {

    private final AdminUserService admins;

    AdminUserController(AdminUserService admins) {
        this.admins = admins;
    }

    @GetMapping
    PageResponse<UserResponse> list(
            @RequestParam(required = false) UserStatus status,
            @RequestParam(required = false) String email,
            @RequestParam(defaultValue = "0") @Min(value = 0, message = "page bắt đầu từ 0") int page,
            @RequestParam(defaultValue = "20")
                    @Min(value = 1, message = "size từ 1 đến 100")
                    @Max(value = PageResponse.MAX_SIZE, message = "size từ 1 đến 100")
                    int size) {
        return PageResponse.of(admins.search(status, email, page, size)).map(UserResponse::of);
    }

    @PatchMapping("/{userId}/status")
    UserResponse changeStatus(
            CurrentUser admin, @PathVariable UUID userId, @Valid @RequestBody ChangeStatusRequest request) {
        return UserResponse.of(admins.changeStatus(admin.id(), userId, request.status()));
    }
}
