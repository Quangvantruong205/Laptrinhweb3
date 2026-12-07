package com.fashionshop.auth.user.api;

import com.fashionshop.auth.token.api.AuthResponse;
import com.fashionshop.auth.user.application.ProfileService;
import com.fashionshop.platform.security.CurrentUser;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/users/me")
class ProfileController {

    private final ProfileService profiles;

    ProfileController(ProfileService profiles) {
        this.profiles = profiles;
    }

    @GetMapping
    UserResponse get(CurrentUser user) {
        return UserResponse.of(profiles.get(user.id()));
    }

    @PutMapping
    UserResponse update(CurrentUser user, @Valid @RequestBody UpdateProfileRequest request) {
        return UserResponse.of(profiles.update(user.id(), request.fullName(), request.phone()));
    }

    /** Đăng xuất các thiết bị khác; phản hồi kèm cặp token mới cho thiết bị hiện tại. */
    @PutMapping("/password")
    AuthResponse changePassword(CurrentUser user, @Valid @RequestBody ChangePasswordRequest request) {
        return AuthResponse.of(profiles.changePassword(user.id(), request.currentPassword(), request.newPassword()));
    }
}
