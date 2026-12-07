package com.fashionshop.product.category.domain;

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
@Table(name = "categories")
public class Category {

    public static final int NAME_MAX_LENGTH = 120;
    public static final int SLUG_MAX_LENGTH = 150;

    @Id
    @JdbcTypeCode(SqlTypes.CHAR)
    private UUID id;

    @JdbcTypeCode(SqlTypes.CHAR)
    @Column(name = "parent_id")
    private UUID parentId;

    @Column(nullable = false, length = NAME_MAX_LENGTH)
    private String name;

    @Column(nullable = false, unique = true, length = SLUG_MAX_LENGTH)
    private String slug;

    @Column(length = 500)
    private String description;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private CategoryStatus status;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected Category() {}

    public static Category create(
            UUID parentId, String name, String slug, String description, int sortOrder, Instant now) {
        Category category = new Category();
        category.id = UUID.randomUUID();
        category.status = CategoryStatus.ACTIVE;
        category.createdAt = now;
        category.change(parentId, name, slug, description, sortOrder, now);
        return category;
    }

    public void update(
            UUID parentId,
            String name,
            String slug,
            String description,
            int sortOrder,
            CategoryStatus status,
            Instant now) {
        this.status = status;
        change(parentId, name, slug, description, sortOrder, now);
    }

    private void change(UUID parentId, String name, String slug, String description, int sortOrder, Instant now) {
        this.parentId = parentId;
        this.name = name.trim();
        this.slug = slug;
        this.description = description == null || description.isBlank() ? null : description.trim();
        this.sortOrder = sortOrder;
        this.updatedAt = now;
    }

    public boolean isActive() {
        return status == CategoryStatus.ACTIVE;
    }

    public UUID getId() {
        return id;
    }

    public UUID getParentId() {
        return parentId;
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

    public int getSortOrder() {
        return sortOrder;
    }

    public CategoryStatus getStatus() {
        return status;
    }
}
