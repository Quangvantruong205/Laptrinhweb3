package com.fashionshop.product.collection.domain;

public record CollectionDetails(
        String name, String description, String coverImageUrl, CollectionType type, boolean active, int sortOrder) {}
