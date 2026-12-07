package com.fashionshop.product.common;

import java.text.Normalizer;
import java.util.Locale;
import java.util.function.Predicate;
import java.util.regex.Pattern;

public final class Slugs {

    public static final String PATTERN = "^[a-z0-9]+(-[a-z0-9]+)*$";
    public static final String PATTERN_MESSAGE = "Slug chỉ gồm chữ thường không dấu, số và dấu gạch ngang";

    private static final Pattern COMBINING_MARKS = Pattern.compile("\\p{M}+");
    private static final Pattern SEPARATORS = Pattern.compile("[^a-z0-9]+");

    private Slugs() {}

    /** "Đầm suông cổ vuông" thành "dam-suong-co-vuong"; trả chuỗi rỗng nếu không có chữ cái hoặc chữ số. */
    public static String of(String text, int maxLength) {
        // đ không tách được dấu nên phải thay riêng
        String ascii = COMBINING_MARKS
                .matcher(Normalizer.normalize(text.replace('đ', 'd').replace('Đ', 'D'), Normalizer.Form.NFD))
                .replaceAll("")
                .toLowerCase(Locale.ROOT);
        return trim(SEPARATORS.matcher(ascii).replaceAll("-"), maxLength);
    }

    public static String available(String base, int maxLength, Predicate<String> taken) {
        if (!taken.test(base)) {
            return base;
        }
        for (int suffix = 2; ; suffix++) {
            String tail = "-" + suffix;
            String candidate = trim(base, maxLength - tail.length()) + tail;
            if (!taken.test(candidate)) {
                return candidate;
            }
        }
    }

    private static String trim(String slug, int maxLength) {
        String cut = slug.length() > maxLength ? slug.substring(0, maxLength) : slug;
        return cut.replaceAll("^-+|-+$", "");
    }
}
