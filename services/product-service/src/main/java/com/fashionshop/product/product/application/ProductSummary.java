package com.fashionshop.product.product.application;

import java.util.List;
import java.util.UUID;

public record ProductSummary(
        UUID id,
        String slug,
        String name,
        long minPrice,
        long maxPrice,
        Long compareAtPrice,
        String thumbnailUrl,
        List<ColorOption> colors,
        boolean newArrival,
        boolean bestSeller) {

    public record ColorOption(String name, String hex, String imageUrl) {}
}
