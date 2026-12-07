package com.fashionshop.auth.token.api;

import static com.fashionshop.auth.user.api.UpdateProfileRequest.FULL_NAME_REQUIRED;
import static com.fashionshop.auth.user.api.UpdateProfileRequest.FULL_NAME_TOO_LONG;
import static com.fashionshop.auth.user.api.UpdateProfileRequest.PHONE_INVALID;
import static com.fashionshop.auth.user.api.UpdateProfileRequest.PHONE_PATTERN;

import com.fashionshop.auth.user.domain.PasswordPolicy;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record RegisterRequest(
        @NotBlank(message = "Vui lòng nhập email")
        @Email(message = "Email không hợp lệ")
        @Size(max = 190, message = "Email tối đa 190 ký tự")
        String email,

        @NotBlank(message = "Vui lòng nhập mật khẩu")
        @Size(min = PasswordPolicy.MIN_LENGTH, max = PasswordPolicy.MAX_BYTES, message = PasswordPolicy.LENGTH_MESSAGE)
        String password,

        @NotBlank(message = FULL_NAME_REQUIRED) @Size(max = 150, message = FULL_NAME_TOO_LONG)
        String fullName,

        @Pattern(regexp = PHONE_PATTERN, message = PHONE_INVALID)
        String phone) {}
