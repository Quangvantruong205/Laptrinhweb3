package com.fashionshop.product.product.domain;

import com.fashionshop.platform.error.ApiException;
import com.fashionshop.product.common.ProductErrorCode;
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
@Table(name = "products")
public class Product {

    public static final int NAME_MAX_LENGTH = 220;
    public static final int SLUG_MAX_LENGTH = 240;

    @Id
    @JdbcTypeCode(SqlTypes.CHAR)
    private UUID id;

    @JdbcTypeCode(SqlTypes.CHAR)
    @Column(name = "category_id", nullable = false)
    private UUID categoryId;

    @Column(nullable = false, length = NAME_MAX_LENGTH)
    private String name;

    @Column(nullable = false, unique = true, length = SLUG_MAX_LENGTH)
    private String slug;

    @Column(columnDefinition = "TEXT")
    private String description;

    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ProductStatus status;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected Product() {}

    public static Product draft(UUID categoryId, String name, String slug, String description, Instant now) {
        Product product = new Product();
        product.id = UUID.randomUUID();
        product.status = ProductStatus.DRAFT;
        product.createdAt = now;
        product.edit(categoryId, name, slug, description, now);
        return product;
    }

    public void edit(UUID categoryId, String name, String slug, String description, Instant now) {
        requireEditable();
        this.categoryId = categoryId;
        this.name = name.trim();
        this.slug = slug;
        this.description = description == null || description.isBlank() ? null : description.strip();
        this.updatedAt = now;
    }

    /** Chỉ kiểm tra {@code hasActiveVariant} khi chuyển sang bán: phải có biến thể thì mới bán được. */
    public void changeStatus(ProductStatus target, boolean hasActiveVariant, Instant now) {
        if (target == status) {
            return;
        }
        if (!status.canBecome(target)) {
            throw new ApiException(
                    ProductErrorCode.INVALID_STATE_TRANSITION,
                    "Không thể chuyển sản phẩm từ " + status + " sang " + target);
        }
        if (target == ProductStatus.ACTIVE && !hasActiveVariant) {
            throw new ApiException(ProductErrorCode.NO_ACTIVE_VARIANT);
        }
        this.status = target;
        this.updatedAt = now;
    }

    /** Sản phẩm đã lưu trữ giữ nguyên biến thể, ảnh và thông tin như lúc đơn hàng, tồn kho thấy lần cuối. */
    public void requireEditable() {
        if (status == ProductStatus.ARCHIVED) {
            throw new ApiException(ProductErrorCode.PRODUCT_ARCHIVED);
        }
    }

    public boolean isActive() {
        return status == ProductStatus.ACTIVE;
    }

    public UUID getId() {
        return id;
    }

    public UUID getCategoryId() {
        return categoryId;
    }

    public String getName() {
        return name;
    }

    public String getSlug() {
        return slug;
    }

    public String getDescription() {
        return description;
    }

    public ProductStatus getStatus() {
        return status;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
