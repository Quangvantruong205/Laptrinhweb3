package com.fashionshop.gateway.filter;

import java.util.stream.Collectors;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.ReactiveSecurityContextHolder;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

/**
 * Bỏ X-User-Id, X-User-Roles do client gửi rồi gắn lại từ JWT đã kiểm tra. Service chỉ dùng các header này để ghi
 * log, phân quyền vẫn dựa vào JWT.
 */
@Component
class UserHeadersFilter implements GlobalFilter, Ordered {

    static final String USER_ID = "X-User-Id";
    static final String USER_ROLES = "X-User-Roles";

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        return ReactiveSecurityContextHolder.getContext()
                .mapNotNull(SecurityContext::getAuthentication)
                .filter(JwtAuthenticationToken.class::isInstance)
                .map(user -> forward(exchange, (JwtAuthenticationToken) user))
                .switchIfEmpty(Mono.fromSupplier(() -> forward(exchange, null)))
                .flatMap(chain::filter);
    }

    private static ServerWebExchange forward(ServerWebExchange exchange, JwtAuthenticationToken user) {
        return exchange.mutate()
                .request(request -> request.headers(headers -> {
                    headers.remove(USER_ID);
                    headers.remove(USER_ROLES);
                    if (user != null) {
                        headers.set(USER_ID, user.getName());
                        headers.set(
                                USER_ROLES,
                                user.getAuthorities().stream()
                                        .map(GrantedAuthority::getAuthority)
                                        .map(authority -> authority.replaceFirst("^ROLE_", ""))
                                        .sorted()
                                        .collect(Collectors.joining(",")));
                    }
                }))
                .build();
    }

    @Override
    public int getOrder() {
        return Ordered.HIGHEST_PRECEDENCE;
    }
}
