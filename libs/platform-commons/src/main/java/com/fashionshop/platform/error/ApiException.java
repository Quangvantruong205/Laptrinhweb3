package com.fashionshop.platform.error;

import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class ApiException extends RuntimeException {

    private final ErrorCode errorCode;
    private final List<FieldViolation> violations;
    private final Map<String, Object> properties = new LinkedHashMap<>();

    public ApiException(ErrorCode errorCode) {
        this(errorCode, errorCode.defaultMessage());
    }

    public ApiException(ErrorCode errorCode, String message) {
        this(errorCode, message, List.of());
    }

    public ApiException(ErrorCode errorCode, String message, List<FieldViolation> violations) {
        super(message);
        this.errorCode = errorCode;
        this.violations = List.copyOf(violations);
    }

    public ApiException with(String name, Object value) {
        properties.put(name, value);
        return this;
    }

    public ErrorCode errorCode() {
        return errorCode;
    }

    public List<FieldViolation> violations() {
        return violations;
    }

    public Map<String, Object> properties() {
        return Collections.unmodifiableMap(properties);
    }
}
