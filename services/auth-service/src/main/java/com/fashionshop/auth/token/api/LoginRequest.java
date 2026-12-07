package com.fashionshop.auth.token.api;

import jakarta.validation.constraints.NotBlank;

public record LoginRequest(
        @NotBlank(message = "Vui lòng nhập email") String email,
        @NotBlank(message = "Vui lòng nhập mật khẩu") String password) {}
