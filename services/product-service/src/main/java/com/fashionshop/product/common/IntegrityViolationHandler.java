package com.fashionshop.product.common;

import com.fashionshop.platform.error.CommonErrorCode;
import com.fashionshop.platform.error.ErrorCode;
import com.fashionshop.platform.error.ProblemDetails;
import java.util.Map;
import org.hibernate.exception.ConstraintViolationException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.NestedExceptionUtils;
import org.springframework.core.annotation.Order;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/**
 * Khoá unique quyết định slug, SKU hay màu/size đã có chưa, nên hai admin lưu cùng lúc đều nhận 409 rõ ràng
 * thay vì một người bị 500.
 */
@RestControllerAdvice
@Order(0)
class IntegrityViolationHandler {

    private static final Logger log = LoggerFactory.getLogger(IntegrityViolationHandler.class);

    private static final Map<String, ErrorCode> UNIQUE_KEYS = Map.of(
            "uk_products_slug", ProductErrorCode.SLUG_ALREADY_EXISTS,
            "uk_categories_slug", ProductErrorCode.SLUG_ALREADY_EXISTS,
            "uk_collections_slug", ProductErrorCode.SLUG_ALREADY_EXISTS,
            "uk_variants_sku", ProductErrorCode.SKU_ALREADY_EXISTS,
            "uk_variants_product_color_size", ProductErrorCode.VARIANT_ALREADY_EXISTS);

    @ExceptionHandler(DataIntegrityViolationException.class)
    ResponseEntity<ProblemDetail> handle(DataIntegrityViolationException ex) {
        String constraint = ex.getCause() instanceof ConstraintViolationException violation
                        && violation.getConstraintName() != null
                ? violation.getConstraintName()
                : String.valueOf(NestedExceptionUtils.getMostSpecificCause(ex).getMessage());
        ErrorCode code = UNIQUE_KEYS.entrySet().stream()
                .filter(key -> constraint.contains(key.getKey()))
                .map(Map.Entry::getValue)
                .findFirst()
                .orElse(CommonErrorCode.INTERNAL_ERROR);
        if (code == CommonErrorCode.INTERNAL_ERROR) {
            log.error("Unexpected integrity violation", ex);
        } else {
            log.warn("{}: {}", code.code(), constraint);
        }
        return ResponseEntity.status(code.status())
                .contentType(MediaType.APPLICATION_PROBLEM_JSON)
                .body(ProblemDetails.of(code));
    }
}
