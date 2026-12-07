package com.fashionshop.product.collection.application;

import com.fashionshop.product.collection.domain.CollectionType;
import com.fashionshop.product.collection.domain.ProductCollection;
import java.time.Instant;
import java.util.UUID;

public record CollectionView(
        UUID id,
        String slug,
        String name,
        String description,
        CollectionType type,
        String coverImageUrl,
        Instant createdAt) {

    static CollectionView of(ProductCollection collection) {
        return new CollectionView(
                collection.getId(),
                collection.getSlug(),
                collection.getName(),
                collection.getDescription(),
                collection.getType(),
                collection.getCoverImageUrl(),
                collection.getCreatedAt());
    }
}
