package com.fashionshop.auth.user.application;

import com.fashionshop.auth.common.AuthErrorCode;
import com.fashionshop.auth.role.domain.Role;
import com.fashionshop.auth.role.infrastructure.RoleRepository;
import com.fashionshop.auth.token.application.RefreshTokenService;
import com.fashionshop.auth.user.domain.User;
import com.fashionshop.auth.user.domain.UserStatus;
import com.fashionshop.auth.user.infrastructure.UserRepository;
import com.fashionshop.platform.error.ApiException;
import com.fashionshop.platform.error.CommonErrorCode;
import java.time.Clock;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminUserService {

    private static final Logger log = LoggerFactory.getLogger(AdminUserService.class);

    private final UserRepository users;
    private final RoleRepository roles;
    private final Passwords passwords;
    private final RefreshTokenService refreshTokens;
    private final Clock clock;

    AdminUserService(
            UserRepository users,
            RoleRepository roles,
            Passwords passwords,
            RefreshTokenService refreshTokens,
            Clock clock) {
        this.users = users;
        this.roles = roles;
        this.passwords = passwords;
        this.refreshTokens = refreshTokens;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public Page<User> search(UserStatus status, String email, int page, int size) {
        String emailPattern =
                email == null || email.isBlank() ? null : "%" + escapeLike(User.normalizeEmail(email)) + "%";
        Sort newestFirst = Sort.by(Sort.Direction.DESC, "createdAt").and(Sort.by("id"));
        return users.search(status, emailPattern, PageRequest.of(page, size, newestFirst));
    }

    /** Khoá tài khoản thì thu hồi mọi refresh token; access token đã cấp vẫn dùng được đến khi hết hạn. */
    @Transactional
    public User changeStatus(UUID adminId, UUID userId, UserStatus status) {
        if (adminId.equals(userId)) {
            throw new ApiException(AuthErrorCode.CANNOT_CHANGE_OWN_STATUS);
        }
        User user = users.findById(userId)
                .orElseThrow(() -> new ApiException(CommonErrorCode.NOT_FOUND, "Không tìm thấy người dùng"));
        user.changeStatus(status, clock.instant());
        if (status != UserStatus.ACTIVE) {
            refreshTokens.revokeAll(userId);
        }
        log.info("Admin {} set the status of user {} to {}", adminId, userId, status);
        return user;
    }

    /** Tài khoản đã tồn tại giữ nguyên quyền: cấp ADMIN cho người đăng ký email đó trước là không an toàn. */
    @Transactional
    public void createAdminIfAbsent(String email, String password) {
        String normalizedEmail = User.normalizeEmail(email);
        User existing = users.findByEmail(normalizedEmail).orElse(null);
        if (existing != null) {
            if (existing.hasRole(Role.ADMIN)) {
                log.info("Admin account {} already exists", normalizedEmail);
            } else {
                log.warn("Account {} exists without {}; it is not granted automatically", normalizedEmail, Role.ADMIN);
            }
            return;
        }
        User admin = User.register(
                normalizedEmail,
                passwords.encode("password", password),
                "Quản trị viên",
                null,
                roles.require(Role.USER),
                clock.instant());
        admin.grant(roles.require(Role.ADMIN));
        users.saveAndFlush(admin);
        log.info("Created admin account {}", normalizedEmail);
    }

    private static String escapeLike(String text) {
        return text.replace("!", "!!").replace("%", "!%").replace("_", "!_");
    }
}
