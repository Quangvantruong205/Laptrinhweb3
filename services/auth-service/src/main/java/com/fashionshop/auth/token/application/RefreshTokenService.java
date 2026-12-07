package com.fashionshop.auth.token.application;

import com.fashionshop.auth.common.AuthErrorCode;
import com.fashionshop.auth.config.AuthProperties;
import com.fashionshop.auth.token.domain.RefreshToken;
import com.fashionshop.auth.token.infrastructure.RefreshTokenRepository;
import com.fashionshop.platform.error.ApiException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

@Service
public class RefreshTokenService {

    private static final Logger log = LoggerFactory.getLogger(RefreshTokenService.class);
    private static final SecureRandom RANDOM = new SecureRandom();

    private final RefreshTokenRepository tokens;
    private final Duration ttl;
    private final Clock clock;

    RefreshTokenService(RefreshTokenRepository tokens, AuthProperties properties, Clock clock) {
        this.tokens = tokens;
        this.ttl = properties.refreshTokenTtl();
        this.clock = clock;
    }

    /** Mỗi lần đăng nhập là một nhóm token riêng, nên đăng xuất ở thiết bị này không ảnh hưởng thiết bị khác. */
    public IssuedRefreshToken startFamily(UUID userId) {
        return issue(userId, UUID.randomUUID());
    }

    /** Token đã thu hồi mà bị gửi lại thì có thể đã lộ, nên thu hồi cả nhóm token trước khi trả 401. */
    public RefreshToken requireUsable(String value) {
        RefreshToken token = tokens.findByTokenHash(hash(value)).orElseThrow(RefreshTokenService::invalid);
        Instant now = clock.instant();
        if (token.isRevoked()) {
            int revoked = tokens.revokeFamily(token.getFamilyId(), now);
            if (token.wasRotated()) {
                log.warn(
                        "Rotated refresh token presented again: family {} of user {} revoked ({} active tokens)",
                        token.getFamilyId(),
                        token.getUserId(),
                        revoked);
            }
            throw invalid();
        }
        if (token.isExpired(now)) {
            throw invalid();
        }
        return token;
    }

    public IssuedRefreshToken rotate(RefreshToken current) {
        IssuedRefreshToken next = issue(current.getUserId(), current.getFamilyId());
        current.replaceBy(next.token(), clock.instant());
        return next;
    }

    /** Token của người khác hoặc không tồn tại thì không làm gì. */
    public void revokeSession(UUID userId, String value) {
        tokens.findByTokenHash(hash(value))
                .filter(token -> token.getUserId().equals(userId))
                .ifPresent(token -> tokens.revokeFamily(token.getFamilyId(), clock.instant()));
    }

    public void revokeAll(UUID userId) {
        tokens.revokeAllOfUser(userId, clock.instant());
    }

    private IssuedRefreshToken issue(UUID userId, UUID familyId) {
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        String value = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        Instant now = clock.instant();
        RefreshToken token = tokens.save(RefreshToken.issue(userId, familyId, hash(value), now, now.plus(ttl)));
        return new IssuedRefreshToken(token, value, ttl);
    }

    // Token là 256 bit ngẫu nhiên nên không cần hash chậm; SHA-256 là đủ và vẫn tìm được qua unique index
    static String hash(String value) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    private static ApiException invalid() {
        return new ApiException(AuthErrorCode.INVALID_REFRESH_TOKEN);
    }

    public record IssuedRefreshToken(RefreshToken token, String value, Duration ttl) {}
}
