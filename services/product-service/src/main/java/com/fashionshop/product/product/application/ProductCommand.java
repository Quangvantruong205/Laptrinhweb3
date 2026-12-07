package com.fashionshop.product.product.application;

import java.util.List;
import java.util.UUID;

public record ProductCommand(
        UUID categoryId, String name, String slug, String description, List<AttributeInput> attributes) {

    public record AttributeInput(String name, String value) {}
}
