package com.fashionshop.product.category.application;

import java.util.UUID;

public record CategoryCommand(UUID parentId, String name, String slug, String description, int sortOrder) {}
