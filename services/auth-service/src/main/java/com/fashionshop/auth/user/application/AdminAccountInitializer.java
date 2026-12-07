package com.fashionshop.auth.user.application;

import com.fashionshop.auth.config.AuthProperties;
import com.fashionshop.auth.user.domain.PasswordPolicy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

/** Tạo tài khoản admin từ AUTH_ADMIN_EMAIL / AUTH_ADMIN_PASSWORD để không lưu mật khẩu trong Git. */
@Component
class AdminAccountInitializer implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminAccountInitializer.class);

    private final AuthProperties properties;
    private final AdminUserService admins;

    AdminAccountInitializer(AuthProperties properties, AdminUserService admins) {
        this.properties = properties;
        this.admins = admins;
    }

    @Override
    public void run(ApplicationArguments args) {
        String email = properties.admin().email();
        String password = properties.admin().password();
        if (!StringUtils.hasText(email) || !StringUtils.hasText(password)) {
            log.info("No admin account to create: AUTH_ADMIN_EMAIL or AUTH_ADMIN_PASSWORD is empty");
            return;
        }
        if (password.length() < PasswordPolicy.MIN_LENGTH || !PasswordPolicy.fitsBcrypt(password)) {
            throw new IllegalStateException("AUTH_ADMIN_PASSWORD must have 8 to 72 bytes");
        }
        try {
            admins.createAdminIfAbsent(email, password);
        } catch (DataIntegrityViolationException e) {
            log.info("Admin account {} was created by another instance at the same time", email);
        }
    }
}
