package com.fashionshop.product.product.application;

import com.fashionshop.product.image.domain.ProductImage;
import com.fashionshop.product.product.application.ProductDetail.AttributeView;
import com.fashionshop.product.product.domain.ProductStatus;
import com.fashionshop.product.variant.domain.ProductVariant;
import com.fashionshop.product.variant.domain.VariantStatus;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record AdminProductView(
        UUID id,
        UUID categoryId,
        String slug,
        String name,
        String description,
        ProductStatus status,
        List<AttributeView> attributes,
        List<AdminVariantView> variants,
        List<AdminImageView> images,
        Instant createdAt,
        Instant updatedAt) {

    public record AdminVariantView(
            UUID id,
            String sku,
            String color,
            String colorHex,
            String size,
            long price,
            Long compareAtPrice,
            VariantStatus status,
            int sortOrder) {

        public static AdminVariantView of(ProductVariant variant) {
            return new AdminVariantView(
                    variant.getId(),
                    variant.getSku(),
                    variant.getColorName(),
                    variant.getColorHex(),
                    variant.getSizeLabel(),
                    variant.getPrice(),
                    variant.getCompareAtPrice(),
                    variant.getStatus(),
                    variant.getSortOrder());
        }
    }

    public record AdminImageView(UUID id, String url, String altText, UUID variantId, String color, int sortOrder) {

        public static AdminImageView of(ProductImage image, String color) {
            return new AdminImageView(
                    image.getId(),
                    image.getImageUrl(),
                    image.getAltText(),
                    image.getVariantId(),
                    color,
                    image.getSortOrder());
        }
    }

    public record Row(
            UUID id,
            UUID categoryId,
            String slug,
            String name,
            ProductStatus status,
            int variantCount,
            int activeVariantCount,
            Long minPrice,
            String thumbnailUrl,
            Instant updatedAt) {}
}
