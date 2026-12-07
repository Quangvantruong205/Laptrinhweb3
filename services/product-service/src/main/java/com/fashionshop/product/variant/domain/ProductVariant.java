package com.fashionshop.product.variant.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "product_variants")
public class ProductVariant {

    /** Màu và size cho sản phẩm chỉ có một loại; dùng giá trị cố định thay NULL để khoá unique chặn được trùng. */
    public static final String DEFAULT_COLOR = "DEFAULT";

    public static final String ONE_SIZE = "ONE_SIZE";

    @Id
    @JdbcTypeCode(SqlTypes.CHAR)
    private UUID id;

    @JdbcTypeCode(SqlTypes.CHAR)
    @Column(name = "product_id", nullable = false, updatable = false)
    private UUID productId;

    @Column(nullable = false, unique = true, length = 80, updatable = false)
    private String sku;

    @Column(name = "color_name", nullable = false, length = 80, updatable = false)
    private String colorName;

    @JdbcTypeCode(SqlTypes.CHAR)
    @Column(name = "color_hex", length = 7)
    private String colorHex;

    @Column(name = "size_label", nullable = false, length = 30, updatable = false)
    private String sizeLabel;

    // Số tiền VND nguyên, cột DECIMAL(14,0)
    @Column(nullable = false, columnDefinition = "DECIMAL(14,0)")
    private long price;

    @Column(name = "compare_at_price", columnDefinition = "DECIMAL(14,0)")
    private Long compareAtPrice;

    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private VariantStatus status;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected ProductVariant() {}

    public static ProductVariant create(
            UUID productId,
            String sku,
            String colorName,
            String colorHex,
            String sizeLabel,
            long price,
            Long compareAtPrice,
            int sortOrder,
            Instant now) {
        ProductVariant variant = new ProductVariant();
        variant.id = UUID.randomUUID();
        variant.productId = productId;
        variant.sku = sku;
        variant.colorName = colorName;
        variant.sizeLabel = sizeLabel;
        variant.status = VariantStatus.ACTIVE;
        variant.createdAt = now;
        variant.update(price, compareAtPrice, colorHex, sortOrder, VariantStatus.ACTIVE, now);
        return variant;
    }

    public void update(
            long price, Long compareAtPrice, String colorHex, int sortOrder, VariantStatus status, Instant now) {
        this.price = price;
        this.compareAtPrice = compareAtPrice;
        this.colorHex = colorHex;
        this.sortOrder = sortOrder;
        this.status = status;
        this.updatedAt = now;
    }

    public boolean isActive() {
        return status == VariantStatus.ACTIVE;
    }

    public Long discountedFrom() {
        return compareAtPrice != null && compareAtPrice > price ? compareAtPrice : null;
    }

    public UUID getId() {
        return id;
    }

    public UUID getProductId() {
        return productId;
    }

    public String getSku() {
        return sku;
    }

    public String getColorName() {
        return colorName;
    }

    public String getColorHex() {
        return colorHex;
    }

    public String getSizeLabel() {
        return sizeLabel;
    }

    public long getPrice() {
        return price;
    }

    public Long getCompareAtPrice() {
        return compareAtPrice;
    }

    public VariantStatus getStatus() {
        return status;
    }

    public int getSortOrder() {
        return sortOrder;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
