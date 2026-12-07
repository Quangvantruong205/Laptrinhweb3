package com.fashionshop.product.common;

import com.fashionshop.platform.error.ApiException;
import com.fashionshop.platform.error.CommonErrorCode;
import com.fashionshop.platform.error.FieldViolation;
import java.util.List;

public final class Validation {

    private Validation() {}

    public static ApiException invalid(String field, String message) {
        return new ApiException(
                CommonErrorCode.VALIDATION_FAILED,
                CommonErrorCode.VALIDATION_FAILED.defaultMessage(),
                List.of(new FieldViolation(field, message)));
    }

    public static ApiException notFound(String message) {
        return new ApiException(CommonErrorCode.NOT_FOUND, message);
    }

    /** Mẫu LIKE tìm {@code text} ở bất kỳ vị trí nào; các ký tự !, % và _ được escape bằng {@code !}. */
    public static String containsPattern(String text) {
        return "%" + text.replace("!", "!!").replace("%", "!%").replace("_", "!_") + "%";
    }
}
