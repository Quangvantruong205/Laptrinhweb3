package com.fashionshop.product.variant.domain;

/** Biến thể không bao giờ bị xoá vì tồn kho và đơn hàng giữ id; OUT_OF_CATALOG là ngừng hẳn. */
public enum VariantStatus {
    ACTIVE,
    INACTIVE,
    OUT_OF_CATALOG
}
