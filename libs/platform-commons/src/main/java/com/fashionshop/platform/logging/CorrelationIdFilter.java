package com.fashionshop.platform.logging;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.web.filter.OncePerRequestFilter;

public class CorrelationIdFilter extends OncePerRequestFilter {

    private static final Logger ACCESS_LOG = LoggerFactory.getLogger("com.fashionshop.platform.access");
    private static final String ATTRIBUTE = CorrelationIdFilter.class.getName() + ".id";

    @Override
    protected boolean shouldNotFilterErrorDispatch() {
        return false;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        // Lượt xử lý lỗi (/error) dùng lại id của request gốc để có cùng traceId
        String id = (String) request.getAttribute(ATTRIBUTE);
        boolean initialDispatch = id == null;
        if (initialDispatch) {
            id = Correlation.acceptOrCreate(request.getHeader(Correlation.HEADER));
            request.setAttribute(ATTRIBUTE, id);
            response.setHeader(Correlation.HEADER, id);
        }
        MDC.put(Correlation.MDC_KEY, id);
        long start = System.nanoTime();
        boolean failed = false;
        try {
            chain.doFilter(request, response);
        } catch (Throwable e) {
            failed = true;
            throw e;
        } finally {
            if (initialDispatch && !request.getRequestURI().startsWith("/actuator/")) {
                ACCESS_LOG.info(
                        "{} {} {} {}ms",
                        request.getMethod(),
                        request.getRequestURI(),
                        failed ? 500 : response.getStatus(),
                        (System.nanoTime() - start) / 1_000_000);
            }
            MDC.remove(Correlation.MDC_KEY);
            MDC.remove(Correlation.USER_MDC_KEY);
        }
    }
}
