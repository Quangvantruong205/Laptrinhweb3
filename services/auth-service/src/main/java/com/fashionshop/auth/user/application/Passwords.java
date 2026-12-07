package com.fashionshop.auth.user.application;

import com.fashionshop.auth.user.domain.PasswordPolicy;
import com.fashionshop.auth.user.domain.User;
import com.fashionshop.platform.error.ApiException;
import com.fashionshop.platform.error.CommonErrorCode;
import com.fashionshop.platform.error.FieldViolation;
import java.util.List;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class Passwords {

    private final PasswordEncoder encoder;
    private final String unknownUserHash;

    Passwords(PasswordEncoder encoder) {
        this.encoder = encoder;
        this.unknownUserHash = encoder.encode("no-such-user");
    }

    public String encode(String field, String raw) {
        if (!PasswordPolicy.fitsBcrypt(raw)) {
            throw new ApiException(
                    CommonErrorCode.VALIDATION_FAILED,
                    CommonErrorCode.VALIDATION_FAILED.defaultMessage(),
                    List.of(new FieldViolation(field, PasswordPolicy.TOO_LONG_MESSAGE)));
        }
        return encoder.encode(raw);
    }

    /** Email không tồn tại vẫn chạy BCrypt như thường, để thời gian phản hồi không lộ email nào đã đăng ký. */
    public boolean matches(String raw, User user) {
        if (!PasswordPolicy.fitsBcrypt(raw)) {
            return false;
        }
        if (user == null) {
            encoder.matches(raw, unknownUserHash);
            return false;
        }
        return encoder.matches(raw, user.getPasswordHash());
    }
}
