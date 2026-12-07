package com.fashionshop.product.search.domain;

import java.util.Arrays;

/** Sắp xếp theo giá dùng giá bán thấp nhất, là giá hiện trên thẻ sản phẩm. */
public enum ProductSort {
    NEWEST("newest"),
    PRICE_ASC("price-asc"),
    PRICE_DESC("price-desc"),
    BEST_SELLER("best-seller");

    private final String param;

    ProductSort(String param) {
        this.param = param;
    }

    public static ProductSort fromParam(String value) {
        return Arrays.stream(values())
                .filter(sort -> sort.param.equalsIgnoreCase(value.trim()))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Unknown sort " + value));
    }
}
