package com.fashionshop.product.variant.infrastructure;

import com.fashionshop.product.variant.domain.ProductVariant;
import com.fashionshop.product.variant.domain.VariantStatus;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface VariantRepository extends JpaRepository<ProductVariant, UUID> {

    List<ProductVariant> findByProductIdIn(Collection<UUID> productIds);

    List<ProductVariant> findByProductId(UUID productId);

    boolean existsByProductIdAndStatus(UUID productId, VariantStatus status);

    /** Collation không phân biệt hoa thường và dấu, giống khoá unique (product, color, size). */
    Optional<ProductVariant> findFirstByProductIdAndColorNameOrderBySortOrderAscCreatedAtAsc(
            UUID productId, String colorName);
}
