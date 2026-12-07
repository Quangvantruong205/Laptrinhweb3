package com.fashionshop.platform.web;

import java.util.List;
import java.util.function.Function;
import org.springframework.data.domain.Page;

/** {@code page} tính từ 0. */
public record PageResponse<T>(List<T> items, int page, int size, long totalElements) {

    public static final int MAX_SIZE = 100;

    public static <T> PageResponse<T> of(Page<T> page) {
        return new PageResponse<>(page.getContent(), page.getNumber(), page.getSize(), page.getTotalElements());
    }

    public <R> PageResponse<R> map(Function<? super T, ? extends R> mapper) {
        return new PageResponse<>(items.stream().<R>map(mapper).toList(), page, size, totalElements);
    }
}
