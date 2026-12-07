package com.fashionshop.product.image.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** {@code variantId} null là ảnh chung của sản phẩm, có giá trị là ảnh của màu của biến thể đó. */
@Entity
@Table(name = "product_images")
public class ProductImage {

    public static final int URL_MAX_LENGTH = 1000;

    @Id
    @JdbcTypeCode(SqlTypes.CHAR)
    private UUID id;

    @JdbcTypeCode(SqlTypes.CHAR)
    @Column(name = "product_id", nullable = false, updatable = false)
    private UUID productId;

    @JdbcTypeCode(SqlTypes.CHAR)
    @Column(name = "variant_id", updatable = false)
    private UUID variantId;

    @Column(name = "image_url", nullable = false, length = URL_MAX_LENGTH, updatable = false)
    private String imageUrl;

    @Column(name = "alt_text")
    private String altText;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected ProductImage() {}

    public static ProductImage create(
            UUID productId, UUID variantId, String imageUrl, String altText, int sortOrder, Instant now) {
        ProductImage image = new ProductImage();
        image.id = UUID.randomUUID();
        image.productId = productId;
        image.variantId = variantId;
        image.imageUrl = imageUrl.trim();
        image.altText = altText == null || altText.isBlank() ? null : altText.trim();
        image.sortOrder = sortOrder;
        image.createdAt = now;
        return image;
    }

    public UUID getId() {
        return id;
    }

    public UUID getProductId() {
        return productId;
    }

    public UUID getVariantId() {
        return variantId;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public String getAltText() {
        return altText;
    }

    public int getSortOrder() {
        return sortOrder;
    }
}
