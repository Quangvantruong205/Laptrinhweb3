package com.fashionshop.platform.error;

import org.springframework.http.HttpStatus;

/**
 * Mã lỗi trong trường {@code code} của ProblemDetail. Mã dùng chung ở {@link CommonErrorCode}, mã nghiệp vụ do từng
 * service khai báo trong enum riêng.
 */
public interface ErrorCode {

    String code();

    HttpStatus status();

    String defaultMessage();

    static ErrorCode of(String code, HttpStatus status, String defaultMessage) {
        return new SimpleErrorCode(code, status, defaultMessage);
    }
}

record SimpleErrorCode(String code, HttpStatus status, String defaultMessage) implements ErrorCode {}
