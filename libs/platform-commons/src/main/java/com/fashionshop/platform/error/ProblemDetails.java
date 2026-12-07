package com.fashionshop.platform.error;

import com.fashionshop.platform.logging.Correlation;
import java.time.Instant;
import java.util.List;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;

public final class ProblemDetails {

    private ProblemDetails() {}

    public static ProblemDetail of(ErrorCode code) {
        return of(code.status(), code, code.defaultMessage());
    }

    public static ProblemDetail of(ErrorCode code, String message) {
        return of(code.status(), code, message);
    }

    public static ProblemDetail of(HttpStatusCode status, ErrorCode code, String message) {
        return of(status, code, message, Correlation.currentId());
    }

    public static ProblemDetail of(HttpStatusCode status, ErrorCode code, String message, String traceId) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(status, message);
        problem.setProperty("code", code.code());
        problem.setProperty("message", message);
        if (traceId != null) {
            problem.setProperty("traceId", traceId);
        }
        problem.setProperty("timestamp", Instant.now());
        return problem;
    }

    public static ProblemDetail withViolations(ProblemDetail problem, List<FieldViolation> violations) {
        if (!violations.isEmpty()) {
            problem.setProperty("errors", violations);
        }
        return problem;
    }
}
