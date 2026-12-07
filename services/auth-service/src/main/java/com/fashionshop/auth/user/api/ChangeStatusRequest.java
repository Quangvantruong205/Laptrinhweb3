package com.fashionshop.auth.user.api;

import com.fashionshop.auth.user.domain.UserStatus;
import jakarta.validation.constraints.NotNull;

public record ChangeStatusRequest(
        @NotNull(message = "Vui lòng chọn trạng thái") UserStatus status) {}
