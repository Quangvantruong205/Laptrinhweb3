package com.fashionshop.platform.security;

import com.fashionshop.platform.logging.Correlation;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.slf4j.MDC;
import org.springframework.web.filter.OncePerRequestFilter;

/** CorrelationIdFilter xoá userId khỏi MDC sau khi ghi access log. */
public class UserMdcFilter extends OncePerRequestFilter {

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        CurrentUser.currentUserId()
                .ifPresent(id -> MDC.put(Correlation.USER_MDC_KEY, id.toString().substring(0, 8)));
        chain.doFilter(request, response);
    }
}
