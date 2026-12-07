package com.fashionshop.product.category.application;

import com.fashionshop.product.category.domain.CategoryStatus;
import java.util.List;
import java.util.UUID;

public record CategoryNode(
        UUID id,
        UUID parentId,
        String slug,
        String name,
        String description,
        int sortOrder,
        CategoryStatus status,
        List<CategoryNode> children) {}
