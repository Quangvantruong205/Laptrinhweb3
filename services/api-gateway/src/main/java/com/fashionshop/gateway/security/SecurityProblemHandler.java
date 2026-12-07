package com.fashionshop.gateway.security;

import com.fashionshop.gateway.error.ProblemResponses;
import com.fashionshop.platform.error.CommonErrorCode;
import com.fashionshop.platform.security.JwtSupport;
import org.springframework.http.HttpHeaders;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.web.server.ServerAuthenticationEntryPoint;
import org.springframework.security.web.server.authorization.ServerAccessDeniedHandler;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

@Component
class SecurityProblemHandler implements ServerAuthenticationEntryPoint, ServerAccessDeniedHandler {

    private final ProblemResponses problems;

    SecurityProblemHandler(ProblemResponses problems) {
        this.problems = problems;
    }

    @Override
    public Mono<Void> commence(ServerWebExchange exchange, AuthenticationException ex) {
        String message = ex instanceof OAuth2AuthenticationException
                ? JwtSupport.INVALID_TOKEN_MESSAGE
                : CommonErrorCode.UNAUTHENTICATED.defaultMessage();
        exchange.getResponse().getHeaders().set(HttpHeaders.WWW_AUTHENTICATE, "Bearer");
        return problems.write(exchange, CommonErrorCode.UNAUTHENTICATED, message);
    }

    @Override
    public Mono<Void> handle(ServerWebExchange exchange, AccessDeniedException denied) {
        return problems.write(exchange, CommonErrorCode.FORBIDDEN, CommonErrorCode.FORBIDDEN.defaultMessage());
    }
}
