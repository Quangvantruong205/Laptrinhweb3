package com.fashionshop.auth.user.domain;

import java.nio.charset.StandardCharsets;

/** BCrypt chỉ đọc tối đa 72 byte nên giới hạn tính theo byte, không theo số ký tự. */
public final class PasswordPolicy {

    public static final int MIN_LENGTH = 8;
    public static final int MAX_BYTES = 72;
    public static final String LENGTH_MESSAGE = "Mật khẩu cần từ 8 đến 72 ký tự";
    public static final String TOO_LONG_MESSAGE = "Mật khẩu quá dài: tối đa 72 byte (chữ có dấu tính 2–3 byte)";

    private PasswordPolicy() {}

    public static boolean fitsBcrypt(String raw) {
        return raw.getBytes(StandardCharsets.UTF_8).length <= MAX_BYTES;
    }
}
