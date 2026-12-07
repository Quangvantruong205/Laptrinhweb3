package com.fashionshop.auth.user.domain;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class PasswordPolicyTest {

    @Test
    void theLimitCountsUtf8BytesBecauseThatIsWhatBcryptReads() {
        assertThat(PasswordPolicy.fitsBcrypt("a".repeat(72))).isTrue();
        assertThat(PasswordPolicy.fitsBcrypt("a".repeat(73))).isFalse();
        // "ệ" chiếm 3 byte: 24 ký tự thì vừa, 25 thì vượt dù còn xa mới tới 72 ký tự
        assertThat(PasswordPolicy.fitsBcrypt("ệ".repeat(24))).isTrue();
        assertThat(PasswordPolicy.fitsBcrypt("ệ".repeat(25))).isFalse();
    }
}
