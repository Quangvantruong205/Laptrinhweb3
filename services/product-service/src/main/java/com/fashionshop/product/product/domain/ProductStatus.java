package com.fashionshop.product.product.domain;

/** Chỉ ACTIVE mới được bán; ARCHIVED là trạng thái cuối vì đơn hàng và tồn kho vẫn tham chiếu biến thể. */
public enum ProductStatus {
    DRAFT,
    ACTIVE,
    INACTIVE,
    ARCHIVED;

    public boolean canBecome(ProductStatus target) {
        return switch (this) {
            case DRAFT -> target == ACTIVE || target == ARCHIVED;
            case ACTIVE -> target == INACTIVE || target == ARCHIVED;
            case INACTIVE -> target == ACTIVE || target == ARCHIVED;
            case ARCHIVED -> false;
        };
    }
}
