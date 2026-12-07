package com.fashionshop.gateway.filter;

import com.fashionshop.platform.logging.Correlation;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.core.Ordered;
import org.springframework.http.HttpStatusCode;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import org.springframework.web.server.WebFilter;
import org.springframework.web.server.WebFilterChain;
import reactor.core.publisher.Mono;

/** Chạy trước lớp bảo mật để phản hồi 401/403 cũng có traceId. */
@Component
public class CorrelationWebFilter implements WebFilter, Ordered {

    private static final String ATTRIBUTE = CorrelationWebFilter.class.getName() + ".traceId";
    private static final Logger access = LoggerFactory.getLogger("com.fashionshop.platform.access");

    public static String traceId(ServerWebExchange exchange) {
        return exchange.getAttribute(ATTRIBUTE);
    }

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, WebFilterChain chain) {
        String traceId =
                Correlation.acceptOrCreate(exchange.getRequest().getHeaders().getFirst(Correlation.HEADER));
        ServerWebExchange traced = exchange.mutate()
                .request(request -> request.headers(headers -> headers.set(Correlation.HEADER, traceId)))
                .build();
        traced.getAttributes().put(ATTRIBUTE, traceId);
        traced.getResponse().getHeaders().set(Correlation.HEADER, traceId);
        long start = System.nanoTime();
        return chain.filter(traced).doFinally(signal -> logAccess(traced, traceId, start));
    }

    private static void logAccess(ServerWebExchange exchange, String traceId, long start) {
        String path = exchange.getRequest().getPath().value();
        if (path.startsWith("/actuator/")) {
            return;
        }
        HttpStatusCode status = exchange.getResponse().getStatusCode();
        try (MDC.MDCCloseable ignored = MDC.putCloseable(Correlation.MDC_KEY, traceId)) {
            access.info(
                    "{} {} {} {}ms",
                    exchange.getRequest().getMethod(),
                    path,
                    status == null ? "-" : status.value(),
                    (System.nanoTime() - start) / 1_000_000);
        }
    }

    @Override
    public int getOrder() {
        return Ordered.HIGHEST_PRECEDENCE;
    }
}
