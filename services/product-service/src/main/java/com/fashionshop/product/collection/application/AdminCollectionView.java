package com.fashionshop.product.collection.application;

import com.fashionshop.product.collection.domain.CollectionType;
import com.fashionshop.product.collection.domain.ProductCollection;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record AdminCollectionView(
        UUID id,
        String slug,
        String name,
        String description,
        CollectionType type,
        String coverImageUrl,
        boolean active,
        int sortOrder,
        Instant createdAt,
        List<UUID> productIds) {

    static AdminCollectionView of(ProductCollection collection, List<UUID> productIds) {
        return new AdminCollectionView(
                collection.getId(),
                collection.getSlug(),
                collection.getName(),
                collection.getDescription(),
                collection.getType(),
                collection.getCoverImageUrl(),
                collection.isActive(),
                collection.getSortOrder(),
                collection.getCreatedAt(),
                List.copyOf(productIds));
    }
}
