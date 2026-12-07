package com.fashionshop.product.search.domain;

import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Objects;

/**
 * Danh sách rỗng hoặc null thì không lọc. Màu, size, giá và {@code onSale} phải cùng đúng trên một biến thể: "đỏ
 * size M" là một biến thể, không phải một biến thể đỏ và một biến thể size M khác.
 *
 * @param keywordWords mọi từ phải có trong tên; collation không phân biệt hoa thường và dấu ("ao" tìm được "Áo")
 * @param category slug của danh mục, gồm cả danh mục con
 */
public record ProductSearchCriteria(
        List<String> keywordWords,
        String category,
        List<String> colors,
        List<String> sizes,
        Long minPrice,
        Long maxPrice,
        boolean onSale,
        ProductSort sort) {

    public static final int MAX_KEYWORD_WORDS = 10;

    public static ProductSearchCriteria of(
            String keyword,
            String category,
            List<String> colors,
            List<String> sizes,
            Long minPrice,
            Long maxPrice,
            boolean onSale,
            ProductSort sort) {
        List<String> words = keyword == null
                ? List.of()
                : Arrays.stream(keyword.trim().split("\\s+"))
                        .filter(word -> !word.isEmpty())
                        .distinct()
                        .limit(MAX_KEYWORD_WORDS)
                        .toList();
        return new ProductSearchCriteria(
                words,
                category == null || category.isBlank() ? null : category.trim(),
                clean(colors, false),
                clean(sizes, true),
                minPrice,
                maxPrice,
                onSale,
                Objects.requireNonNullElse(sort, ProductSort.NEWEST));
    }

    private static List<String> clean(List<String> values, boolean upperCase) {
        if (values == null) {
            return List.of();
        }
        return values.stream()
                .filter(Objects::nonNull)
                .map(String::trim)
                .filter(value -> !value.isEmpty())
                .map(value -> upperCase ? value.toUpperCase(Locale.ROOT) : value)
                .distinct()
                .toList();
    }
}
