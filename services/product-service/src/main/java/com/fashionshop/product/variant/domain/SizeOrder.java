package com.fashionshop.product.variant.domain;

import java.util.Comparator;
import java.util.List;
import java.util.Locale;

/** Thứ tự size: XS, S, M..., số 25 trước 26, size duy nhất (ONE_SIZE) xếp cuối. */
public final class SizeOrder {

    private static final List<String> LETTERS =
            List.of("XXXS", "XXS", "XS", "S", "M", "L", "XL", "XXL", "2XL", "XXXL", "3XL", "4XL");

    public static final Comparator<String> COMPARATOR = Comparator.comparingInt(SizeOrder::group)
            .thenComparingInt(SizeOrder::rank)
            .thenComparing(SizeOrder::key);

    private SizeOrder() {}

    private static String key(String size) {
        return size.trim().toUpperCase(Locale.ROOT);
    }

    private static int group(String size) {
        String key = key(size);
        if (LETTERS.contains(key)) {
            return 0;
        }
        if (key.matches("\\d+")) {
            return 1;
        }
        return key.equals(ProductVariant.ONE_SIZE) ? 3 : 2;
    }

    private static int rank(String size) {
        String key = key(size);
        int letter = LETTERS.indexOf(key);
        if (letter >= 0) {
            return letter;
        }
        return key.matches("\\d{1,9}") ? Integer.parseInt(key) : 0;
    }
}
