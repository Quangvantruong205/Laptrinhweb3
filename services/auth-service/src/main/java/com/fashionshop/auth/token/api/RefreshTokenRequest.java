package com.fashionshop.auth.token.api;

import jakarta.validation.constraints.NotBlank;

public record RefreshTokenRequest(
        @NotBlank(message = "Thiếu refresh token") String refreshToken) {}
