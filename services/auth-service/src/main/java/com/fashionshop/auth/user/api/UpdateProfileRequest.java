package com.fashionshop.auth.user.api;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Để trống hoặc không gửi phone thì xoá số điện thoại. */
public record UpdateProfileRequest(
        @NotBlank(message = FULL_NAME_REQUIRED) @Size(max = 150, message = FULL_NAME_TOO_LONG)
        String fullName,

        @Pattern(regexp = PHONE_PATTERN, message = PHONE_INVALID)
        String phone) {

    public static final String FULL_NAME_REQUIRED = "Vui lòng nhập họ tên";
    public static final String FULL_NAME_TOO_LONG = "Họ tên tối đa 150 ký tự";
    public static final String PHONE_PATTERN = "(0\\d{9})?";
    public static final String PHONE_INVALID = "Số điện thoại gồm 10 số, bắt đầu bằng 0";
}
