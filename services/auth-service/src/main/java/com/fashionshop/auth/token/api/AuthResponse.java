package com.fashionshop.auth.token.api;

import com.fashionshop.auth.token.application.AuthService.AuthResult;
import com.fashionshop.auth.user.api.UserResponse;

/** {@code expiresIn}, {@code refreshExpiresIn} tính bằng giây. */
public record AuthResponse(
        String accessToken,
        String tokenType,
        long expiresIn,
        String refreshToken,
        long refreshExpiresIn,
        UserResponse user) {

    public static AuthResponse of(AuthResult result) {
        return new AuthResponse(
                result.accessToken().value(),
                "Bearer",
                result.accessToken().ttl().toSeconds(),
                result.refreshToken().value(),
                result.refreshToken().ttl().toSeconds(),
                UserResponse.of(result.user()));
    }
}
