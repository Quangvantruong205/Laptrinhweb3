package com.fashionshop.product.product.domain;

import static com.fashionshop.product.product.domain.ProductStatus.ACTIVE;
import static com.fashionshop.product.product.domain.ProductStatus.ARCHIVED;
import static com.fashionshop.product.product.domain.ProductStatus.DRAFT;
import static com.fashionshop.product.product.domain.ProductStatus.INACTIVE;
import static org.assertj.core.api.Assertions.assertThat;

import java.util.Arrays;
import java.util.EnumSet;
import java.util.Map;
import java.util.Set;
import org.junit.jupiter.api.Test;

class ProductStatusTest {

    @Test
    void transitionsFollowTheLifecycle() {
        Map<ProductStatus, Set<ProductStatus>> allowed = Map.of(
                DRAFT, EnumSet.of(ACTIVE, ARCHIVED),
                ACTIVE, EnumSet.of(INACTIVE, ARCHIVED),
                INACTIVE, EnumSet.of(ACTIVE, ARCHIVED),
                ARCHIVED, EnumSet.noneOf(ProductStatus.class));

        for (ProductStatus from : ProductStatus.values()) {
            Set<ProductStatus> reachable = EnumSet.noneOf(ProductStatus.class);
            Arrays.stream(ProductStatus.values()).filter(from::canBecome).forEach(reachable::add);
            assertThat(reachable).as(from.name()).isEqualTo(allowed.get(from));
        }
    }
}
