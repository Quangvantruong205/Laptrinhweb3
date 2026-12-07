package com.fashionshop.product.variant.domain;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

public final class VariantOptions {

    private static final Comparator<ProductVariant> ADMIN_ORDER = Comparator.comparingInt(ProductVariant::getSortOrder)
            .thenComparing(ProductVariant::getCreatedAt)
            .thenComparing(ProductVariant::getSku);

    private final List<ProductVariant> active;
    private final Map<String, String> colors = new LinkedHashMap<>();
    private final List<String> sizes;

    public VariantOptions(List<ProductVariant> variants) {
        List<ProductVariant> sorted = variants.stream()
                .filter(ProductVariant::isActive)
                .sorted(ADMIN_ORDER)
                .toList();
        for (ProductVariant variant : sorted) {
            colors.merge(
                    variant.getColorName(),
                    Objects.requireNonNullElse(variant.getColorHex(), ""),
                    (kept, next) -> kept.isEmpty() ? next : kept);
        }
        List<String> colorOrder = new ArrayList<>(colors.keySet());
        this.active = sorted.stream()
                .sorted(Comparator.<ProductVariant>comparingInt(v -> colorOrder.indexOf(v.getColorName()))
                        .thenComparing(ProductVariant::getSizeLabel, SizeOrder.COMPARATOR))
                .toList();
        this.sizes = sorted.stream()
                .map(ProductVariant::getSizeLabel)
                .distinct()
                .sorted(SizeOrder.COMPARATOR)
                .toList();
    }

    public boolean isEmpty() {
        return active.isEmpty();
    }

    public List<ProductVariant> active() {
        return active;
    }

    public List<String> colorNames() {
        return List.copyOf(colors.keySet());
    }

    public String hexOf(String color) {
        String hex = colors.get(color);
        return hex == null || hex.isEmpty() ? null : hex;
    }

    public List<String> sizes() {
        return sizes;
    }

    public long minPrice() {
        return active.stream().mapToLong(ProductVariant::getPrice).min().orElse(0);
    }

    public long maxPrice() {
        return active.stream().mapToLong(ProductVariant::getPrice).max().orElse(0);
    }

    public Long compareAtPrice() {
        return active.stream()
                .map(ProductVariant::discountedFrom)
                .filter(Objects::nonNull)
                .max(Long::compare)
                .orElse(null);
    }
}
