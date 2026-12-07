package com.fashionshop.product.attribute.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.UUID;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "product_attributes")
public class ProductAttribute {

    public static final String NAME_PATTERN = "^[a-z][a-z0-9_]{0,79}$";

    @Id
    @JdbcTypeCode(SqlTypes.CHAR)
    private UUID id;

    @JdbcTypeCode(SqlTypes.CHAR)
    @Column(name = "product_id", nullable = false, updatable = false)
    private UUID productId;

    @Column(name = "attribute_name", nullable = false, length = 80)
    private String name;

    @Column(name = "attribute_value", nullable = false, length = 500)
    private String value;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    protected ProductAttribute() {}

    public static ProductAttribute create(UUID productId, String name, String value, int sortOrder) {
        ProductAttribute attribute = new ProductAttribute();
        attribute.id = UUID.randomUUID();
        attribute.productId = productId;
        attribute.name = name;
        attribute.value = value.trim();
        attribute.sortOrder = sortOrder;
        return attribute;
    }

    public UUID getProductId() {
        return productId;
    }

    public String getName() {
        return name;
    }

    public String getValue() {
        return value;
    }

    public int getSortOrder() {
        return sortOrder;
    }
}
