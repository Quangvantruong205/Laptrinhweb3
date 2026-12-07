package com.fashionshop.product.common;

import com.fashionshop.platform.error.ErrorCode;
import org.springframework.http.HttpStatus;

public enum ProductErrorCode implements ErrorCode {
    SLUG_ALREADY_EXISTS(HttpStatus.CONFLICT, "Đường dẫn (slug) này đã được dùng"),
    SKU_ALREADY_EXISTS(HttpStatus.CONFLICT, "SKU này đã tồn tại"),
    VARIANT_ALREADY_EXISTS(HttpStatus.CONFLICT, "Sản phẩm đã có biến thể cùng màu và size"),
    INVALID_STATE_TRANSITION(HttpStatus.CONFLICT, "Không thể chuyển sản phẩm sang trạng thái này"),
    NO_ACTIVE_VARIANT(HttpStatus.CONFLICT, "Sản phẩm cần ít nhất một biến thể đang bán trước khi mở bán"),
    PRODUCT_ARCHIVED(HttpStatus.CONFLICT, "Sản phẩm đã lưu trữ, không thể chỉnh sửa"),
    INVALID_VARIANT(HttpStatus.UNPROCESSABLE_ENTITY, "Biến thể không tồn tại");

    private final HttpStatus status;
    private final String defaultMessage;

    ProductErrorCode(HttpStatus status, String defaultMessage) {
        this.status = status;
        this.defaultMessage = defaultMessage;
    }

    @Override
    public String code() {
        return name();
    }

    @Override
    public HttpStatus status() {
        return status;
    }

    @Override
    public String defaultMessage() {
        return defaultMessage;
    }
}
