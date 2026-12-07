package com.fashionshop.auth.user.application;

import com.fashionshop.auth.common.AuthErrorCode;
import com.fashionshop.auth.token.application.AuthService;
import com.fashionshop.auth.token.application.AuthService.AuthResult;
import com.fashionshop.auth.token.application.RefreshTokenService;
import com.fashionshop.auth.user.domain.User;
import com.fashionshop.auth.user.infrastructure.UserRepository;
import com.fashionshop.platform.error.ApiException;
import com.fashionshop.platform.error.CommonErrorCode;
import com.fashionshop.platform.error.FieldViolation;
import com.fashionshop.platform.security.JwtSupport;
import java.time.Clock;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProfileService {

    private final UserRepository users;
    private final Passwords passwords;
    private final RefreshTokenService refreshTokens;
    private final AuthService auth;
    private final Clock clock;

    ProfileService(
            UserRepository users,
            Passwords passwords,
            RefreshTokenService refreshTokens,
            AuthService auth,
            Clock clock) {
        this.users = users;
        this.passwords = passwords;
        this.refreshTokens = refreshTokens;
        this.auth = auth;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public User get(UUID userId) {
        return require(userId);
    }

    @Transactional
    public User update(UUID userId, String fullName, String phone) {
        User user = require(userId);
        user.changeProfile(fullName, phone, clock.instant());
        return user;
    }

    @Transactional
    public AuthResult changePassword(UUID userId, String currentPassword, String newPassword) {
        User user = require(userId);
        if (!passwords.matches(currentPassword, user)) {
            String message = AuthErrorCode.CURRENT_PASSWORD_INCORRECT.defaultMessage();
            throw new ApiException(
                    AuthErrorCode.CURRENT_PASSWORD_INCORRECT,
                    message,
                    List.of(new FieldViolation("currentPassword", message)));
        }
        if (passwords.matches(newPassword, user)) {
            throw new ApiException(
                    CommonErrorCode.VALIDATION_FAILED,
                    CommonErrorCode.VALIDATION_FAILED.defaultMessage(),
                    List.of(new FieldViolation("newPassword", "Mật khẩu mới phải khác mật khẩu hiện tại")));
        }
        user.changePasswordHash(passwords.encode("newPassword", newPassword), clock.instant());
        refreshTokens.revokeAll(userId);
        return auth.issueTokens(user);
    }

    // Token hợp lệ nhưng user không còn (ví dụ reset DB khi dev): client phải đăng nhập lại
    private User require(UUID userId) {
        return users.findById(userId)
                .orElseThrow(() -> new ApiException(CommonErrorCode.UNAUTHENTICATED, JwtSupport.INVALID_TOKEN_MESSAGE));
    }
}
