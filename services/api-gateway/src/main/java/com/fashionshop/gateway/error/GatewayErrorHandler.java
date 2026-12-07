package com.fashionshop.gateway.error;

import com.fashionshop.gateway.filter.CorrelationWebFilter;
import com.fashionshop.platform.error.CommonErrorCode;
import com.fashionshop.platform.error.ErrorCode;
import com.fashionshop.platform.logging.Correlation;
import java.net.ConnectException;
import java.util.concurrent.TimeoutException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.boot.web.reactive.error.ErrorWebExceptionHandler;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

@Component
@Order(-2) // Chạy trước DefaultErrorWebExceptionHandler của Spring Boot
class GatewayErrorHandler implements ErrorWebExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GatewayErrorHandler.class);

    private final ProblemResponses problems;

    GatewayErrorHandler(ProblemResponses problems) {
        this.problems = problems;
    }

    @Override
    public Mono<Void> handle(ServerWebExchange exchange, Throwable ex) {
        if (exchange.getResponse().isCommitted()) {
            return Mono.error(ex);
        }
        HttpStatusCode status = statusOf(ex);
        if (ex instanceof ResponseStatusException responseStatus) {
            exchange.getResponse().getHeaders().addAll(responseStatus.getHeaders());
        }
        log(exchange, status, ex);
        ErrorCode code = CommonErrorCode.forStatus(status);
        return problems.write(exchange, status, code, code.defaultMessage());
    }

    static HttpStatusCode statusOf(Throwable ex) {
        if (ex instanceof ResponseStatusException responseStatus) {
            return responseStatus.getStatusCode();
        }
        if (causedBy(ex, ConnectException.class)) {
            return HttpStatus.SERVICE_UNAVAILABLE;
        }
        if (causedBy(ex, TimeoutException.class)) {
            return HttpStatus.GATEWAY_TIMEOUT;
        }
        return HttpStatus.INTERNAL_SERVER_ERROR;
    }

    private static boolean causedBy(Throwable ex, Class<? extends Throwable> type) {
        for (Throwable cause = ex; cause != null; cause = cause.getCause()) {
            if (type.isInstance(cause)) {
                return true;
            }
        }
        return false;
    }

    private static void log(ServerWebExchange exchange, HttpStatusCode status, Throwable ex) {
        String traceId = CorrelationWebFilter.traceId(exchange);
        try (MDC.MDCCloseable ignored = MDC.putCloseable(Correlation.MDC_KEY, traceId == null ? "" : traceId)) {
            String request = exchange.getRequest().getMethod() + " "
                    + exchange.getRequest().getPath();
            if (status.value() == 503 || status.value() == 504) {
                log.warn("{} -> {}: {}", request, status.value(), ex.getMessage());
            } else if (status.is5xxServerError()) {
                log.error("{} -> {}", request, status.value(), ex);
            } else {
                log.debug("{} -> {}: {}", request, status.value(), ex.getMessage());
            }
        }
    }
}
