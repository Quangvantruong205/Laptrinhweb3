package com.fashionshop.product.collection.domain;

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
@Table(name = "collections")
public class ProductCollection {

    public static final int NAME_MAX_LENGTH = 120;
    public static final int SLUG_MAX_LENGTH = 150;

    @Id
    @JdbcTypeCode(SqlTypes.CHAR)
    private UUID id;

    @Column(nullable = false, length = NAME_MAX_LENGTH)
    private String name;

    @Column(nullable = false, unique = true, length = SLUG_MAX_LENGTH)
    private String slug;

    @Column(length = 500)
    private String description;

    @Column(name = "cover_image_url", length = 1000)
    private String coverImageUrl;

    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Enumerated(EnumType.STRING)
    @Column(name = "collection_type", nullable = false, length = 30)
    private CollectionType type;

    @Column(name = "is_active", nullable = false)
    private boolean active;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected ProductCollection() {}

    public static ProductCollection create(CollectionDetails details, String slug, Instant now) {
        ProductCollection collection = new ProductCollection();
        collection.id = UUID.randomUUID();
        collection.createdAt = now;
        collection.update(details, slug);
        return collection;
    }

    public void update(CollectionDetails details, String slug) {
        this.name = details.name().trim();
        this.slug = slug;
        this.description = blankToNull(details.description());
        this.coverImageUrl = blankToNull(details.coverImageUrl());
        this.type = details.type();
        this.active = details.active();
        this.sortOrder = details.sortOrder();
    }

    private static String blankToNull(String text) {
        return text == null || text.isBlank() ? null : text.trim();
    }

    public UUID getId() {
        return id;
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

    public String getCoverImageUrl() {
        return coverImageUrl;
    }

    public CollectionType getType() {
        return type;
    }

    public boolean isActive() {
        return active;
    }

    public int getSortOrder() {
        return sortOrder;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
