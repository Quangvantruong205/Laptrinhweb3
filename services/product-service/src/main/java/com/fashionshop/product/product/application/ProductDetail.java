package com.fashionshop.product.product.application;

import com.fashionshop.product.product.application.ProductSummary.ColorOption;
import java.util.List;
import java.util.UUID;

public record ProductDetail(
        UUID id,
        String slug,
        String name,
        String description,
        List<CategoryRef> categoryPath,
        long minPrice,
        long maxPrice,
        Long compareAtPrice,
        boolean newArrival,
        boolean bestSeller,
        List<ImageView> images,
        List<ColorOption> colors,
        List<String> sizes,
        List<VariantView> variants,
        List<AttributeView> attributes) {

    public record CategoryRef(UUID id, String slug, String name) {}

    public record ImageView(UUID id, String url, String altText, String color) {}

    public record VariantView(
            UUID id, String sku, String color, String colorHex, String size, long price, Long compareAtPrice) {}

    public record AttributeView(String name, String value) {}
}
