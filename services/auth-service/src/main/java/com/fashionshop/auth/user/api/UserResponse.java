package com.fashionshop.auth.user.api;

import com.fashionshop.auth.user.domain.User;
import com.fashionshop.auth.user.domain.UserStatus;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record UserResponse(
        UUID id,
        String email,
        String fullName,
        String phone,
        UserStatus status,
        List<String> roles,
        Instant createdAt) {

    public static UserResponse of(User user) {
        return new UserResponse(
                user.getId(),
                user.getEmail(),
                user.getFullName(),
                user.getPhone(),
                user.getStatus(),
                user.roleNames(),
                user.getCreatedAt());
    }
}
