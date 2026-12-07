package com.fashionshop.platform.error;

import java.util.ArrayList;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.lang.Nullable;
import org.springframework.validation.FieldError;
import org.springframework.validation.ObjectError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingRequestHeaderException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

/**
 * Bắt mọi lỗi còn lại và trả về ProblemDetail. Advice riêng của service phải có độ ưu tiên cao hơn (ví dụ
 * {@code @Order(0)}) thì mới chạy trước.
 */
@RestControllerAdvice
@Order(Ordered.LOWEST_PRECEDENCE)
public class GlobalExceptionHandler extends ResponseEntityExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(ApiException.class)
    public ResponseEntity<ProblemDetail> handleApiException(ApiException ex) {
        ErrorCode code = ex.errorCode();
        if (code.status().is5xxServerError()) {
            log.error("{}: {}", code.code(), ex.getMessage(), ex);
        } else {
            log.warn("{}: {}", code.code(), ex.getMessage());
        }
        ProblemDetail problem =
                ProblemDetails.withViolations(ProblemDetails.of(code, ex.getMessage()), ex.violations());
        ex.properties().forEach(problem::setProperty);
        return problemResponse(code.status(), problem);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ProblemDetail> handleUnexpected(Exception ex) {
        log.error("Unexpected error", ex);
        return problemResponse(HttpStatus.INTERNAL_SERVER_ERROR, ProblemDetails.of(CommonErrorCode.INTERNAL_ERROR));
    }

    @Override
    protected ResponseEntity<Object> handleMethodArgumentNotValid(
            MethodArgumentNotValidException ex, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        List<FieldViolation> violations = new ArrayList<>();
        for (FieldError error : ex.getBindingResult().getFieldErrors()) {
            violations.add(new FieldViolation(error.getField(), error.getDefaultMessage()));
        }
        for (ObjectError error : ex.getBindingResult().getGlobalErrors()) {
            violations.add(new FieldViolation(error.getObjectName(), error.getDefaultMessage()));
        }
        return validationFailed(violations, headers);
    }

    @Override
    protected ResponseEntity<Object> handleHandlerMethodValidationException(
            HandlerMethodValidationException ex, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        List<FieldViolation> violations = new ArrayList<>();
        ex.getParameterValidationResults()
                .forEach(result -> result.getResolvableErrors()
                        .forEach(error -> violations.add(new FieldViolation(
                                error instanceof FieldError fieldError
                                        ? fieldError.getField()
                                        : result.getMethodParameter().getParameterName(),
                                error.getDefaultMessage()))));
        return validationFailed(violations, headers);
    }

    @Override
    protected ResponseEntity<Object> handleExceptionInternal(
            Exception ex, @Nullable Object body, HttpHeaders headers, HttpStatusCode statusCode, WebRequest request) {
        if (statusCode.is5xxServerError()) {
            log.error("Request failed with {}", statusCode.value(), ex);
        } else {
            log.debug("Request rejected with {}: {}", statusCode.value(), ex.toString());
        }
        CommonErrorCode code = CommonErrorCode.forStatus(statusCode);
        return super.handleExceptionInternal(
                ex, ProblemDetails.of(statusCode, code, messageFor(ex, code)), headers, statusCode, request);
    }

    private ResponseEntity<Object> validationFailed(List<FieldViolation> violations, HttpHeaders headers) {
        ProblemDetail problem =
                ProblemDetails.withViolations(ProblemDetails.of(CommonErrorCode.VALIDATION_FAILED), violations);
        return ResponseEntity.badRequest()
                .headers(headers)
                .contentType(MediaType.APPLICATION_PROBLEM_JSON)
                .body(problem);
    }

    private static ResponseEntity<ProblemDetail> problemResponse(HttpStatusCode status, ProblemDetail problem) {
        return ResponseEntity.status(status)
                .contentType(MediaType.APPLICATION_PROBLEM_JSON)
                .body(problem);
    }

    private static String messageFor(Exception ex, CommonErrorCode code) {
        return switch (ex) {
            case MissingServletRequestParameterException e -> "Thiếu tham số " + e.getParameterName();
            case MissingRequestHeaderException e -> "Thiếu header " + e.getHeaderName();
            case MethodArgumentTypeMismatchException e -> "Tham số " + e.getName() + " không đúng định dạng";
            case HttpMessageNotReadableException e -> "Nội dung yêu cầu không đọc được";
            case ResponseStatusException e when e.getReason() != null -> e.getReason();
            default -> code.defaultMessage();
        };
    }
}
