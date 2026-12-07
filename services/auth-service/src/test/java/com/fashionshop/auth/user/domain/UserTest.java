package com.fashionshop.auth.user.domain;

import static org.assertj.core.api.Assertions.assertThat;

import com.fashionshop.auth.role.domain.Role;
import java.time.Instant;
import java.util.Locale;
import org.junit.jupiter.api.Test;
import org.springframework.beans.BeanUtils;
import org.springframework.test.util.ReflectionTestUtils;

class UserTest {

    private static final Instant NOW = Instant.parse("2026-12-07T08:00:00Z");

    @Test
    void registrationNormalizesWhatTheCustomerTyped() {
        User user = User.register("  Lan.Nguyen@Example.COM ", "hash", "  Nguyễn Thị Lan ", " ", role(Role.USER), NOW);

        assertThat(user.getEmail()).isEqualTo("lan.nguyen@example.com");
        assertThat(user.getFullName()).isEqualTo("Nguyễn Thị Lan");
        assertThat(user.getPhone()).isNull();
        assertThat(user.getStatus()).isEqualTo(UserStatus.ACTIVE);
        assertThat(user.getCreatedAt()).isEqualTo(NOW);
        assertThat(user.getId()).isNotNull();
    }

    @Test
    void emailNormalizationDoesNotDependOnTheServerLocale() {
        Locale previous = Locale.getDefault();
        Locale.setDefault(Locale.forLanguageTag("tr-TR"));
        try {
            assertThat(User.normalizeEmail("ADMIN@SHOP.VN")).isEqualTo("admin@shop.vn");
        } finally {
            Locale.setDefault(previous);
        }
    }

    @Test
    void rolesAreExposedWithoutThePrefixInAStableOrder() {
        User user = User.register("a@b.vn", "hash", "A", null, role(Role.USER), NOW);
        user.grant(role(Role.ADMIN));

        assertThat(user.roleNames()).containsExactly("ADMIN", "USER");
        assertThat(user.hasRole(Role.ADMIN)).isTrue();
    }

    @Test
    void onlyActiveAccountsCountAsActive() {
        User user = User.register("a@b.vn", "hash", "A", "0901234567", role(Role.USER), NOW);

        user.changeStatus(UserStatus.LOCKED, NOW.plusSeconds(60));

        assertThat(user.isActive()).isFalse();
        assertThat(user.getUpdatedAt()).isEqualTo(NOW.plusSeconds(60));
    }

    // Role chỉ lấy từ database nên entity không có constructor public
    private static Role role(String code) {
        Role role = BeanUtils.instantiateClass(Role.class);
        ReflectionTestUtils.setField(role, "code", code);
        return role;
    }
}
