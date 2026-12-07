package com.fashionshop.platform.security;

import com.fashionshop.platform.error.ApiException;
import com.fashionshop.platform.error.CommonErrorCode;
import com.fashionshop.platform.security.servicetoken.ServicePrincipal;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;

public record CurrentUser(UUID id, Set<String> roles) {

    public boolean isAdmin() {
        return roles.contains("ADMIN");
    }

    public static Optional<CurrentUser> current() {
        if (SecurityContextHolder.getContext().getAuthentication() instanceof JwtAuthenticationToken token) {
            Set<String> roles = token.getAuthorities().stream()
                    .map(GrantedAuthority::getAuthority)
                    .filter(authority -> authority.startsWith("ROLE_"))
                    .map(authority -> authority.substring("ROLE_".length()))
                    .collect(Collectors.toUnmodifiableSet());
            return Optional.of(new CurrentUser(UUID.fromString(token.getName()), roles));
        }
        return Optional.empty();
    }

    public static CurrentUser require() {
        return current().orElseThrow(() -> new ApiException(CommonErrorCode.UNAUTHENTICATED));
    }

    /** Người dùng của request: sub trong JWT, hoặc uid mà service gọi tới đặt trong service token. */
    public static Optional<UUID> currentUserId() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof ServicePrincipal caller) {
            return Optional.ofNullable(caller.userId());
        }
        return current().map(CurrentUser::id);
    }
}
