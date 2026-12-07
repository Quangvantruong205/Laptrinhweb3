package com.fashionshop.auth.token.application;

import com.fashionshop.auth.common.AuthErrorCode;
import com.fashionshop.auth.role.domain.Role;
import com.fashionshop.auth.role.infrastructure.RoleRepository;
import com.fashionshop.auth.token.application.AccessTokenIssuer.AccessToken;
import com.fashionshop.auth.token.application.RefreshTokenService.IssuedRefreshToken;
import com.fashionshop.auth.token.domain.RefreshToken;
import com.fashionshop.auth.user.application.Passwords;
import com.fashionshop.auth.user.domain.User;
import com.fashionshop.auth.user.domain.UserStatus;
import com.fashionshop.auth.user.infrastructure.UserRepository;
import com.fashionshop.platform.error.ApiException;
import java.time.Clock;
import java.util.UUID;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UserRepository users;
    private final RoleRepository roles;
    private final Passwords passwords;
    private final AccessTokenIssuer accessTokens;
    private final RefreshTokenService refreshTokens;
    private final Clock clock;

    AuthService(
            UserRepository users,
            RoleRepository roles,
            Passwords passwords,
            AccessTokenIssuer accessTokens,
            RefreshTokenService refreshTokens,
            Clock clock) {
        this.users = users;
        this.roles = roles;
        this.passwords = passwords;
        this.accessTokens = accessTokens;
        this.refreshTokens = refreshTokens;
        this.clock = clock;
    }

    @Transactional
    public AuthResult register(String email, String password, String fullName, String phone) {
        String normalizedEmail = User.normalizeEmail(email);
        if (users.existsByEmail(normalizedEmail)) {
            throw new ApiException(AuthErrorCode.EMAIL_ALREADY_EXISTS);
        }
        User user = User.register(
                normalizedEmail,
                passwords.encode("password", password),
                fullName,
                phone,
                roles.require(Role.USER),
                clock.instant());
        try {
            users.saveAndFlush(user);
        } catch (DataIntegrityViolationException e) {
            // Có request đăng ký khác cùng email chen vào giữa lúc kiểm tra và lúc lưu
            throw new ApiException(AuthErrorCode.EMAIL_ALREADY_EXISTS);
        }
        return issueTokens(user);
    }

    @Transactional
    public AuthResult login(String email, String password) {
        User user = users.findByEmail(User.normalizeEmail(email)).orElse(null);
        if (!passwords.matches(password, user)) {
            throw new ApiException(AuthErrorCode.INVALID_CREDENTIALS);
        }
        return issueTokens(user);
    }

    // noRollbackFor: nhóm token đã bị thu hồi (do token cũ bị dùng lại) phải giữ nguyên dù request báo lỗi
    @Transactional(noRollbackFor = ApiException.class)
    public AuthResult refresh(String refreshToken) {
        RefreshToken current = refreshTokens.requireUsable(refreshToken);
        User user = users.findById(current.getUserId())
                .filter(User::isActive)
                .orElseThrow(() -> new ApiException(AuthErrorCode.INVALID_REFRESH_TOKEN));
        IssuedRefreshToken next = refreshTokens.rotate(current);
        return new AuthResult(user, accessTokens.issue(user), next);
    }

    @Transactional
    public void logout(UUID userId, String refreshToken) {
        refreshTokens.revokeSession(userId, refreshToken);
    }

    public AuthResult issueTokens(User user) {
        if (!user.isActive()) {
            throw new ApiException(
                    user.getStatus() == UserStatus.LOCKED
                            ? AuthErrorCode.ACCOUNT_LOCKED
                            : AuthErrorCode.ACCOUNT_DISABLED);
        }
        return new AuthResult(user, accessTokens.issue(user), refreshTokens.startFamily(user.getId()));
    }

    public record AuthResult(User user, AccessToken accessToken, IssuedRefreshToken refreshToken) {}
}
