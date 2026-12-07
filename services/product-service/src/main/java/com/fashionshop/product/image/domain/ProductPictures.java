package com.fashionshop.product.image.domain;

import com.fashionshop.product.variant.domain.ProductVariant;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

public final class ProductPictures {

    private final List<ProductImage> images;
    private final Map<UUID, String> colorByVariant;

    public ProductPictures(List<ProductImage> images, Collection<ProductVariant> variants) {
        this.images = List.copyOf(images);
        this.colorByVariant =
                variants.stream().collect(Collectors.toMap(ProductVariant::getId, ProductVariant::getColorName));
    }

    public List<ProductImage> all() {
        return images;
    }

    public String colorOf(ProductImage image) {
        return image.getVariantId() == null ? null : colorByVariant.get(image.getVariantId());
    }

    public String forColor(String color) {
        return images.stream()
                .filter(image -> color.equals(colorOf(image)))
                .map(ProductImage::getImageUrl)
                .findFirst()
                .orElse(null);
    }

    /** Ảnh chung đầu tiên, không có thì lấy ảnh màu đầu tiên. */
    public String thumbnail() {
        return images.stream()
                .filter(image -> image.getVariantId() == null)
                .findFirst()
                .or(() -> images.stream().findFirst())
                .map(ProductImage::getImageUrl)
                .orElse(null);
    }
}
